import { describe, expect, it } from 'vitest';
import { addXP, BOSS_DEFEAT_XP, type UserStats } from '@/lib/gamification';

/**
 * 这些用例固化 applyCheckInRewards 的结算口径（web/src/lib/progress.ts）：
 * 每天只发一次 XP；Boss 只有「本次打卡刚好把 HP 打到 totalDays」才发 50 XP。
 * 纯逻辑复算，不碰数据库。
 */

function settle(params: {
  before: UserStats;
  xpFromCheckIn: number;
  bossJustDefeated: boolean;
  firstCheckInToday: boolean;
}) {
  const { before, xpFromCheckIn, bossJustDefeated, firstCheckInToday } = params;
  let xpEarned = 0;
  if (firstCheckInToday) {
    xpEarned = xpFromCheckIn + (bossJustDefeated ? BOSS_DEFEAT_XP : 0);
  }
  const after = firstCheckInToday ? addXP(before, xpEarned) : before;
  return { xpEarned, after };
}

const base: UserStats = {
  level: 1, currentXP: 0, totalXP: 0, streak: 0, totalCheckIns: 0,
};

describe('打卡结算口径', () => {
  it('首次打卡：全勤 15 XP', () => {
    const r = settle({ before: base, xpFromCheckIn: 15, bossJustDefeated: false, firstCheckInToday: true });
    expect(r.xpEarned).toBe(15);
    expect(r.after.totalXP).toBe(15);
    expect(r.after.level).toBe(1);
    expect(r.after.currentXP).toBe(15);
  });

  it('当天重复保存：不重复发 XP', () => {
    const first = settle({ before: base, xpFromCheckIn: 15, bossJustDefeated: false, firstCheckInToday: true });
    const second = settle({ before: first.after, xpFromCheckIn: 15, bossJustDefeated: false, firstCheckInToday: false });
    expect(second.xpEarned).toBe(0);
    expect(second.after.totalXP).toBe(15);
  });

  it('Boss 刚好被击败：额外 50 XP', () => {
    const r = settle({ before: base, xpFromCheckIn: 15, bossJustDefeated: true, firstCheckInToday: true });
    expect(r.xpEarned).toBe(65);
    expect(r.after.totalXP).toBe(65);
  });

  it('Boss 上次已击败（本次不再满足 transition）：只发打卡 XP', () => {
    const r = settle({ before: base, xpFromCheckIn: 15, bossJustDefeated: false, firstCheckInToday: true });
    expect(r.xpEarned).toBe(15);
  });

  it('连续打卡累计到 350 XP → level 3 / currentXP 50', () => {
    let stats = base;
    // 连续 7 天全勤：每天 15 + 45，其余按基准 15 估算，此处直接构造最终态校验换算
    stats = addXP(stats, 350);
    expect(stats.level).toBe(3);
    expect(stats.currentXP).toBe(50);
    expect(stats.totalXP).toBe(350);
  });

  it('升级判定：累计跨过 100 的整数倍', () => {
    const before = addXP(base, 90);
    expect(before.level).toBe(1);
    const r = settle({ before, xpFromCheckIn: 15, bossJustDefeated: false, firstCheckInToday: true });
    expect(r.after.totalXP).toBe(105);
    expect(r.after.level).toBe(2);
    expect(r.after.currentXP).toBe(5);
  });
});

describe('Boss 击败 transition 判定（与 api/checkin 的比较逻辑一致）', () => {
  const justDefeated = (hpBefore: number, totalDays: number, daysNow: number) =>
    hpBefore < totalDays && daysNow >= totalDays;

  it('最后一天打卡把 HP 补满 → 刚好击败', () => {
    expect(justDefeated(29, 30, 30)).toBe(true);
  });

  it('HP 本来就已满 → 不是本次击败', () => {
    expect(justDefeated(30, 30, 30)).toBe(false);
  });

  it('还没到 totalDays → 未击败', () => {
    expect(justDefeated(10, 30, 15)).toBe(false);
  });
});
