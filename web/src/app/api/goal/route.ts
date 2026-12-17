import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { currentYearMonth } from '@/lib/date';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { year, month } = currentYearMonth();
  const [goal, boss] = await Promise.all([
    prisma.goal.findUnique({ where: { userId_year: { userId: uid, year } } }),
    prisma.monthlyBoss.findUnique({
      where: { userId_year_month: { userId: uid, year, month } },
    }),
  ]);
  return NextResponse.json({ goal, boss });
}

export async function PUT(req: Request) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const body = (await req.json().catch(() => null)) ?? {};
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const { year, month, daysInMonth } = currentYearMonth();

  const goalData = {
    antiVision: str(body.antiVision),
    vision: str(body.vision),
    yearGoal: str(body.yearGoal),
    constraintText: str(body.constraintText),
  };
  const goal = await prisma.goal.upsert({
    where: { userId_year: { userId: uid, year } },
    create: { userId: uid, year, ...goalData },
    update: goalData,
  });

  const boss = await prisma.monthlyBoss.upsert({
    where: { userId_year_month: { userId: uid, year, month } },
    create: { userId: uid, year, month, content: str(body.bossContent), totalDays: daysInMonth },
    update: { content: str(body.bossContent), totalDays: daysInMonth },
  });

  return NextResponse.json({ goal, boss });
}
