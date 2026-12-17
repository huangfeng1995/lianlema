'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import SharePoster from './SharePoster';
import AppShell from '../AppShell';
import PageHeader from '../PageHeader';

type Lever = { id: string; obstacle: string; plan: string };
type Reward = {
  xpEarned: number;
  leveledUp: boolean;
  level: number;
  levelTitle: string;
  totalXP: number;
  streak: number;
  bossJustDefeated: boolean;
  newBadges: { id: string; name: string; emoji: string }[];
};
export type PosterProps = {
  date: string;
  streak: number;
  completedLevers: number;
  totalLevers: number;
  level: number;
  levelTitle: string;
  bossHp: number;
  bossTotal: number;
  unlockedBadges: { id: string; name: string; emoji: string }[];
};

export default function CheckinClient({ poster }: { poster: PosterProps }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [levers, setLevers] = useState<Lever[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [date, setDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [tip, setTip] = useState('');
  const [reward, setReward] = useState<Reward | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/levers').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/checkin').then((r) => (r.ok ? r.json() : null)),
    ]).then(([leverData, checkinData]) => {
      setLevers(leverData);
      setDate(checkinData?.date ?? '');
      if (checkinData?.leverIds) setChecked(new Set(checkinData.leverIds));
      setLoading(false);
    });
  }, []);

  function toggle(id: string) {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChecked(next);
  }

  async function save() {
    setSaving(true);
    setTip('');
    setReward(null);
    const res = await fetch('/api/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leverIds: [...checked] }),
    });
    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      setTip(`今日已打卡 ${checked.size} / ${levers.length}`);
      setReward(data);
      router.refresh();
    } else {
      setTip('保存失败，请重试');
    }
  }

  if (loading) return <main className="mx-auto max-w-lg px-6 py-8">加载中…</main>;

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-2xl px-6 pb-10 lg:px-12 lg:pb-16">
        <PageHeader title="今日打卡" />
        <p className="eyebrow mb-6">{date}</p>

        {levers.length === 0 ? (
          <p className="text-[0.9375rem] text-ink-600 dark:text-ink-400">
            还没有每日杠杆，先去
            <button
              onClick={() => router.push('/goal')}
              className="mx-1 font-medium text-ember-700 dark:text-ember-400"
            >
              设置六组件
            </button>
          </p>
        ) : (
          <>
            {/* 杠杆：大号按键，未选中=白键帽，已选中=按下并亮起 */}
            <ul className="mb-8 grid gap-3 sm:grid-cols-2 sm:gap-4">
              {levers.map((l, idx) => {
                const on = checked.has(l.id);
                return (
                  <li key={l.id} className="motion-rise" style={{ animationDelay: `${idx * 55}ms` }}>
                    <button
                      onClick={() => toggle(l.id)}
                      aria-pressed={on}
                      className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl px-5 py-4 text-left transition-all duration-150 active:translate-y-0.5 ${
                        on
                          ? 'bg-emerald-500 text-white shadow-[0_3px_0_0_#047857,0_10px_20px_-10px_rgba(16,185,129,0.6)]'
                          : 'bg-white text-ink-900 shadow-[0_2px_0_0_rgba(26,23,19,0.08),0_8px_20px_-14px_rgba(26,23,19,0.35)] dark:bg-surface-dark dark:text-[#f4f1ea] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),0_2px_0_0_rgba(0,0,0,0.4)]'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.9375rem] font-medium">{l.plan}</span>
                        {l.obstacle && (
                          <span
                            className={`mt-1 block text-[0.8125rem] ${
                              on ? 'text-white/75' : 'text-ink-400'
                            }`}
                          >
                            障碍：{l.obstacle}
                          </span>
                        )}
                      </span>
                      {/* key 随状态重挂载，让打勾动画每次勾选都播放 */}
                      <span
                        key={on ? 'on' : 'off'}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-bold ${
                          on
                            ? 'motion-check bg-white text-emerald-600'
                            : 'text-transparent shadow-[inset_0_0_0_1.5px_rgba(26,23,19,0.16)] dark:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.18)]'
                        }`}
                        aria-hidden
                      >
                        ✓
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <button onClick={save} disabled={saving} className="key-primary">
              {saving ? '保存中…' : '保存打卡'}
            </button>
            {tip && <p className="mt-3 text-center text-[0.8125rem] text-ink-400">{tip}</p>}

            {/* 奖励：金色成就面板 */}
            {reward && (
              <div className="console-panel motion-rise mt-8 p-6">
                <p className="eyebrow mb-2 text-white/40">本次收获</p>
                {reward.xpEarned > 0 ? (
                  <p className="flex items-baseline gap-2">
                    <span className="tnum text-[3.25rem] font-bold leading-none tracking-[-0.03em] text-amber-300">
                      +{reward.xpEarned}
                    </span>
                    <span className="text-lg font-semibold text-amber-300/70">XP</span>
                  </p>
                ) : (
                  <p className="text-xl font-semibold text-amber-300">今日 XP 已发放</p>
                )}
                <p className="mt-2 text-[0.9375rem] text-white/75">
                  🔥 连续 {reward.streak} 天 · Lv.{reward.level} {reward.levelTitle}
                </p>
                {reward.leveledUp && (
                  <p className="mt-3 text-[0.9375rem] font-semibold text-amber-300">
                    🎉 升级了！现在是 Lv.{reward.level}
                  </p>
                )}
                {reward.bossJustDefeated && (
                  <p className="mt-1 text-[0.9375rem] font-semibold text-emerald-300">
                    🏆 本月 Boss 已击败，含 50 XP 奖励
                  </p>
                )}
                {reward.newBadges.length > 0 && (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <p className="mb-2 text-[0.6875rem] font-semibold tracking-[0.14em] text-white/40 uppercase">
                      解锁徽章
                    </p>
                    <ul className="space-y-1.5">
                      {reward.newBadges.map((b) => (
                        <li key={b.id} className="text-[0.9375rem] text-amber-200">
                          {b.emoji} {b.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* 分享今日成就：打卡成功后用实时奖励数据覆盖服务端传入的快照 */}
            <div className="mt-4">
              <SharePoster
                {...poster}
                completedLevers={checked.size}
                streak={reward?.streak ?? poster.streak}
                level={reward?.level ?? poster.level}
                levelTitle={reward?.levelTitle ?? poster.levelTitle}
                unlockedBadges={
                  reward && reward.newBadges.length > 0
                    ? [...poster.unlockedBadges, ...reward.newBadges]
                    : poster.unlockedBadges
                }
              />
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
