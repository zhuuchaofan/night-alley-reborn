/**
 * 1987 夜巷守夜人 - 严格 28 色调色板（<= 32 色硬限制）
 * 所有程序化像素纹理、粒子、UI 面板均只使用此表内颜色。
 * 索引 0 为透明（不计入不透明色数，或渲染时使用透明通道）。
 */
export const PALETTE = {
  // 夜空与阴影 (4)
  INK_BLACK: '#0b0c14',      // 0: 最深描边与夜空底
  NIGHT_INDIGO: '#141829',   // 1: 远景夜空/深墙
  SHADOW_SLATE: '#22283d',   // 2: 青砖暗面/阴影
  BRICK_MID: '#353e59',      // 3: 青砖中调

  // 石材与瓦片 (4)
  BRICK_LIGHT: '#4c5875',    // 4: 青砖受光面（左上高光）
  STONE_PALE: '#6e7b96',     // 5: 石阶/窗框高光
  ROOF_DARK: '#1a2330',      // 6: 屋檐暗瓦
  ROOF_LIGHT: '#2e3d4f',     // 7: 屋檐亮瓦

  // 木材与桃木 (4)
  WOOD_DARK: '#3b2119',      // 8: 木箱/门框暗部
  WOOD_MID: '#633827',       // 9: 桃木/木柱中调
  WOOD_LIGHT: '#945839',     // 10: 桃木受光面
  PAPER_CREAM: '#e8dec3',    // 11: 宣纸/符纸/灯笼高光

  // 角色服饰与皮肤 (4)
  SKIN_SHADOW: '#b57b5b',    // 12: 皮肤暗面
  SKIN_LIGHT: '#e8b590',     // 13: 皮肤亮面
  ROBE_DARK: '#1c2b3b',      // 14: 守夜学徒靛蓝布衣暗面
  ROBE_MID: '#2b4761',       // 15: 守夜学徒布衣亮面

  // 朱砂与警戒红 (4)
  CRIMSON_DARK: '#5c141d',   // 16: 血暗/油桶暗面
  CINNABAR: '#a6212c',       // 17: 朱砂红/血条/油纸伞
  VERMILION: '#e04238',      // 18: 亮朱红/前摇警报/暴击
  EMBER_ORANGE: '#f07c3e',   // 19: 火星/爆炸亮部

  // 路灯暖黄与铜钱金 (4)
  GOLD_DARK: '#8c5a1b',      // 20: 铜钱暗部
  GOLD_MID: '#cc9129',       // 21: 铜钱/灯笼中调
  LAMP_AMBER: '#f5cb5c',     // 22: 路灯暖黄/高光
  BONE_WHITE: '#f5f2e6',     // 23: 骨白/刀光/最亮高光

  // 幽冥鬼火与精英紫 (4)
  SPIRIT_DARK: '#194f46',    // 24: 鬼火暗绿
  SPIRIT_MID: '#2e9478',     // 25: 灵符青绿
  SPIRIT_GLOW: '#6be6b0',    // 26: 幽魂/灵力高光
  ELITE_VIOLET: '#9947b5',   // 27: 精英词缀/心魔紫
} as const;

export type PaletteColorKey = keyof typeof PALETTE;

export const PALETTE_LIST: string[] = Object.values(PALETTE);

export function hexToInt(hex: string): number {
  return parseInt(hex.slice(1), 16);
}
