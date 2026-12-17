import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const levers = await prisma.dailyLever.findMany({
    where: { userId: uid },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  });
  return NextResponse.json(levers);
}

export async function POST(req: Request) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const body = (await req.json().catch(() => null)) ?? {};
  const obstacle = typeof body.obstacle === 'string' ? body.obstacle : '';
  const plan = typeof body.plan === 'string' ? body.plan : '';

  const max = await prisma.dailyLever.aggregate({
    where: { userId: uid },
    _max: { order: true },
  });
  const lever = await prisma.dailyLever.create({
    data: { userId: uid, obstacle, plan, order: (max._max.order ?? -1) + 1 },
  });
  return NextResponse.json(lever);
}
