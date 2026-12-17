import { describe, expect, it } from 'vitest';
import {
  bossSummary,
  leverSummary,
  pickPosterBadge,
  posterFileName,
  posterLayout,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  progressPercent,
  type BadgeLike,
  type PosterData,
} from './poster';

const badges: BadgeLike[] = [
  { id: '1', name: '初醒', emoji: '🚀' },
  { id: '2', name: '连续7天', emoji: '🔥' },
];

const base: PosterData = {
  date: '2026-10-16',
  streak: 7,
  completedLevers: 3,
  totalLevers: 4,
  level: 2,
  levelTitle: '小有所成',
  bossHp: 12,
  bossTotal: 31,
  badge: badges[1],
};

describe('海报尺寸', () => {
  it('固定 750×1334 竖版', () => {
    expect(POSTER_WIDTH).toBe(750);
    expect(POSTER_HEIGHT).toBe(1334);
  });
});

describe('progressPercent', () => {
  it('正常换算并四舍五入', () => {
    expect(progressPercent(12, 31)).toBe(39);
    expect(progressPercent(1, 3)).toBe(33);
  });

  it('total<=0 返回 0，不产生 NaN/Infinity', () => {
    expect(progressPercent(5, 0)).toBe(0);
    expect(progressPercent(0, 0)).toBe(0);
    expect(progressPercent(5, -1)).toBe(0);
  });

  it('越界值被夹紧到 0~100', () => {
    expect(progressPercent(40, 31)).toBe(100);
    expect(progressPercent(-3, 31)).toBe(0);
  });

  it('满值返回 100', () => {
    expect(progressPercent(31, 31)).toBe(100);
  });
});

describe('pickPosterBadge', () => {
  it('优先取最近解锁的（数组末尾）', () => {
    expect(pickPosterBadge(badges)).toEqual(badges[1]);
  });

  it('没有徽章时返回 null', () => {
    expect(pickPosterBadge([])).toBeNull();
  });
});

describe('leverSummary', () => {
  it('部分完成显示 n/m', () => {
    expect(leverSummary(base)).toBe('3/4');
  });

  it('全部完成显示中文文案', () => {
    expect(leverSummary({ ...base, completedLevers: 4 })).toBe('今日全部完成');
  });

  it('没有杠杆时给出提示', () => {
    expect(leverSummary({ ...base, completedLevers: 0, totalLevers: 0 })).toBe('今天还没设置杠杆');
  });
});

describe('bossSummary', () => {
  it('进行中显示 hp/total', () => {
    expect(bossSummary(base)).toBe('12/31 天');
  });

  it('击败显示庆祝文案', () => {
    expect(bossSummary({ ...base, bossHp: 31 })).toBe('本月 Boss 已击败 🎉');
  });

  it('未设定 Boss 时给出提示', () => {
    expect(bossSummary({ ...base, bossHp: 0, bossTotal: 0 })).toBe('本月 Boss 未设定');
  });
});

describe('posterFileName', () => {
  it('按日期生成文件名', () => {
    expect(posterFileName('2026-10-16')).toBe('lianlema-2026-10-16.png');
  });
});

describe('posterLayout', () => {
  it('scale=1 时坐标基于 750×1334 设计稿', () => {
    const l = posterLayout(1);
    expect(l.bossBarW).toBe(560);
    expect(l.bossBarH).toBe(24);
    expect(l.bossBarY).toBe(950);
  });

  it('scale 等比缩放所有坐标', () => {
    const l = posterLayout(0.5);
    expect(l.bossBarW).toBe(280);
    expect(l.bossBarH).toBe(12);
    expect(l.titleY).toBe(90);
  });

  it('从上到下单调递增（scale=1）', () => {
    const l = posterLayout(1);
    expect(l.titleY).toBeLessThan(l.dateY);
    expect(l.dateY).toBeLessThan(l.streakY);
    expect(l.streakY).toBeLessThan(l.leverY);
    expect(l.leverY).toBeLessThan(l.levelY);
    expect(l.levelY).toBeLessThan(l.bossLabelY);
    expect(l.bossLabelY).toBeLessThan(l.bossBarY);
    expect(l.badgeY).toBeGreaterThan(l.bossBarY);
    expect(l.footerY).toBeGreaterThan(l.badgeY);
    expect(l.footerY).toBeLessThanOrEqual(1334);
  });
});
