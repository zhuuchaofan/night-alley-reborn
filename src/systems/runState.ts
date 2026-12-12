import { ActiveRunState, MapNode, MetaSaveData, WeaponId } from '../types';
import { createEmptyStats, recalculateStats } from './build';
import { generateRunMap } from './mapGen';
import { loadMetaSave } from './save';

class RunManager {
  public run: ActiveRunState | null = null;
  public meta: MetaSaveData = loadMetaSave();

  public startNewRun(weaponId: WeaponId): ActiveRunState {
    this.meta = loadMetaSave();
    const stats = createEmptyStats(this.meta);
    const maxHp = 100 + stats.maxHpBonus;
    const mapNodes = generateRunMap();
    const firstNode = mapNodes[0];
    firstNode.visited = true;

    this.run = {
      weaponId,
      hp: maxHp,
      maxHp,
      coins: 15,
      kills: 0,
      startTimeMs: Date.now(),
      currentLayer: 0,
      currentNodeId: firstNode.id,
      mapNodes,
      upgrades: {},
      stats,
    };
    return this.run;
  }

  public getCurrentNode(): MapNode | undefined {
    if (!this.run) return undefined;
    return this.run.mapNodes.find((n) => n.id === this.run!.currentNodeId);
  }

  public getSelectableNextNodes(): MapNode[] {
    if (!this.run) return [];
    const current = this.getCurrentNode();
    if (!current) return [];
    return current.nextIds
      .map((id) => this.run!.mapNodes.find((n) => n.id === id))
      .filter((n): n is MapNode => Boolean(n));
  }

  public advanceToNode(nodeId: string): MapNode | undefined {
    if (!this.run) return undefined;
    const target = this.run.mapNodes.find((n) => n.id === nodeId);
    if (!target) return undefined;
    target.visited = true;
    this.run.currentNodeId = target.id;
    this.run.currentLayer = target.layer;
    return target;
  }

  public addUpgrade(upgradeId: string): void {
    if (!this.run) return;
    const prevMax = this.run.maxHp;
    this.run.upgrades[upgradeId] = (this.run.upgrades[upgradeId] ?? 0) + 1;
    this.run.stats = recalculateStats(this.run.upgrades, this.meta);
    this.run.maxHp = 100 + this.run.stats.maxHpBonus;
    const hpGain = Math.max(0, this.run.maxHp - prevMax);
    if (hpGain > 0) {
      this.run.hp = Math.min(this.run.maxHp, this.run.hp + hpGain);
    }
  }
}

export const runManager = new RunManager();
