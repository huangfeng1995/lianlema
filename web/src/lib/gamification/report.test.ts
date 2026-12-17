import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/date';
import {
  dailySummary,
  generateDailyReport,
  generateMonthlyReport,
  generateWeeklyReport,
  generateYearlyReport,
  isPerfectMonth,
  weeklySummary,
  type CheckInLike,
} from './report';
import { getBadgeDefinition } from './badges';
import type { UserStats } from './xp';

// 用例从 lib/utils/report_service.dart 反推
const TODAY = '2026-10-16';
const levers = [
  { id: 'l1', plan: '晨跑 30 分钟' },
  { id: 'l2', plan: '读书 20 页' },
];
const stats: UserStats = {
  level: 3,
  currentXP: 50,
  totalXP: 350,
  streak: 2,
  totalCheckIns: 10,
};
const nameOf = (id: string) => getBadgeDefinition(id)?.name ?? id;

function ci(date: string, n = 2): CheckInLike {
  return { date, leverIds: levers.slice(0, n).map((l) => l.id) };
}

describe('generateDailyReport', () => {
  it('未打卡：0 个杠杆', () => {
    const r = generateDailyReport({ date: TODAY, levers, checkIns: [], today: TODAY });
    expect(r).toMatchObject({ completedLevers: 0, totalLevers: 2, xpEarned: 10, streak: 0 });
    expect(r.completedContents).toEqual([]);
  });

  it('完成部分杠杆：只统计已完成的 plan', () => {
    const r = generateDailyReport({
      date: TODAY,
      levers,
      checkIns: [ci(TODAY, 1)],
      today: TODAY,
    });
    expect(r.completedLevers).toBe(1);
    expect(r.completedContents).toEqual(['晨跑 30 分钟']);
    expect(r.xpEarned).toBe(10);
  });

  it('全部完成：15 XP', () => {
    const r = generateDailyReport({
      date: TODAY,
      levers,
      checkIns: [ci(TODAY)],
      today: TODAY,
    });
    expect(r.completedLevers).toBe(2);
    expect(r.xpEarned).toBe(15);
    expect(r.streak).toBe(1);
  });

  it('连续 7 天全勤：45 XP', () => {
    const checkIns = [ci(TODAY)];
    for (let i = 1; i < 7; i++) checkIns.push(ci(addDays(TODAY, -i)));
    const r = generateDailyReport({ date: TODAY, levers, checkIns, today: TODAY });
    expect(r.streak).toBe(7);
    expect(r.xpEarned).toBe(45);
  });
});

describe('dailySummary', () => {
  const mk = (completed: number, total: number, xp: number, streak: number) => ({
    date: TODAY, completedLevers: completed, totalLevers: total,
    xpEarned: xp, streak, completedContents: [],
  });

  it('未打卡', () => {
    expect(dailySummary(mk(0, 2, 10, 0))).toBe('今天还没有打卡，快去完成行动吧！');
  });

  it('全勤', () => {
    expect(dailySummary(mk(2, 2, 15, 3))).toBe('🎉 今天完美完成！获得15XP，连续3天');
  });

  it('部分完成', () => {
    expect(dailySummary(mk(1, 2, 10, 5))).toBe('今日已完成1/2个杠杆 🔥5天连续');
  });
});

describe('generateWeeklyReport', () => {
  it('空周：0 天打卡', () => {
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns: [] });
    expect(r).toMatchObject({ weekStart: '2026-10-10', weekEnd: TODAY, checkInDays: 0, previousWeekDays: 0 });
    expect(r.highlights).toEqual([]);
  });

  it('统计本周 7 天窗口内的打卡数', () => {
    const checkIns = [ci(TODAY), ci('2026-10-14'), ci('2026-10-13')];
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(r.weekStart).toBe('2026-10-10');
    expect(r.checkInDays).toBe(3);
    // 每天 15 XP（周报不叠加里程碑）
    expect(r.xpEarned).toBe(45);
  });

  it('窗口外的打卡不计入本周', () => {
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns: [ci('2026-10-09')] });
    expect(r.checkInDays).toBe(0);
  });

  it('上周对比 + 高亮文案', () => {
    const checkIns = [ci(TODAY), ci('2026-10-15'), ci('2026-10-14'), ci('2026-10-13'), ci('2026-10-12')];
    // 上周取 2026-10-03 ~ 2026-10-09
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(r.checkInDays).toBe(5);
    expect(r.previousWeekDays).toBe(0);
    expect(r.highlights).toContain('📈 比上周多了5天，继续加油');
    expect(r.highlights).toContain('🔥 打卡习惯已养成');
  });

  it('本周全勤高亮', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) => ci(addDays('2026-10-10', i)));
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(r.checkInDays).toBe(7);
    expect(r.highlights[0]).toBe('🌟 本周全勤！太棒了');
  });

  it('少于上周时给出追赶文案', () => {
    const checkIns = [ci(TODAY), ...Array.from({ length: 3 }, (_, i) => ci(addDays('2026-10-03', i)))];
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(r.highlights).toContain('💪 下周要迎头赶上');
  });

  it('longestStreak 取历史最长', () => {
    const checkIns = [
      ...Array.from({ length: 9 }, (_, i) => ci(addDays('2026-09-01', i))),
      ci(TODAY),
    ];
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(r.longestStreak).toBe(9);
  });
});

