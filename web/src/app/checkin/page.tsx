import { redirect } from 'next/navigation';
import { getSessionUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { currentYearMonth, todayStr } from '@/lib/date';
import { BADGE_DEFINITIONS } from '@/lib/gamification';
import { getProgressOverview } from '@/lib/progress';
import CheckinClient from './CheckinClient';
import type { BadgeLike } from '@/lib/poster';

export const dynamic = 'force-dynamic';

export default async function CheckinPage() {
  const uid = await getSessionUserId();
  if (!uid) redirect('/login');

  const today = todayStr();
  const { year, month, daysInMonth } = currentYearMonth();
  const [progress, boss, levers, checkin, unlocked] = await Promise.all([
    getProgressOverview(uid),
    prisma.monthlyBoss.findUnique({ where: { userId_year_month: { userId: uid, year, month } } }),
    prisma.dailyLever.findMany({ where: { userId: uid } }),
    prisma.checkIn.findUnique({ where: { userId_date: { userId: uid, date: today } } }),
    prisma.badge.findMany({ where: { userId: uid }, orderBy: { unlockedAt: 'asc' } }),
  ]);

  const doneIds: string[] = checkin ? JSON.parse(checkin.leverIds) : [];
  const unlockedBadges: BadgeLike[] = unlocked
    .map((b) => BADGE_DEFINITIONS.find((d) => d.id === b.badgeId))
    .filter((d): d is (typeof BADGE_DEFINITIONS)[number] => Boolean(d))
    .map((d) => ({ id: d.id, name: d.name, emoji: d.emoji }));

  return (
    <CheckinClient
      poster={{
        date: today,
        streak: progress.streak,
        completedLevers: doneIds.length,
        totalLevers: levers.length,
        level: progress.level,
        levelTitle: progress.levelTitle,
        bossHp: boss?.hp ?? 0,
        bossTotal: boss?.totalDays ?? daysInMonth,
        unlockedBadges,
      }}
    />
  );
}
