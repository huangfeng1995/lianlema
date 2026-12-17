import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { todayStr, currentYearMonth, weekdayLabel } from '@/lib/date';
import {
  dailySummary,
  generateDailyReport,
  generateMonthlyReport,
  generateWeeklyReport,
  getBadgeDefinition,
  weeklySummary,
} from '@/lib/gamification';
import { getOrCreateStats } from '@/lib/progress';
import AppShell from '../AppShell';
import PageHeader from '../PageHeader';
import ReportsTabs from './ReportsTabs';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const uid = await getSessionUserId();
  if (!uid) redirect('/login');

  const today = todayStr();
  const { year, month } = currentYearMonth();

  const [checkIns, levers, badges, monthlyBosses, stats] = await Promise.all([
    prisma.checkIn.findMany({ where: { userId: uid }, orderBy: { date: 'asc' } }),
    prisma.dailyLever.findMany({
      where: { userId: uid },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.badge.findMany({ where: { userId: uid } }),
    prisma.monthlyBoss.findMany({ where: { userId: uid } }),
    getOrCreateStats(uid),
  ]);

  const checkInData = checkIns.map((c) => ({
    date: c.date,
    leverIds: JSON.parse(c.leverIds) as string[],
  }));
  const leverData = levers.map((l) => ({ id: l.id, plan: l.plan }));
  const badgeData = badges.map((b) => ({
    badgeId: b.badgeId,
    unlockedAt: b.unlockedAt.toISOString(),
  }));
  const bossData = monthlyBosses.map((b) => ({
    year: b.year, month: b.month, totalDays: b.totalDays, hp: b.hp,
  }));
  const badgeNameOf = (id: string) => getBadgeDefinition(id)?.name ?? id;

  const daily = generateDailyReport({
    date: today, levers: leverData, checkIns: checkInData, today,
  });
  const weekly = generateWeeklyReport({ weekEnd: today, levers: leverData, checkIns: checkInData });
  const monthly = generateMonthlyReport({
    year, month, levers: leverData, checkIns: checkInData, badges: badgeData,
    monthlyBoss: bossData.find((b) => b.year === year && b.month === month) ?? null,
    stats, today, badgeNameOf,
  });

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-3xl px-6 pb-10 lg:px-12 lg:pb-16">
        <PageHeader title="报告" />

        {/* 日/周/月切换 + 大数字排版 */}
        <ReportsTabs
          today={today}
          weekday={weekdayLabel(today)}
          daily={daily}
          dailyText={dailySummary(daily)}
          weekly={weekly}
          weeklyText={weeklySummary(weekly)}
          monthly={monthly}
        />

        {/* 年报入口 */}
        <section className="mt-12 border-t border-ink-900/8 pt-6 dark:border-white/8">
          <h2 className="eyebrow mb-2">年度报告</h2>
          <p className="text-[0.9375rem] text-ink-600 dark:text-ink-400">
            年度回顾即将上线，先把每一步走稳。
          </p>
        </section>
      </main>
    </AppShell>
  );
}
