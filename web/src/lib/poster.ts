// 打卡分享海报的纯计算部分（布局坐标与文案）。
// 绘制动作在 SharePoster.tsx 里做，这里保证数值口径可单测。

export const POSTER_WIDTH = 750;
export const POSTER_HEIGHT = 1334;

/** 海报展示的徽章：优先取用户最近解锁的徽章，没有则回落到首个已解锁徽章 */
export type BadgeLike = { id: string; name: string; emoji: string };

export type PosterData = {
  date: string;
  streak: number;
  completedLevers: number;
  totalLevers: number;
  level: number;
  levelTitle: string;
  bossHp: number;
  bossTotal: number;
  badge: BadgeLike | null;
};

/** 进度百分比，total<=0 时返回 0，避免除零 */
export function progressPercent(value: number, total: number): number {
  if (total <= 0) return 0;
  const pct = (value / total) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/** 从已解锁徽章里挑一个用于海报展示（优先最近解锁，即数组末尾） */
export function pickPosterBadge(unlocked: BadgeLike[]): BadgeLike | null {
  if (unlocked.length === 0) return null;
  return unlocked[unlocked.length - 1];
}

/** 杠杆完成文案：`3/4` 或 `全部完成` */
export function leverSummary(data: PosterData): string {
  if (data.totalLevers === 0) return '今天还没设置杠杆';
  if (data.completedLevers >= data.totalLevers) return '今日全部完成';
  return `${data.completedLevers}/${data.totalLevers}`;
}

/** Boss 进度文案 */
export function bossSummary(data: PosterData): string {
  if (data.bossTotal <= 0) return '本月 Boss 未设定';
  if (data.bossHp >= data.bossTotal) return '本月 Boss 已击败 🎉';
  return `${data.bossHp}/${data.bossTotal} 天`;
}

/** 文件名：`lianlema-2026-10-16.png` */
export function posterFileName(date: string): string {
  return `lianlema-${date}.png`;
}

/** 海报各区块的 y 坐标（设计稿固定 750×1334，按比例换算到任意缩放） */
export function posterLayout(scale: number): {
  titleY: number;
  dateY: number;
  streakY: number;
  leverY: number;
  levelY: number;
  bossLabelY: number;
  bossBarY: number;
  bossBarH: number;
  bossBarW: number;
  badgeY: number;
  footerY: number;
} {
  const s = scale;
  return {
    titleY: 180 * s,
    dateY: 250 * s,
    streakY: 470 * s,
    leverY: 600 * s,
    levelY: 740 * s,
    bossLabelY: 900 * s,
    bossBarY: 950 * s,
    bossBarH: 24 * s,
    bossBarW: 560 * s,
    badgeY: 1130 * s,
    footerY: 1250 * s,
  };
}
