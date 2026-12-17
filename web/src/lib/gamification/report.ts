// 日/周/月/年报告聚合。移植自 lib/utils/report_service.dart。
// 纯函数：所有数据由外部以普通数组/对象传入，不依赖 Prisma 与系统时间。

import { addDays, daysInMonthOf, yearMonthOf } from '@/lib/date';
import { calculateCheckInXP, levelTitle, type UserStats } from './xp';
import {
  calculateLongestStreak,
  calculateStreak,
  monthlyCheckInCount,
} from './streak';

export type CheckInLike = { date: string; leverIds: string[] };
export type LeverLike = { id: string; plan: string };
export type BadgeUnlockLike = { badgeId: string; unlockedAt: string | null };
export type MonthlyBossLike = {
  year: number;
  month: number;
  totalDays: number;
  hp: number;
};

export type DailyReport = {
  date: string;
  completedLevers: number;
  totalLevers: number;
  xpEarned: number;
  streak: number;
  completedContents: string[];
};

export type WeeklyReport = {
  weekStart: string;
  weekEnd: string;
  checkInDays: number;
  totalDays: number;
  longestStreak: number;
  xpEarned: number;
  previousWeekDays: number;
  highlights: string[];
};

export type MonthlyReport = {
  year: number;
  month: number;
  checkInDays: number;
  totalDays: number;
  bossDefeated: boolean;
  bossTotalHp: number;
  longestStreak: number;
  xpEarned: number;
  badgesEarned: string[];
  newIdentity: string | null;
};

export type YearlyReport = {
  year: number;
  totalCheckInDays: number;
  bossesDefeated: number;
  longestStreak: number;
  totalXP: number;
  level: number;
  badgesEarned: string[];
};

/** 生成日报（对应 generateDailyReport） */
export function generateDailyReport(params: {
  date: string;
  levers: LeverLike[];
  checkIns: CheckInLike[];
  today: string;
}): DailyReport {
  const { date, levers, checkIns, today } = params;

  const todayCheckIn = checkIns.find((c) => c.date === date);
  const completedIds: string[] = todayCheckIn ? todayCheckIn.leverIds : [];
  const completedLevers = completedIds.length;
  const totalLevers = levers.length;

  // 注意：Flutter 版这里用 lever 下标（e.key）匹配 completedIds，
  // Web 版 leverIds 是数据库 id，因此按 id 匹配。
  const completedContents = levers
    .filter((l) => completedIds.includes(l.id))
    .map((l) => l.plan);

  const checkInDates = checkIns.map((c) => c.date);
  const streak = calculateStreak(checkInDates, today);

  const xpEarned = calculateCheckInXP({
    completedLevers,
    totalLevers,
    currentStreak: streak,
  });

  return { date, completedLevers, totalLevers, xpEarned, streak, completedContents };
}

/** 生成周报（对应 generateWeeklyReport）。weekEnd 为基准日，向前推 6 天 */
export function generateWeeklyReport(params: {
  weekEnd: string;
  levers: LeverLike[];
  checkIns: CheckInLike[];
}): WeeklyReport {
  const { weekEnd, levers, checkIns } = params;
  const weekStart = addDays(weekEnd, -6);
  const dateSet = new Set(checkIns.map((c) => c.date));

  const weekDays: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    if (dateSet.has(d)) weekDays.push(d);
  }

  const prevWeekStart = addDays(weekStart, -7);
  let prevWeekDays = 0;
  for (let i = 0; i < 7; i++) {
    if (dateSet.has(addDays(prevWeekStart, i))) prevWeekDays++;
  }

  const longestStreak = calculateLongestStreak(checkIns.map((c) => c.date));

  let weekXp = 0;
  for (const d of weekDays) {
    const checkIn = checkIns.find((c) => c.date === d);
    if (checkIn) {
      // 与 Flutter 版一致：周报 XP 不叠加连续里程碑（currentStreak 传 0）
      weekXp += calculateCheckInXP({
        completedLevers: checkIn.leverIds.length,
        totalLevers: levers.length,
        currentStreak: 0,
      });
    }
  }

  return {
    weekStart,
    weekEnd,
    checkInDays: weekDays.length,
    totalDays: 7,
    longestStreak,
    xpEarned: weekXp,
    previousWeekDays: prevWeekDays,
    highlights: generateWeeklyHighlights(weekDays.length, prevWeekDays),
  };
}

function generateWeeklyHighlights(thisWeek: number, prevWeek: number): string[] {
  const highlights: string[] = [];
  if (thisWeek >= 7) {
    highlights.push('🌟 本周全勤！太棒了');
  } else if (thisWeek > prevWeek) {
    highlights.push(`📈 比上周多了${thisWeek - prevWeek}天，继续加油`);
  } else if (thisWeek < prevWeek) {
    highlights.push('💪 下周要迎头赶上');
  }
  if (thisWeek >= 5) {
    highlights.push('🔥 打卡习惯已养成');
  }
  return highlights;
}

