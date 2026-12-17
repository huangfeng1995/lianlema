import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import {
  calculateLongestStreak,
  calculateStreak,
  hasRestartedAfterBreak,
  monthlyCheckInCount,
} from './streak';

// 用例从 lib/utils/date_utils.dart 的 calculateStreak 反推
const TODAY = '2026-10-16';
const YESTERDAY = '2026-10-15';

function daysEndingAtToday(n: number): string[] {
  // 返回含今天在内、往前连续 n 天的日期
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(TODAY, -i));
  return out;
}

describe('calculateStreak', () => {
  it('空列表返回 0', () => {
    expect(calculateStreak([], TODAY)).toBe(0);
  });

  it('只有今天 → 1', () => {
    expect(calculateStreak([TODAY], TODAY)).toBe(1);
  });

  it('只有昨天 → 1（昨天未打卡但连续未断）', () => {
    expect(calculateStreak([YESTERDAY], TODAY)).toBe(1);
  });

  it('连续 7 天（含今天）→ 7', () => {
    expect(calculateStreak(daysEndingAtToday(7), TODAY)).toBe(7);
  });

  it('连续 6 天 + 昨天的记录仍算连续', () => {
    const dates = [...daysEndingAtToday(6), YESTERDAY];
    // 排序后最新是今天，连续 6 天
    expect(calculateStreak(dates, TODAY)).toBe(6);
  });

  it('前天是最新记录 → 0（超过昨天即中断）', () => {
    expect(calculateStreak([addDays(TODAY, -2)], TODAY)).toBe(0);
  });

  it('中间断一天：连续段只算最后一段', () => {
    // 今天往前 3 天连续，更早的记录已断
    const dates = [...daysEndingAtToday(3), addDays(TODAY, -5), addDays(TODAY, -6)];
    expect(calculateStreak(dates, TODAY)).toBe(3);
  });

  it('输入乱序也能正确排序', () => {
    const dates = [TODAY, addDays(TODAY, -3), addDays(TODAY, -1), addDays(TODAY, -2)];
    expect(calculateStreak(dates, TODAY)).toBe(4);
  });

  it('重复日期不重复计数', () => {
    const dates = [TODAY, TODAY, YESTERDAY, addDays(TODAY, -2)];
    expect(calculateStreak(dates, TODAY)).toBe(3);
  });

  it('最新是昨天时，昨天的连续段照常计算', () => {
    const dates = [addDays(TODAY, -1), addDays(TODAY, -2), addDays(TODAY, -3)];
    expect(calculateStreak(dates, TODAY)).toBe(3);
  });

  it('30 天连续', () => {
    expect(calculateStreak(daysEndingAtToday(30), TODAY)).toBe(30);
  });
});

describe('calculateLongestStreak', () => {
  it('空列表 → 0', () => {
    expect(calculateLongestStreak([])).toBe(0);
  });

  it('单天 → 1', () => {
    expect(calculateLongestStreak(['2026-10-16'])).toBe(1);
  });

  it('取历史最长段', () => {
    // 5 天段 + 3 天段
    const dates = [
      '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05',
      '2026-02-01', '2026-02-02', '2026-02-03',
    ];
    expect(calculateLongestStreak(dates)).toBe(5);
  });

  it('乱序输入同样正确', () => {
    const dates = [
      '2026-01-03', '2026-01-01', '2026-01-05', '2026-01-02', '2026-01-04',
    ];
    expect(calculateLongestStreak(dates)).toBe(5);
  });
});

describe('hasRestartedAfterBreak', () => {
  it('streak < 7 时为 false', () => {
    expect(hasRestartedAfterBreak(daysEndingAtToday(6), 6)).toBe(false);
  });

  it('streak=7 且历史最长也是 7 → false（没有中断过）', () => {
    expect(hasRestartedAfterBreak(daysEndingAtToday(7), 7)).toBe(false);
  });

  it('中断后重新连 7 天 → true（历史存在更长的一段）', () => {
    const past = Array.from({ length: 10 }, (_, i) => `2026-01-${String(i + 1).padStart(2, '0')}`);
    expect(hasRestartedAfterBreak([...past, ...daysEndingAtToday(7)], 7)).toBe(true);
  });

  it('历史最长段不比当前长 → false', () => {
    const past = ['2026-01-01', '2026-01-02', '2026-01-03'];
    expect(hasRestartedAfterBreak([...past, ...daysEndingAtToday(7)], 7)).toBe(false);
  });
});

describe('monthlyCheckInCount', () => {
  it('统计指定月份的打卡天数', () => {
    const dates = ['2026-10-01', '2026-10-15', '2026-10-16', '2026-09-30'];
    expect(monthlyCheckInCount(dates, 2026, 10)).toBe(3);
  });

  it('跨年不串月', () => {
    expect(monthlyCheckInCount(['2026-01-05'], 2025, 1)).toBe(0);
  });
});
