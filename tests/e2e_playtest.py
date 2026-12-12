import functools
import http.server
import os
import socketserver
import threading
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT / "dist"
SHOTS_DIR = ROOT / "test-results" / "shots"
SHOTS_DIR.mkdir(parents=True, exist_ok=True)


class SubpathHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        prefix = "/night-alley-reborn"
        if path.startswith(prefix):
            path = path[len(prefix) :]
        if not path.startswith("/"):
            path = "/" + path
        return super().translate_path(path)

    def log_message(self, format, *args):
        pass


def start_subpath_server():
    handler = functools.partial(SubpathHandler, directory=str(DIST_DIR))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def count_unique_colors(img_path: Path) -> int:
    img = Image.open(img_path).convert("RGB")
    colors = img.getcolors(maxcolors=2_000_000)
    return len(colors) if colors is not None else -1


def active_scene_key(page) -> str:
    return page.evaluate(
        """() => {
            const g = window.__NIGHT_ALLEY_GAME__;
            if (!g) return '';
            const active = g.scene.getScenes(true);
            return active.length ? active[0].scene.key : '';
        }"""
    )


def get_run_hp(page) -> dict:
    return page.evaluate(
        """() => {
            const rm = window.__NIGHT_ALLEY_RUN__;
            const g = window.__NIGHT_ALLEY_GAME__;
            const s = g.scene.getScenes(true)[0];
            const hudHp = s && s.hpText ? s.hpText.currentText : null;
            return {
                hp: rm && rm.run ? rm.run.hp : -1,
                maxHp: rm && rm.run ? rm.run.maxHp : -1,
                layer: rm && rm.run ? rm.run.currentLayer : -1,
                hudHp,
            };
        }"""
    )


def fight_until_room_cleared(page, max_steps=260, melee_only=False):
    for step in range(max_steps):
        state = page.evaluate(
            """() => {
                const g = window.__NIGHT_ALLEY_GAME__;
                const s = g.scene.getScenes(true)[0];
                if (!s || s.scene.key !== 'BattleScene') return { scene: s ? s.scene.key : '', done: true };
                const enemies = s.enemies || [];
                const player = s.player;
                const pending = (s.pendingWaves || []).length;
                if ((!enemies.length && pending === 0) || s.roomCleared) return { scene: 'BattleScene', done: true, cleared: s.roomCleared };
                if (!enemies.length) return { scene: 'BattleScene', done: false, waiting: true, px: player.x, py: player.y, ex: player.x, ey: player.y };
                const target = enemies[0].sprite;
                return {
                    scene: 'BattleScene',
                    done: false,
                    px: player.x,
                    py: player.y,
                    ex: target.x,
                    ey: target.y,
                    count: enemies.length
                };
            }"""
        )
        if state.get("done"):
            return True
        if state.get("waiting"):
            page.wait_for_timeout(120)
            continue

        dx = state["ex"] - state["px"]
        if abs(dx) > 36:
            key = "KeyD" if dx > 0 else "KeyA"
            page.keyboard.down(key)
            if step % 4 == 0:
                page.keyboard.down("KeyW")
                page.wait_for_timeout(120)
                page.keyboard.up("KeyW")
            else:
                page.wait_for_timeout(120)
            page.keyboard.up(key)
        else:
            # 朝向敌人
            face_key = "KeyD" if dx >= 0 else "KeyA"
            page.keyboard.down(face_key)
            page.wait_for_timeout(30)
            page.keyboard.up(face_key)

        if state["ey"] < state["py"] - 28:
            page.keyboard.down("KeyW")
            page.wait_for_timeout(200)
            page.keyboard.up("KeyW")

        page.keyboard.press("KeyJ", delay=60)
        if not melee_only and step % 5 == 0:
            page.keyboard.press("KeyU", delay=60)
        if step % 9 == 0:
            page.keyboard.press("KeyL", delay=40)
        page.wait_for_timeout(120)
    return False


