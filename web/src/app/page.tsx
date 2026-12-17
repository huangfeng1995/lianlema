import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { todayStr, currentYearMonth } from '@/lib/date';
import { BADGE_DEFINITIONS } from '@/lib/gamification';
import { getProgressOverview } from '@/lib/progress';
import AppShell from './AppShell';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const uid = await getSessionUserId();
  if (!uid) redirect('/login');

  const { year, month, daysInMonth } = currentYearMonth();
  const date = todayStr();
  const [goal, boss, levers, checkin, progress] = await Promise.all([
    prisma.goal.findUnique({ where: { userId_year: { userId: uid, year } } }),
    prisma.monthlyBoss.findUnique({
      where: { userId_year_month: { userId: uid, year, month } },
    }),
    prisma.dailyLever.findMany({
      where: { userId: uid },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.checkIn.findUnique({ where: { userId_date: { userId: uid, date } } }),
    getProgressOverview(uid),
  ]);

  const unlockedBadges = new Set(progress.unlockedBadgeIds);
  const doneIds: string[] = checkin ? JSON.parse(checkin.leverIds) : [];
  const goalFilled = goal && (goal.antiVision || goal.vision || goal.yearGoal || goal.constraintText);
  const bossHp = boss?.hp ?? 0;
  const bossTotal = boss?.totalDays ?? daysInMonth;
  const bossDefeated = bossTotal > 0 && bossHp >= bossTotal;
  const leverPct = levers.length ? (doneIds.length / levers.length) * 100 : 0;
  const allDone = levers.length > 0 && doneIds.length === levers.length;

  // 血条分段：最多 20 格，按已击败比例点亮
  const hpSegments = 20;
  const hpOn = bossTotal ? Math.round((Math.min(bossHp, bossTotal) / bossTotal) * hpSegments) : 0;

  return (
    <AppShell>
      {/* 桌面：左主栏（hero/等级/今日） + 右侧栏（Boss/宠物/徽章） */}
      <div className="grid gap-x-14 gap-y-14 px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:px-12 lg:pb-16">
        {/* ================= 左主栏 ================= */}
        <div className="min-w-0">
          {/* HERO：连续天数 */}
          <section className="motion-rise">
            <p className="eyebrow mb-3">连续打卡</p>
            <div className="flex items-end gap-3">
              <p className="tnum text-[6.5rem] font-bold leading-[0.82] tracking-[-0.05em] text-ember-600 lg:text-[8.5rem] dark:text-ember-500">
                {progress.streak}
              </p>
              <span className="mb-2.5 text-[2rem] leading-none lg:text-[2.5rem]" aria-hidden>
                🔥
              </span>
            </div>
            <p className="mt-4 max-w-[24rem] text-[0.9375rem] leading-relaxed text-ink-600 lg:text-base dark:text-ink-400">
              {progress.streak > 0
                ? `坚持了 ${progress.streak} 天，别断。`
                : '今天还没开始，先打第一个卡。'}
            </p>
          </section>

          {/* 等级 */}
          <section className="motion-rise mt-12" style={{ animationDelay: '60ms' }}>
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <p className="text-lg font-semibold tracking-tight">
                Lv.{progress.level}
                <span className="ml-2 text-base font-normal text-ink-600 dark:text-ink-400">
                  {progress.levelTitle}
                </span>
              </p>
              <p className="tnum shrink-0 text-sm text-ink-400">
                {progress.currentXP} / {progress.xpForNextLevel}
              </p>
            </div>
            <div className="meter">
              <i
                className="bg-ember-500"
                style={{
                  width: `${Math.round(progress.levelProgress * 100)}%`,
                  boxShadow: '0 0 10px rgb(249 115 22 / 0.45)',
                }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-[0.8125rem] text-ink-400">
              <span className="tnum">
                累计 {progress.totalXP} XP · 打卡 {progress.totalCheckIns} 天
              </span>
              <Link
                href="/reports"
                className="-mr-2 flex min-h-[44px] items-center rounded-full px-2 font-medium text-ember-700 dark:text-ember-400"
              >
                报告 ›
              </Link>
            </div>
          </section>

          {/* 今日打卡 */}
          <section className="motion-rise mt-12" style={{ animationDelay: '120ms' }}>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-semibold tracking-tight lg:text-xl">今日打卡</h2>
              {levers.length > 0 && (
                <p className="tnum text-sm text-ink-400">
                  {doneIds.length} / {levers.length}
                </p>
              )}
            </div>

            {levers.length === 0 ? (
              <p className="text-[0.9375rem] text-ink-600 dark:text-ink-400">
                还没有每日杠杆，先去
                <Link
                  href="/goal"
                  className="mx-1 font-medium text-ember-700 dark:text-ember-400"
                >
                  设置六组件
                </Link>
              </p>
            ) : (
              <>
                <div className="meter mb-5">
                  <i
                    className={allDone ? 'bg-emerald-500' : 'bg-ink-200 dark:bg-white/20'}
                    style={{
                      width: `${leverPct}%`,
                      boxShadow: allDone ? '0 0 10px rgb(16 185 129 / 0.45)' : undefined,
                    }}
                  />
                </div>
                <Link href="/checkin" className="key-primary">
                  {allDone ? '今天完成了 · 再看看' : checkin ? '修改打卡' : '开始打卡'}
                  <span aria-hidden>→</span>
                </Link>
              </>
            )}
          </section>

          {/* 六组件：桌面并入左栏底部 */}
          <section className="motion-rise mt-12" style={{ animationDelay: '180ms' }}>
            <div className="mb-1 flex items-baseline justify-between">
              <h2 className="text-lg font-semibold tracking-tight lg:text-xl">六组件</h2>
              <Link
                href="/goal"
                className="-mr-2 flex min-h-[44px] items-center rounded-full px-2 text-[0.8125rem] font-medium text-ember-700 dark:text-ember-400"
              >
                {goalFilled ? '编辑' : '去设置'} ›
              </Link>
            </div>
            <ul className="text-[0.9375rem]">
              {(
                [
                  ['反愿景', goal?.antiVision],
                  ['愿景', goal?.vision],
                  ['年度目标', goal?.yearGoal],
                  ['制约', goal?.constraintText],
                  ['每日杠杆', levers.length ? `${levers.length} 条` : ''],
                ] as const
              ).map(([label, value]) => (
                <li
                  key={label}
                  className="flex items-center justify-between border-b border-ink-900/8 py-3.5 last:border-b-0 dark:border-white/8"
                >
                  <span className="text-ink-600 dark:text-ink-400">{label}</span>
                  <span
                    className={
                      value
                        ? 'text-[0.8125rem] font-medium text-emerald-700 dark:text-emerald-400'
                        : 'text-[0.8125rem] text-ink-400'
                    }
                  >
                    {value ? '已就绪' : '未填写'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ================= 右侧栏 ================= */}
        <div className="min-w-0 lg:pt-1">
          {/* Boss：控制台面板 */}
          <section className="motion-rise" style={{ animationDelay: '120ms' }}>
            <div className="console-panel p-6">
              <div className="relative mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-1.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-white/40 uppercase">
                    {month} 月 Boss
                  </p>
                  <h2 className="text-xl font-semibold tracking-tight text-white">
                    {boss?.content ?? '还没设定'}
                  </h2>
                </div>
                <span className="mt-1 shrink-0 text-2xl" aria-hidden>
                  {bossDefeated ? '🏆' : '⚔️'}
                </span>
              </div>

              <div className="relative">
                <div className="hp-bar mb-2.5" data-clear={bossDefeated}>
                  {Array.from({ length: hpSegments }, (_, i) => (
                    <span key={i} data-on={i < hpOn} />
                  ))}
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="tnum text-sm font-medium text-white/85">
                    {bossDefeated ? '已击败' : `HP ${bossHp} / ${bossTotal}`}
                  </p>
                  {!boss?.content && (
                    <Link
                      href="/goal"
                      className="text-sm font-medium text-ember-300 transition-colors hover:text-ember-200"
                    >
                      去设定 ›
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 宠物入口 */}
          <section className="motion-rise mt-6" style={{ animationDelay: '180ms' }}>
            <Link
              href="/pet"
              className="group flex items-center gap-3.5 border-y border-ink-900/8 py-4 transition-opacity hover:opacity-70 dark:border-white/8"
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ember-100 text-xl dark:bg-ember-500/15"
                aria-hidden
              >
                🦊
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold">我的宠物</span>
                <span className="block text-[0.8125rem] text-ink-400">今天也想跟你聊聊</span>
              </span>
              <span
                className="text-ink-200 transition-transform group-hover:translate-x-0.5 dark:text-white/25"
                aria-hidden
              >
                ›
              </span>
            </Link>
          </section>

          {/* 徽章墙：桌面两列 */}
          <section className="motion-rise mt-10" style={{ animationDelay: '240ms' }}>
            <div className="mb-5 flex items-baseline justify-between">
              <h2 className="text-lg font-semibold tracking-tight">徽章墙</h2>
              <p className="tnum text-sm text-ink-400">
                {unlockedBadges.size} / {BADGE_DEFINITIONS.length}
              </p>
            </div>
            <ul className="grid grid-cols-4 gap-x-3 gap-y-5 lg:grid-cols-3">
              {BADGE_DEFINITIONS.map((b) => {
                const unlocked = unlockedBadges.has(b.id);
                return (
                  <li key={b.id}>
                    <div
                      className="medal"
                      data-unlocked={unlocked}
                      data-locked={!unlocked}
                      style={unlocked ? { backgroundColor: `${b.color}1f` } : undefined}
                      title={b.description}
                    >
                      <span aria-hidden>{unlocked ? b.emoji : '🔒'}</span>
                    </div>
                    <p className="mt-2 text-center text-[0.6875rem] leading-tight text-ink-400">
                      {b.name}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