describe('weeklySummary', () => {
  it('无打卡', () => {
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns: [] });
    expect(weeklySummary(r)).toBe('本周还没有打卡记录');
  });

  it('出勤 >= 6 天', () => {
    const checkIns = Array.from({ length: 6 }, (_, i) => ci(addDays('2026-10-11', i)));
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(weeklySummary(r)).toBe('🌟 本周出勤6/7天，继续保持！');
  });

  it('比上周少', () => {
    const checkIns = [ci(TODAY), ci('2026-10-03'), ci('2026-10-04')];
    const r = generateWeeklyReport({ weekEnd: TODAY, levers, checkIns });
    expect(weeklySummary(r)).toBe('本周打卡1/7天，比上周少1天');
  });
});

describe('generateMonthlyReport', () => {
  const checkIns = [ci('2026-10-01'), ci('2026-10-02'), ci('2026-10-03'), ci('2026-10-15'), ci(TODAY)];

  it('当月：打卡天数 / 当月总天数 / XP', () => {
    const r = generateMonthlyReport({
      year: 2026, month: 10, levers, checkIns, badges: [], monthlyBoss: null, stats, today: TODAY, badgeNameOf: nameOf,
    });
    expect(r.checkInDays).toBe(5);
    expect(r.totalDays).toBe(31);
    expect(r.xpEarned).toBe(75); // 5 天 × 15
    expect(r.bossDefeated).toBe(false);
    expect(r.newIdentity).toBe('初出茅庐'); // level 3 ≤ 5 → 初出茅庐
  });

  it('Boss 击败判定 hp >= totalDays', () => {
    const r = generateMonthlyReport({
      year: 2026, month: 10, levers, checkIns, badges: [], stats, today: TODAY, badgeNameOf: nameOf,
      monthlyBoss: { year: 2026, month: 10, totalDays: 30, hp: 30 },
    });
    expect(r.bossDefeated).toBe(true);
    expect(r.bossTotalHp).toBe(30);
  });

  it('非当前月的报表 newIdentity 为 null', () => {
    const r = generateMonthlyReport({
      year: 2026, month: 9, levers, checkIns, badges: [], monthlyBoss: null, stats, today: TODAY, badgeNameOf: nameOf,
    });
    expect(r.newIdentity).toBeNull();
    expect(r.checkInDays).toBe(0);
  });

  it('统计当月解锁的徽章名', () => {
    const r = generateMonthlyReport({
      year: 2026, month: 10, levers, checkIns, stats, today: TODAY, badgeNameOf: nameOf,
      monthlyBoss: null,
      badges: [
        { badgeId: '1', unlockedAt: '2026-10-01T02:00:00.000Z' },
        { badgeId: '2', unlockedAt: '2026-10-16T02:00:00.000Z' },
        { badgeId: '3', unlockedAt: '2026-09-20T02:00:00.000Z' },
      ],
    });
    expect(r.badgesEarned).toEqual(['初醒', '连续7天']);
  });

  it('longestStreak 字段沿用 Flutter 版的当前连续天数口径', () => {
    const r = generateMonthlyReport({
      year: 2026, month: 10, levers, checkIns: [ci(TODAY), ci('2026-10-15')],
      badges: [], monthlyBoss: null, stats, today: TODAY, badgeNameOf: nameOf,
    });
    expect(r.longestStreak).toBe(2);
  });
});

describe('generateYearlyReport', () => {
  it('全年汇总', () => {
    const r = generateYearlyReport({
      year: 2026,
      checkIns: [ci('2026-01-01'), ci('2026-06-01'), ci('2025-12-31')],
      monthlyBosses: [
        { year: 2026, month: 1, totalDays: 31, hp: 31 },
        { year: 2026, month: 6, totalDays: 30, hp: 12 },
        { year: 2025, month: 12, totalDays: 31, hp: 31 },
      ],
      badges: [
        { badgeId: '1', unlockedAt: '2026-01-01T02:00:00.000Z' },
        { badgeId: '3', unlockedAt: '2025-05-01T02:00:00.000Z' },
      ],
      stats,
      badgeNameOf: nameOf,
    });
    expect(r.totalCheckInDays).toBe(2); // 不含 2025 年
    expect(r.bossesDefeated).toBe(1); // 只算 2026 年且 hp 达标
    // 2025-12-31 与 2026-01-01 相邻，历史最长连续段为 2
    expect(r.longestStreak).toBe(2);
    expect(r.totalXP).toBe(350);
    expect(r.level).toBe(3);
    expect(r.badgesEarned).toEqual(['初醒']);
  });
});

describe('isPerfectMonth', () => {
  it('单月全勤', () => {
    const all = Array.from({ length: 30 }, (_, i) => `2026-09-${String(i + 1).padStart(2, '0')}`);
    expect(isPerfectMonth(all, 2026, 9)).toBe(true);
  });

  it('缺一天则不算', () => {
    const almost = Array.from({ length: 29 }, (_, i) => `2026-09-${String(i + 1).padStart(2, '0')}`);
    expect(isPerfectMonth(almost, 2026, 9)).toBe(false);
  });

  it('当前进行中的月份不满月不算', () => {
    expect(isPerfectMonth([TODAY], 2026, 10)).toBe(false);
  });
});
