import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { id } = await ctx.params;

  const existing = await prisma.dailyLever.findFirst({ where: { id, userId: uid } });
  if (!existing) return NextResponse.json({ error: '不存在' }, { status: 404 });

  const body = (await req.json().catch(() => null)) ?? {};
  const data: { obstacle?: string; plan?: string; order?: number } = {};
  if (typeof body.obstacle === 'string') data.obstacle = body.obstacle;
  if (typeof body.plan === 'string') data.plan = body.plan;
  if (typeof body.order === 'number') data.order = body.order;

  const lever = await prisma.dailyLever.update({ where: { id }, data });
  return NextResponse.json(lever);
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { id } = await ctx.params;

  const existing = await prisma.dailyLever.findFirst({ where: { id, userId: uid } });
  if (!existing) return NextResponse.json({ error: '不存在' }, { status: 404 });
  await prisma.dailyLever.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