def main():
    httpd, port = start_subpath_server()
    base_url = f"http://127.0.0.1:{port}/night-alley-reborn/"
    errors = []
    failed_requests = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 640, "height": 360}, device_scale_factor=1)
            page = context.new_page()

            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on("console", lambda msg: errors.append(f"console.error: {msg.text}") if msg.type == "error" else None)
            page.on("requestfailed", lambda req: failed_requests.append(f"{req.url} -> {req.failure}"))

            page.goto(base_url, wait_until="networkidle")
            page.wait_for_timeout(600)

            assert active_scene_key(page) == "MenuScene", f"Expected MenuScene, got {active_scene_key(page)}"
            canvas_box = page.locator("canvas").bounding_box()
            assert canvas_box and canvas_box["width"] >= 600 and canvas_box["height"] >= 340, f"Canvas missing: {canvas_box}"
            page.screenshot(path=str(SHOTS_DIR / "01_menu.png"))

            # 点击 开始夜巡 (320, 160)
            page.mouse.click(320, 160)
            page.wait_for_timeout(450)
            assert active_scene_key(page) == "WeaponSelectScene"
            page.screenshot(path=str(SHOTS_DIR / "02_weapon_select.png"))

            # 选择 桃木剑 (第一张卡 x=122, y=192)
            page.mouse.click(122, 192)
            page.wait_for_timeout(450)
            assert active_scene_key(page) == "BattleScene"

            # 向前移动并挥砍连招 + 翻滚 + 技能，截战斗图
            page.keyboard.down("KeyD")
            page.wait_for_timeout(350)
            page.keyboard.up("KeyD")
            page.keyboard.press("KeyL", delay=40)
            page.wait_for_timeout(60)
            page.keyboard.press("KeyU", delay=50)
            page.wait_for_timeout(60)
            page.keyboard.press("KeyJ", delay=60)
            page.wait_for_timeout(40)
            page.screenshot(path=str(SHOTS_DIR / "03_combat_combo.png"))

            # 暂停测试
            page.keyboard.press("Escape", delay=80)
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOTS_DIR / "04_pause.png"))
            page.keyboard.press("Escape", delay=80)
            page.wait_for_timeout(200)

            # 自动试玩：纯近战（禁用 U 技能）清第 1 房并断言 HUD 与真实血量一致、选强化到地图不偷扣血
            assert fight_until_room_cleared(page, melee_only=True), "Failed to clear room 1 with pure melee"
            hp_clear_1 = get_run_hp(page)
            assert hp_clear_1["hp"] > 0, f"Beginner died in room 1: {hp_clear_1}"
            assert hp_clear_1["hudHp"] == f"{hp_clear_1['hp']}/{hp_clear_1['maxHp']}", f"HUD mismatch: {hp_clear_1}"

            page.wait_for_timeout(550)
            page.screenshot(path=str(SHOTS_DIR / "05_upgrade_draft.png"))

            # 选第一个强化卡 (x=132, y=192)
            page.mouse.click(132, 192)
            page.wait_for_timeout(450)
            assert active_scene_key(page) == "MapScene"
            hp_map_1 = get_run_hp(page)
            assert hp_map_1["hp"] >= hp_clear_1["hp"], f"Stealth HP loss after room 1! clear={hp_clear_1}, map={hp_map_1}"
            page.screenshot(path=str(SHOTS_DIR / "06_map_nodes.png"))

            # 进入第 2 节点（层 1 的第一个节点 x=138, y=149）
            page.mouse.click(138, 149)
            page.wait_for_timeout(450)
            scene2 = active_scene_key(page)
            if scene2 == "BattleScene":
                assert fight_until_room_cleared(page), "Failed to clear room 2"
                hp_clear_2 = get_run_hp(page)
                assert hp_clear_2["hp"] > 0, f"Beginner died in room 2: {hp_clear_2}"
                assert hp_clear_2["hudHp"] == f"{hp_clear_2['hp']}/{hp_clear_2['maxHp']}", f"HUD mismatch room 2: {hp_clear_2}"
                page.wait_for_timeout(550)
                page.mouse.click(132, 192)
                page.wait_for_timeout(400)
                hp_map_2 = get_run_hp(page)
                assert hp_map_2["hp"] >= hp_clear_2["hp"], f"Stealth HP loss after room 2! clear={hp_clear_2}, map={hp_map_2}"
            elif scene2 == "EventShopRestScene":
                page.mouse.click(320, 192)
                page.wait_for_timeout(400)

            assert active_scene_key(page) == "MapScene"

            # 进入第 3 节点（层 2 精英战节点 x=210, y=149），模拟新手打到第 3 层
            page.mouse.click(210, 149)
            page.wait_for_timeout(500)
            assert active_scene_key(page) == "BattleScene"
            assert get_run_hp(page)["layer"] == 2, f"Expected layer 2 (第3层), got {get_run_hp(page)}"
            page.keyboard.press("KeyJ")
            page.wait_for_timeout(120)
            page.screenshot(path=str(SHOTS_DIR / "07_elite.png"))
            assert fight_until_room_cleared(page), "Failed to clear elite room 3"
            hp_clear_3 = get_run_hp(page)
            assert hp_clear_3["hp"] > 0, f"Beginner died in layer 3: {hp_clear_3}"
            assert hp_clear_3["hudHp"] == f"{hp_clear_3['hp']}/{hp_clear_3['maxHp']}", f"HUD mismatch room 3: {hp_clear_3}"
            page.wait_for_timeout(550)
            page.mouse.click(132, 192)
            page.wait_for_timeout(400)
            hp_map_3 = get_run_hp(page)
            assert hp_map_3["hp"] >= hp_clear_3["hp"], f"Stealth HP loss after room 3! clear={hp_clear_3}, map={hp_map_3}"

            # 推进至 Boss 节点并截图 Boss 战与结算界面
            page.evaluate(
                """() => {
                    const rm = window.__NIGHT_ALLEY_RUN__;
                    const g = window.__NIGHT_ALLEY_GAME__;
                    const boss = rm.run.mapNodes.find((n) => n.type === 'boss');
                    rm.advanceToNode(boss.id);
                    const s = g.scene.getScenes(true)[0];
                    s.scene.start('BattleScene');
                }"""
            )
            page.wait_for_timeout(500)
            assert active_scene_key(page) == "BattleScene"
            page.keyboard.down("KeyD")
            page.wait_for_timeout(350)
            page.keyboard.up("KeyD")
            page.keyboard.press("KeyJ", delay=60)
            page.wait_for_timeout(80)
            page.screenshot(path=str(SHOTS_DIR / "08_boss.png"))

            page.evaluate(
                """() => {
                    const g = window.__NIGHT_ALLEY_GAME__;
                    const s = g.scene.getScenes(true)[0];
                    s.scene.start('ResultScene', { victory: true });
                }"""
            )
            page.wait_for_timeout(400)
            assert active_scene_key(page) == "ResultScene"
            page.screenshot(path=str(SHOTS_DIR / "09_result.png"))

            browser.close()
    finally:
        httpd.shutdown()

    assert not errors, f"Console/Page errors: {errors}"
    assert not failed_requests, f"Failed requests: {failed_requests}"

    combat_colors = count_unique_colors(SHOTS_DIR / "03_combat_combo.png")
    elite_colors = count_unique_colors(SHOTS_DIR / "07_elite.png")
    assert 0 < combat_colors <= 64, f"combat_colors exceeded 64: {combat_colors}"
    assert 0 < elite_colors <= 64, f"elite_colors exceeded 64: {elite_colors}"
    print(f"E2E_OK|combat_colors={combat_colors}|elite_colors={elite_colors}")


if __name__ == "__main__":
    main()
