// 徽章定义与解锁规则。移植自 lib/utils/xp_service.dart 的 XpService.checkBadgeUnlocks
// 与 lib/utils/storage_service.dart 的 _defaultBadges、lib/utils/badge_icon.dart。
// 纯函数：徽章解锁状态由外部传入，本模块只做规则判定。

export type BadgeDefinition = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  color: string;
};

/** 10 枚徽章，id 与 Flutter 版一致（'1' ~ '10'） */
export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  { id: '1', name: '初醒', description: '开始了，就是最好的时刻', emoji: '🚀', color: '#FF6B35' },
  { id: '2', name: '连续7天', description: '7天，你开始形成习惯', emoji: '🔥', color: '#FF4500' },
  { id: '3', name: '连续14天', description: '两周，行动成了本能', emoji: '⚡', color: '#FFD700' },
  { id: '4', name: '连续30天', description: '一个月，你已经不一样了', emoji: '💎', color: '#9B59B6' },
  { id: '5', name: '连续100天', description: '百日蜕变，你活成了想成为的人', emoji: '👑', color: '#FF6B35' },
  { id: '6', name: '完成第1个挑战', description: '击败本月挑战，身份又近一步', emoji: '🎯', color: '#E74C3C' },
  { id: '7', name: '月度冠军', description: '半年同行，持续在行动', emoji: '🏆', color: '#2ECC71' },
  { id: '8', name: '反愿景坚守者', description: '一年坚守，你活成了反愿景的反面', emoji: '🛡️', color: '#34495E' },
  { id: '9', name: '完美月份', description: '整月无缺，这是你的证明', emoji: '📅', color: '#3498DB' },
  { id: '10', name: '重新出发', description: '跌倒了再站起来，比第一次更勇敢', emoji: '🌱', color: '#1ABC9C' },
];

export function getBadgeDefinition(badgeId: string): BadgeDefinition | undefined {
  return BADGE_DEFINITIONS.find((b) => b.id === badgeId);
}

/** 徽章解锁判定的全部输入，对应 checkBadgeUnlocks 的参数 */
export type BadgeConditions = {
  totalCheckIns: number;
  currentStreak: number;
  bossDefeated: boolean;
  bossesDefeatedCount: number;
  perfectMonth: boolean;
  restartedAfterBreak: boolean;
};

/** 单枚徽章在当前条件下是否应该解锁（对应 Dart switch 的每一条 case） */
export function shouldUnlockBadge(id: string, c: BadgeConditions): boolean {
  switch (id) {
    case '1': // 初醒 - 完成第一次打卡
      return c.totalCheckIns >= 1;
    case '2': // 连续 7 天
      return c.currentStreak >= 7;
    case '3': // 连续 14 天
      return c.currentStreak >= 14;
    case '4': // 连续 30 天
      return c.currentStreak >= 30;
    case '5': // 连续 100 天
      return c.currentStreak >= 100;
    case '6': // 完成第 1 个 Boss
      return c.bossDefeated;
    case '7': // 月度冠军 - 12 个月内击败 >= 6 个 Boss
      return c.bossesDefeatedCount >= 6;
    case '8': // 反愿景坚守者 - 需要 365 天，暂不支持
      return false;
    case '9': // 完美月份 - 单月全勤
      return c.perfectMonth;
    case '10': // 重新出发 - 中断后重新连续打卡 7 天
      return c.restartedAfterBreak && c.currentStreak >= 7;
    default:
      return false;
  }
}

/**
 * 依据条件算出本次应当解锁的徽章（已解锁的不重复返回）。
 * 对应 checkBadgeUnlocks + getNewlyUnlockedBadges 的组合效果。
 */
export function checkBadgeUnlocks(
  currentUnlockedIds: string[],
  c: BadgeConditions,
): { unlockedIds: string[]; newlyUnlockedIds: string[] } {
  const unlocked = new Set(currentUnlockedIds);
  const newlyUnlockedIds: string[] = [];
  for (const def of BADGE_DEFINITIONS) {
    if (unlocked.has(def.id)) continue;
    if (shouldUnlockBadge(def.id, c)) {
      unlocked.add(def.id);
      newlyUnlockedIds.push(def.id);
    }
  }
  return { unlockedIds: [...unlocked], newlyUnlockedIds };
}
