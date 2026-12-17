// 连续打卡天数。移植自 lib/utils/date_utils.dart 的 AppDateUtils.calculateStreak。
// 纯函数：checkInDates 与 today 均为 yyyy-MM-dd 字符串，不读系统时间。

import { addDays, daysBetween } from '@/lib/date';

/**
 * 当前连续打卡天数。
 * 口径与 Flutter 版一致：
 * 1. 最新一次打卡必须是今天或昨天，否则连续中断，返回 0；
 * 2. 从最新一天往回数，相邻差 1 天则累加，同一天重复记录跳过，遇到缺口中断。
 */
export function calculateStreak(checkInDates: string[], today: string): number {
  if (checkInDates.length === 0) return 0;

  const sorted = [...checkInDates].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));

  const todayOnly = today;
  const yesterdayOnly = addDays(todayOnly, -1);

  const latestDate = sorted[0];
  if (latestDate !== todayOnly && latestDate !== yesterdayOnly) {
    return 0;
  }

  let streak = 1;
  let current = latestDate;

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i];
    const diff = daysBetween(prev, current); // current - prev

    if (diff === 1) {
      streak++;
      current = prev;
    } else if (diff === 0) {
      // 同一天不计算
      continue;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * 历史最长连续天数。
 * 对应 report_service.dart 中两处重复的 longestStreak 循环逻辑。
 */
export function calculateLongestStreak(checkInDates: string[]): number {
  let longest = 0;
  let current = 0;
  let prev: string | null = null;

  const sorted = [...checkInDates].sort();
  for (const d of sorted) {
    if (prev === null) {
      current = 1;
    } else {
      const diff = daysBetween(prev, d);
      if (diff === 1) {
        current++;
      } else {
        if (current > longest) longest = current;
        current = 1;
      }
    }
    prev = d;
  }
  if (current > longest) longest = current;
  return longest;
}

/** 是否存在「中断后重新连续 7 天」：当前 streak>=7，且历史上出现过更长的一段连续 */
export function hasRestartedAfterBreak(
  checkInDates: string[],
  currentStreak: number,
): boolean {
  if (currentStreak < 7) return false;
  return calculateLongestStreak(checkInDates) > currentStreak;
}

/** 指定月份的打卡天数（month 为 1-12） */
export function monthlyCheckInCount(
  checkInDates: string[],
  year: number,
  month: number,
): number {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return checkInDates.filter((d) => d.startsWith(prefix)).length;
}
