import { describe, expect, it } from 'vitest';
import {
  addXP,
  calculateCheckInXP,
  calculateCurrentLevelXP,
  calculateLevel,
  didLevelUp,
  levelProgress,
  levelTitle,
  xpForLevel,
  type UserStats,
} from './xp';

// 用例从 lib/utils/xp_service.dart 反推

describe('calculateCheckInXP', () => {
  it('基础 10 XP（未完成全部杠杆）', () => {
    expect(
      calculateCheckInXP({ completedLevers: 2, totalLevers: 3, currentStreak: 0 }),
    ).toBe(10);
  });

  it('完成全部杠杆 +5 = 15', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 0 }),
    ).toBe(15);
  });

  it('totalLevers 为 0 时不加成（Dart 的 totalLevers > 0 判断）', () => {
    expect(
      calculateCheckInXP({ completedLevers: 0, totalLevers: 0, currentStreak: 0 }),
    ).toBe(10);
  });

  it('streak=6 打卡 XP=15（还没到 7 天里程碑）', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 6 }),
    ).toBe(15);
  });

  it('streak=7 打卡 XP=45（10 + 5 + 30）', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 7 }),
    ).toBe(45);
  });

  it('streak=13 有 1 个里程碑：10 + 5 + 30 = 45', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 13 }),
    ).toBe(45);
  });

  it('streak=6 无里程碑加成：10 + 5 = 15', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 6 }),
    ).toBe(15);
  });

  it('streak=14 打卡 XP=75（10 + 5 + 60）', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 14 }),
    ).toBe(75);
  });

  it('XP 封顶 100：streak=21 且全勤时 10+5+90=105 → 100', () => {
    expect(
      calculateCheckInXP({ completedLevers: 3, totalLevers: 3, currentStreak: 21 }),
    ).toBe(100);
  });

  it('XP 封顶 100：streak=100 全勤', () => {
    expect(
      calculateCheckInXP({ completedLevers: 2, totalLevers: 2, currentStreak: 100 }),
    ).toBe(100);
  });

  it('封顶只在有里程碑加成时生效：streak=7 未全勤 = 40', () => {
    expect(
      calculateCheckInXP({ completedLevers: 1, totalLevers: 3, currentStreak: 7 }),
    ).toBe(40);
  });
});

describe('等级计算', () => {
  it('xpForLevel = level * 100', () => {
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
  });

  it('totalXP=0 → level 1', () => {
    expect(calculateLevel(0)).toBe(1);
    expect(calculateCurrentLevelXP(0)).toBe(0);
  });

  it('totalXP=99 → level 1，currentXP 99', () => {
    expect(calculateLevel(99)).toBe(1);
    expect(calculateCurrentLevelXP(99)).toBe(99);
  });

  it('totalXP=100 → level 2，currentXP 0', () => {
    expect(calculateLevel(100)).toBe(2);
    expect(calculateCurrentLevelXP(100)).toBe(0);
  });

  it('totalXP=350 → level 3，currentXP 50', () => {
    expect(calculateLevel(350)).toBe(3);
    expect(calculateCurrentLevelXP(350)).toBe(50);
  });

  it('totalXP=300 → level 3，currentXP 0（1 级 100 + 2 级 200）', () => {
    expect(calculateLevel(300)).toBe(3);
    expect(calculateCurrentLevelXP(300)).toBe(0);
  });

  it('levelProgress 为 currentXP / (level * 100)', () => {
    expect(levelProgress(350)).toBeCloseTo(50 / 300);
    expect(levelProgress(150)).toBeCloseTo(50 / 200);
  });
});

describe('addXP', () => {
  const stats: UserStats = {
    level: 1,
    currentXP: 90,
    totalXP: 90,
    streak: 3,
    totalCheckIns: 5,
  };

  it('加 XP 后重算 level/currentXP，保留 streak 与 totalCheckIns', () => {
    const next = addXP(stats, 45);
    expect(next.totalXP).toBe(135);
    expect(next.level).toBe(2);
    expect(next.currentXP).toBe(35);
    expect(next.streak).toBe(3);
    expect(next.totalCheckIns).toBe(5);
  });

  it('didLevelUp 判定', () => {
    expect(didLevelUp(stats, addXP(stats, 45))).toBe(true);
    expect(didLevelUp(stats, addXP(stats, 5))).toBe(false);
  });
});

describe('levelTitle', () => {
  it.each([
    [1, '初出茅庐'],
    [5, '初出茅庐'],
    [6, '小有所成'],
    [10, '小有所成'],
    [11, '稳步前行'],
    [20, '稳步前行'],
    [21, '渐入佳境'],
    [30, '渐入佳境'],
    [31, '驾轻就熟'],
    [50, '驾轻就熟'],
    [51, '炉火纯青'],
    [80, '炉火纯青'],
    [81, '出神入化'],
    [100, '出神入化'],
    [101, '登峰造极'],
  ])('level %i → %s', (level, title) => {
    expect(levelTitle(level)).toBe(title);
  });
});
