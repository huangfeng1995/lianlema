// 服务端编排层：把 gamification 纯函数的结果落到数据库。
// 纯规则在 src/lib/gamification 下，这里只负责读写 Prisma。

import { prisma } from '@/lib/db';
import { currentYearMonth, todayStr } from '@/lib/date';
import {
  addXP,
  calculateCheckInXP,
  calculateCurrentLevelXP,
  calculateLevel,
  calculateStreak,
  checkBadgeUnlocks,
  didLevelUp,
  getBadgeDefinition,
  hasRestartedAfterBreak,
  isPerfectMonth,
  levelProgress,
  levelTitle,
  BOSS_DEFEAT_XP,
  type BadgeDefinition,
  type UserStats as Stats,
} from '@/lib/gamification';

export type AwardResult = {
  xpEarned: number;
  leveledUp: boolean;
  level: number;
  levelTitle: string;
  levelProgress: number;
  currentXP: number;
  totalXP: number;
  streak: number;
  totalCheckIns: number;
  newBadges: BadgeDefinition[];
  bossJustDefeated: boolean;
};

export async function getOrCreateStats(userId: string): Promise<Stats> {
  return prisma.userStats.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

/** 用户全部打卡日期（yyyy-MM-dd），已去重升序 */
export async function getCheckInDates(userId: string): Promise<string[]> {
  const rows = await prisma.checkIn.findMany({
    where: { userId },
    select: { date: true },
    orderBy: { date: 'asc' },
  });
  return [...new Set(rows.map((r) => r.date))];
}

export async function getUnlockedBadgeIds(userId: string): Promise<string[]> {
  const rows = await prisma.badge.findMany({ where: { userId }, select: { badgeId: true } });
  return rows.map((r) => r.badgeId);
}

/** 首页用：等级 / XP / 连续天数 + 徽章墙 */
export async function getProgressOverview(userId: string) {
  const stats = await getOrCreateStats(userId);
  const [unlockedBadgeIds, checkInDates] = await Promise.all([
    getUnlockedBadgeIds(userId),
    getCheckInDates(userId),
  ]);

  return {
    level: stats.level,
    levelTitle: levelTitle(stats.level),
    currentXP: stats.currentXP,
    totalXP: stats.totalXP,
    xpForNextLevel: stats.level * 100,
    levelProgress: levelProgress(stats.totalXP),
    streak: stats.streak,
    totalCheckIns: stats.totalCheckIns,
    unlockedBadgeIds,
    checkInDays: checkInDates.length,
  };
}

/**
 * 打卡结算：重算 streak、发 XP、判升级、查徽章解锁。
 * 每天只在「首次写入当天打卡记录」时发 XP，重复保存不重复发放。
 */
export async function applyCheckInRewards(
  userId: string,
  params: {
    completedLevers: number;
    totalLevers: number;
    firstCheckInToday: boolean;
    /** 本次打卡是否刚好击败当月 Boss（由调用方在更新 HP 前后比较得出） */
    bossJustDefeated: boolean;
  },
): Promise<AwardResult> {
  const today = todayStr();
  const { year, month } = currentYearMonth();

  const stats = await getOrCreateStats(userId);
  const [checkInDates, unlockedIds, bosses] = await Promise.all([
    getCheckInDates(userId),
    getUnlockedBadgeIds(userId),
    prisma.monthlyBoss.findMany({ where: { userId } }),
  ]);

  const streak = calculateStreak(checkInDates, today);
  const totalCheckIns = checkInDates.length;
  const defeatedBosses = bosses.filter((b) => b.hp >= b.totalDays);
  const bossJustDefeated = params.bossJustDefeated;

  let xpEarned = 0;
  if (params.firstCheckInToday) {
    xpEarned = calculateCheckInXP({
      completedLevers: params.completedLevers,
      totalLevers: params.totalLevers,
      currentStreak: streak,
    });
  }
  // Boss 击败是 transition 事件（只会触发一次），与是否首次打卡无关
  if (bossJustDefeated) xpEarned += BOSS_DEFEAT_XP;

  const before: Stats = { ...stats, streak, totalCheckIns };
  const after: Stats = xpEarned > 0 ? addXP(before, xpEarned) : before;
  const leveledUp = xpEarned > 0 && didLevelUp(before, after);

  const perfectMonth = isPerfectMonth(checkInDates, year, month);

  const { newlyUnlockedIds } = checkBadgeUnlocks(unlockedIds, {
    totalCheckIns,
    currentStreak: streak,
    bossDefeated: defeatedBosses.length > 0,
    bossesDefeatedCount: defeatedBosses.length,
    perfectMonth,
    restartedAfterBreak: hasRestartedAfterBreak(checkInDates, streak),
  });

  await prisma.$transaction([
    prisma.userStats.update({
      where: { userId },
      data: {
        level: after.level,
        currentXP: after.currentXP,
        totalXP: after.totalXP,
        streak,
        totalCheckIns,
      },
    }),
    ...newlyUnlockedIds.map((badgeId) => prisma.badge.create({ data: { userId, badgeId } })),
  ]);

  return {
    xpEarned,
    leveledUp,
    level: after.level,
    levelTitle: levelTitle(after.level),
    levelProgress: levelProgress(after.totalXP),
    currentXP: after.currentXP,
    totalXP: after.totalXP,
    streak,
    totalCheckIns,
    newBadges: newlyUnlockedIds
      .map((id) => getBadgeDefinition(id))
      .filter((b): b is BadgeDefinition => Boolean(b)),
    bossJustDefeated,
  };
}

/** 重算 streak / 累计天数（不改动 XP），用于补历史数据后对齐统计 */
export async function refreshStats(userId: string): Promise<Stats> {
  const stats = await getOrCreateStats(userId);
  const checkInDates = await getCheckInDates(userId);
  return prisma.userStats.update({
    where: { userId },
    data: {
      streak: calculateStreak(checkInDates, todayStr()),
      totalCheckIns: checkInDates.length,
      level: calculateLevel(stats.totalXP),
      currentXP: calculateCurrentLevelXP(stats.totalXP),
    },
  });
}
