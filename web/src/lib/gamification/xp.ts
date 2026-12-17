// XP / 等级规则。逐行移植自 lib/utils/xp_service.dart（唯一事实来源）。
// 纯函数：不读数据库、不读系统时间。

/** 打卡基础 XP */
export const BASE_CHECK_IN_XP = 10;
/** 完成全部杠杆额外奖励 XP */
export const ALL_LEVERS_BONUS_XP = 5;
/** 连续打卡里程碑奖励（每达到一个 7 天里程碑） */
export const STREAK_MILESTONE_XP = 30;
/** 月度 Boss 击败奖励 */
export const BOSS_DEFEAT_XP = 50;
/** 每日首次登录奖励 */
export const DAILY_LOGIN_XP = 2;

/** 计算打卡获得的 XP（对应 XpService.calculateCheckInXP） */
export function calculateCheckInXP(params: {
  completedLevers: number;
  totalLevers: number;
  currentStreak: number;
}): number {
  let xp = BASE_CHECK_IN_XP;

  // 完成全部杠杆
  if (params.completedLevers === params.totalLevers && params.totalLevers > 0) {
    xp += ALL_LEVERS_BONUS_XP;
  }

  // 连续打卡里程碑加成：每 7 天 +30，上限 100
  const streakWeeks = Math.floor(params.currentStreak / 7);
  if (streakWeeks > 0) {
    xp += streakWeeks * STREAK_MILESTONE_XP;
    if (xp > 100) xp = 100; // 封顶
  }

  return xp;
}

/** 升级所需 XP（每级需要的 XP = 等级 * 100） */
export function xpForLevel(level: number): number {
  return level * 100;
}

/** 计算当前等级（累计制） */
export function calculateLevel(totalXP: number): number {
  let level = 1;
  let xpUsed = 0;
  for (;;) {
    const needed = xpForLevel(level);
    if (xpUsed + needed > totalXP) break;
    xpUsed += needed;
    level++;
  }
  return level;
}

/** 计算当前等级剩余 XP */
export function calculateCurrentLevelXP(totalXP: number): number {
  let level = 1;
  let xpUsed = 0;
  for (;;) {
    const needed = xpForLevel(level);
    if (xpUsed + needed > totalXP) break;
    xpUsed += needed;
    level++;
  }
  return totalXP - xpUsed;
}

/** 距下一级还差多少 XP */
export function xpToNextLevel(level: number): number {
  return xpForLevel(level);
}

/** 升级进度百分比 0~1 */
export function levelProgress(totalXP: number): number {
  const level = calculateLevel(totalXP);
  const currentXP = calculateCurrentLevelXP(totalXP);
  const needed = xpForLevel(level);
  if (needed === 0) return 1;
  return currentXP / needed;
}

export type UserStats = {
  level: number;
  currentXP: number;
  totalXP: number;
  streak: number;
  totalCheckIns: number;
};

/** 从 UserStats 计算加 XP 后的新状态（对应 XpService.addXP） */
export function addXP(stats: UserStats, xp: number): UserStats {
  const newTotalXP = stats.totalXP + xp;
  return {
    level: calculateLevel(newTotalXP),
    currentXP: calculateCurrentLevelXP(newTotalXP),
    totalXP: newTotalXP,
    streak: stats.streak,
    totalCheckIns: stats.totalCheckIns,
  };
}

/** 是否升级了 */
export function didLevelUp(oldStats: UserStats, newStats: UserStats): boolean {
  return newStats.level > oldStats.level;
}

/** 等级称号 */
export function levelTitle(level: number): string {
  if (level <= 5) return '初出茅庐';
  if (level <= 10) return '小有所成';
  if (level <= 20) return '稳步前行';
  if (level <= 30) return '渐入佳境';
  if (level <= 50) return '驾轻就熟';
  if (level <= 80) return '炉火纯青';
  if (level <= 100) return '出神入化';
  return '登峰造极';
}