/** 生成月报（对应 generateMonthlyReport） */
export function generateMonthlyReport(params: {
  year: number;
  month: number;
  levers: LeverLike[];
  checkIns: CheckInLike[];
  badges: BadgeUnlockLike[];
  monthlyBoss: MonthlyBossLike | null;
  stats: UserStats;
  today: string;
  badgeNameOf: (badgeId: string) => string;
}): MonthlyReport {
  const { year, month, levers, checkIns, badges, monthlyBoss, stats, today } = params;

  const monthCheckIns = checkIns.filter((c) => {
    const ym = yearMonthOf(c.date);
    return ym.year === year && ym.month === month;
  });
  const checkInDays = monthCheckIns.length;
  const totalDays = daysInMonthOf(year, month);

  const checkInDates = checkIns.map((c) => c.date);
  // Flutter 版月报的 longestStreak 字段实际填的是当前连续天数，保持一致
  const streak = calculateStreak(checkInDates, today);

  let monthXp = 0;
  for (const c of monthCheckIns) {
    monthXp += calculateCheckInXP({
      completedLevers: c.leverIds.length,
      totalLevers: levers.length,
      currentStreak: 0,
    });
  }

  let bossDefeated = false;
  let bossTotalHp = 0;
  if (monthlyBoss && monthlyBoss.year === year && monthlyBoss.month === month) {
    bossTotalHp = monthlyBoss.totalDays;
    bossDefeated = monthlyBoss.hp >= monthlyBoss.totalDays;
  }

  const nowYm = yearMonthOf(today);
  const badgesEarned = badges
    .filter((b) => {
      if (!b.unlockedAt) return false;
      const ym = yearMonthOf(b.unlockedAt.slice(0, 10));
      return ym.year === year && ym.month === month;
    })
    .map((b) => params.badgeNameOf(b.badgeId));

  const newIdentity =
    nowYm.year === year && nowYm.month === month ? levelTitle(stats.level) : null;

  return {
    year,
    month,
    checkInDays,
    totalDays,
    bossDefeated,
    bossTotalHp,
    longestStreak: streak,
    xpEarned: monthXp,
    badgesEarned,
    newIdentity,
  };
}

/** 生成年报（对应 generateYearlyReport） */
export function generateYearlyReport(params: {
  year: number;
  checkIns: CheckInLike[];
  monthlyBosses: MonthlyBossLike[];
  badges: BadgeUnlockLike[];
  stats: UserStats;
  badgeNameOf: (badgeId: string) => string;
}): YearlyReport {
  const { year, checkIns, monthlyBosses, badges, stats } = params;

  const totalCheckInDays = checkIns.filter(
    (c) => yearMonthOf(c.date).year === year,
  ).length;

  const longestStreak = calculateLongestStreak(checkIns.map((c) => c.date));

  let bossesDefeated = 0;
  for (const boss of monthlyBosses) {
    if (boss.year === year && boss.hp >= boss.totalDays) bossesDefeated++;
  }

  const badgesEarned = badges
    .filter((b) => b.unlockedAt && yearMonthOf(b.unlockedAt.slice(0, 10)).year === year)
    .map((b) => params.badgeNameOf(b.badgeId));

  return {
    year,
    totalCheckInDays,
    bossesDefeated,
    longestStreak,
    totalXP: stats.totalXP,
    level: stats.level,
    badgesEarned,
  };
}

/** 日报一句话摘要（对应 getDailySummary） */
export function dailySummary(report: DailyReport): string {
  if (report.completedLevers === 0) return '今天还没有打卡，快去完成行动吧！';
  if (report.completedLevers === report.totalLevers) {
    return `🎉 今天完美完成！获得${report.xpEarned}XP，连续${report.streak}天`;
  }
  return `今日已完成${report.completedLevers}/${report.totalLevers}个杠杆 🔥${report.streak}天连续`;
}

/** 周报一句话摘要（对应 getWeeklySummary） */
export function weeklySummary(report: WeeklyReport): string {
  if (report.checkInDays === 0) return '本周还没有打卡记录';
  if (report.checkInDays >= 6) {
    return `🌟 本周出勤${report.checkInDays}/7天，继续保持！`;
  }
  const diff = Math.abs(report.checkInDays - report.previousWeekDays);
  return `本周打卡${report.checkInDays}/7天，比上周${report.checkInDays > report.previousWeekDays ? '多' : '少'}${diff}天`;
}

/** 单月是否全勤（完美月份徽章判定：单月打卡天数 == 当月总天数） */
export function isPerfectMonth(
  checkInDates: string[],
  year: number,
  month: number,
): boolean {
  const total = daysInMonthOf(year, month);
  return total > 0 && monthlyCheckInCount(checkInDates, year, month) === total;
}
