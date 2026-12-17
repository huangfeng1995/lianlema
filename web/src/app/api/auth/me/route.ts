import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { id: true, phone: true },
  });
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });
  return NextResponse.json(user);
}
