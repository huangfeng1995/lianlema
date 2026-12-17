import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { todayStr, currentYearMonth } from '@/lib/date';
import {
  generateDailyReport,
  generateMonthlyReport,
  generateWeeklyReport,
  generateYearlyReport,
  getBadgeDefinition,
} from '@/lib/gamification';
import { getOrCreateStats } from '@/lib/progress';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const today = todayStr();
  const { year, month } = currentYearMonth();

  const [checkIns, levers, badges, monthlyBosses, stats] = await Promise.all([
    prisma.checkIn.findMany({ where: { userId: uid }, orderBy: { date: 'asc' } }),
    prisma.dailyLever.findMany({ where: { userId: uid }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] }),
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

  const daily = generateDailyReport({ date: today, levers: leverData, checkIns: checkInData, today });
  const weekly = generateWeeklyReport({ weekEnd: today, levers: leverData, checkIns: checkInData });
  const monthly = generateMonthlyReport({
    year, month, levers: leverData, checkIns: checkInData, badges: badgeData,
    monthlyBoss: bossData.find((b) => b.year === year && b.month === month) ?? null,
    stats, today, badgeNameOf,
  });
  const yearly = generateYearlyReport({
    year, checkIns: checkInData, monthlyBosses: bossData, badges: badgeData, stats, badgeNameOf,
  });

  return NextResponse.json({ daily, weekly, monthly, yearly });
}
