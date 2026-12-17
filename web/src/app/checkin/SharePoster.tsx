'use client';

import { useEffect, useRef, useState } from 'react';
import {
  bossSummary,
  leverSummary,
  posterFileName,
  posterLayout,
  pickPosterBadge,
  progressPercent,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  type BadgeLike,
  type PosterData,
} from '@/lib/poster';

type Props = {
  date: string;
  streak: number;
  completedLevers: number;
  totalLevers: number;
  level: number;
  levelTitle: string;
  bossHp: number;
  bossTotal: number;
  unlockedBadges: BadgeLike[];
};

/** 绘制 750×1334 竖版成就海报 */
export default function SharePoster(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const badge = pickPosterBadge(props.unlockedBadges);
  const data: PosterData = {
    date: props.date,
    streak: props.streak,
    completedLevers: props.completedLevers,
    totalLevers: props.totalLevers,
    level: props.level,
    levelTitle: props.levelTitle,
    bossHp: props.bossHp,
    bossTotal: props.bossTotal,
    badge,
  };
  // data 每次渲染都是新对象，用序列化后的标量作为依赖，避免 effect 死循环
  const dataKey = [
    data.date, data.streak, data.completedLevers, data.totalLevers,
    data.level, data.levelTitle, data.bossHp, data.bossTotal, data.badge?.id ?? '',
  ].join('|');

  // 只在弹层打开时绘制，避免无谓的开销
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('当前浏览器不支持 Canvas');
      return;
    }

    canvas.width = POSTER_WIDTH;
    canvas.height = POSTER_HEIGHT;

    // 背景
    const bg = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT);
    bg.addColorStop(0, '#171717');
    bg.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

    const L = posterLayout(1);
    ctx.textAlign = 'center';

    // 标题
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('今日成就', POSTER_WIDTH / 2, L.titleY);

    // 日期
    ctx.fillStyle = '#a3a3a3';
    ctx.font = '36px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(data.date, POSTER_WIDTH / 2, L.dateY);

    // 连续天数
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 120px -apple-system, sans-serif';
    ctx.fillText(`${data.streak}`, POSTER_WIDTH / 2, L.streakY);
    ctx.fillStyle = '#d4d4d4';
    ctx.font = '34px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('天连续打卡 🔥', POSTER_WIDTH / 2, L.streakY + 56);

    // 杠杆完成
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 48px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(leverSummary(data), POSTER_WIDTH / 2, L.leverY);

    // 等级与称号
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`Lv.${data.level} ${data.levelTitle}`, POSTER_WIDTH / 2, L.levelY);

    // Boss 进度条
    ctx.fillStyle = '#a3a3a3';
    ctx.font = '36px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`本月 Boss ${bossSummary(data)}`, POSTER_WIDTH / 2, L.bossLabelY);

    const barX = (POSTER_WIDTH - L.bossBarW) / 2;
    ctx.fillStyle = '#404040';
    ctx.beginPath();
    ctx.roundRect(barX, L.bossBarY, L.bossBarW, L.bossBarH, L.bossBarH / 2);
    ctx.fill();

    const filledW = (L.bossBarW * progressPercent(data.bossHp, data.bossTotal)) / 100;
    if (filledW > 0) {
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.roundRect(barX, L.bossBarY, filledW, L.bossBarH, L.bossBarH / 2);
      ctx.fill();
    }

    // 徽章
    if (badge) {
      ctx.font = '96px -apple-system, sans-serif';
      ctx.fillText(badge.emoji, POSTER_WIDTH / 2, L.badgeY);
      ctx.fillStyle = '#d4d4d4';
      ctx.font = '32px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(`徽章：${badge.name}`, POSTER_WIDTH / 2, L.badgeY + 60);
    }

    // 页脚
    ctx.fillStyle = '#737373';
    ctx.font = 'bold 40px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('练了吗', POSTER_WIDTH / 2, L.footerY);

    // 用 data URL，无需 revokeObjectURL
    setUrl(canvas.toDataURL('image/png'));
  }, [open, dataKey]);

  function download() {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = posterFileName(props.date);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function share() {
    if (!url) return;
    // 有原生分享就调，没有就退回下载
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share === 'function') {
      try {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], posterFileName(props.date), { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
          await nav.share({ files: [file], title: '今日成就' });
          return;
        }
      } catch {
        // 用户取消分享时静默处理
      }
    }
    download();
  }

  return (
    <>
      <button
        onClick={() => {
          setError('');
          setOpen(true);
        }}
        className="key-secondary"
      >
        分享今日成就
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-full w-full max-w-sm flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {url && !error && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={url}
                alt="今日成就海报"
                className="max-h-[70vh] w-auto rounded-lg"
              />
            )}
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex w-full gap-2">
              <button
                onClick={download}
                disabled={!url}
                className="flex-1 rounded-lg bg-white py-2.5 text-sm font-medium text-neutral-900 disabled:opacity-40"
              >
                保存图片
              </button>
              <button
                onClick={share}
                disabled={!url}
                className="flex-1 rounded-lg border border-white/40 py-2.5 text-sm font-medium text-white disabled:opacity-40"
              >
                分享
              </button>
              <button
                onClick={() => setOpen(false)}
                className="flex-1 rounded-lg border border-white/40 py-2.5 text-sm font-medium text-white"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
