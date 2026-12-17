import { describe, expect, it } from 'vitest';
import {
  BADGE_DEFINITIONS,
  checkBadgeUnlocks,
  getBadgeDefinition,
  shouldUnlockBadge,
  type BadgeConditions,
} from './badges';

// 用例从 lib/utils/xp_service.dart 的 checkBadgeUnlocks 反推

const base: BadgeConditions = {
  totalCheckIns: 0,
  currentStreak: 0,
  bossDefeated: false,
  bossesDefeatedCount: 0,
  perfectMonth: false,
  restartedAfterBreak: false,
};

describe('BADGE_DEFINITIONS', () => {
  it('共 10 枚，id 为 1~10', () => {
    expect(BADGE_DEFINITIONS).toHaveLength(10);
    expect(BADGE_DEFINITIONS.map((b) => b.id)).toEqual([
      '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
    ]);
  });

  it('名称与 Flutter 版 _defaultBadges 一致', () => {
    expect(BADGE_DEFINITIONS.map((b) => b.name)).toEqual([
      '初醒', '连续7天', '连续14天', '连续30天', '连续100天',
      '完成第1个挑战', '月度冠军', '反愿景坚守者', '完美月份', '重新出发',
    ]);
  });

  it('getBadgeDefinition 按 id 查询', () => {
    expect(getBadgeDefinition('2')?.name).toBe('连续7天');
    expect(getBadgeDefinition('99')).toBeUndefined();
  });
});

describe('shouldUnlockBadge', () => {
  it('徽章 1：首次打卡', () => {
    expect(shouldUnlockBadge('1', { ...base, totalCheckIns: 1 })).toBe(true);
    expect(shouldUnlockBadge('1', base)).toBe(false);
  });

  it('徽章 2/3/4/5：连续 7/14/30/100 天', () => {
    expect(shouldUnlockBadge('2', { ...base, currentStreak: 7 })).toBe(true);
    expect(shouldUnlockBadge('2', { ...base, currentStreak: 6 })).toBe(false);
    expect(shouldUnlockBadge('3', { ...base, currentStreak: 14 })).toBe(true);
    expect(shouldUnlockBadge('4', { ...base, currentStreak: 30 })).toBe(true);
    expect(shouldUnlockBadge('5', { ...base, currentStreak: 100 })).toBe(true);
    expect(shouldUnlockBadge('5', { ...base, currentStreak: 99 })).toBe(false);
  });

  it('徽章 6：击败首个 Boss', () => {
    expect(shouldUnlockBadge('6', { ...base, bossDefeated: true })).toBe(true);
    expect(shouldUnlockBadge('6', base)).toBe(false);
  });

  it('徽章 7：12 个月内击败 >= 6 个 Boss', () => {
    expect(shouldUnlockBadge('7', { ...base, bossesDefeatedCount: 6 })).toBe(true);
    expect(shouldUnlockBadge('7', { ...base, bossesDefeatedCount: 5 })).toBe(false);
  });

  it('徽章 8：暂不支持，永远 false', () => {
    expect(
      shouldUnlockBadge('8', {
        ...base,
        totalCheckIns: 365,
        currentStreak: 365,
        bossDefeated: true,
        bossesDefeatedCount: 12,
        perfectMonth: true,
        restartedAfterBreak: true,
      }),
    ).toBe(false);
  });

  it('徽章 9：完美月份', () => {
    expect(shouldUnlockBadge('9', { ...base, perfectMonth: true })).toBe(true);
    expect(shouldUnlockBadge('9', base)).toBe(false);
  });

  it('徽章 10：中断后重连且 streak>=7', () => {
    expect(shouldUnlockBadge('10', { ...base, currentStreak: 7, restartedAfterBreak: true })).toBe(true);
    expect(shouldUnlockBadge('10', { ...base, currentStreak: 6, restartedAfterBreak: true })).toBe(false);
    expect(shouldUnlockBadge('10', { ...base, currentStreak: 7 })).toBe(false);
  });

  it('未知 id 返回 false', () => {
    expect(shouldUnlockBadge('999', base)).toBe(false);
  });
});

describe('checkBadgeUnlocks', () => {
  it('首次打卡同时解锁徽章 1', () => {
    const { newlyUnlockedIds } = checkBadgeUnlocks([], { ...base, totalCheckIns: 1 });
    expect(newlyUnlockedIds).toEqual(['1']);
  });

  it('连续 7 天解锁徽章 1 和 2（若都还没解锁）', () => {
    const { newlyUnlockedIds } = checkBadgeUnlocks([], { ...base, totalCheckIns: 7, currentStreak: 7 });
    expect(newlyUnlockedIds).toEqual(['1', '2']);
  });

  it('已解锁的不再重复返回', () => {
    const { unlockedIds, newlyUnlockedIds } = checkBadgeUnlocks(
      ['1'],
      { ...base, totalCheckIns: 8, currentStreak: 7 },
    );
    expect(newlyUnlockedIds).toEqual(['2']);
    expect(unlockedIds).toContain('1');
    expect(unlockedIds).toContain('2');
  });

  it('全部条件满足时解锁除徽章 8 外的所有徽章', () => {
    const { newlyUnlockedIds } = checkBadgeUnlocks([], {
      totalCheckIns: 100,
      currentStreak: 100,
      bossDefeated: true,
      bossesDefeatedCount: 12,
      perfectMonth: true,
      restartedAfterBreak: true,
    });
    expect(newlyUnlockedIds).toEqual(['1', '2', '3', '4', '5', '6', '7', '9', '10']);
  });
});
