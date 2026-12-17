import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { todayStr, currentYearMonth } from '@/lib/date';
import { applyCheckInRewards } from '@/lib/progress';
import { applyCheckInBonus } from '@/lib/pet-store';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const date = todayStr();
  const checkin = await prisma.checkIn.findUnique({
    where: { userId_date: { userId: uid, date } },
  });
  return NextResponse.json({
    date,
    leverIds: checkin ? (JSON.parse(checkin.leverIds) as string[]) : null,
  });
}

export async function POST(req: Request) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const body = (await req.json().catch(() => null)) ?? {};
  const leverIds: string[] = Array.isArray(body.leverIds)
    ? body.leverIds.filter((x: unknown) => typeof x === 'string')
    : [];

  // 只允许勾选自己的杠杆
  const owned = await prisma.dailyLever.findMany({
    where: { userId: uid },
    select: { id: true },
  });
  const ownedIds = new Set(owned.map((l) => l.id));
  const clean = leverIds.filter((id) => ownedIds.has(id));

  const date = todayStr();
  const existing = await prisma.checkIn.findUnique({
    where: { userId_date: { userId: uid, date } },
    select: { id: true },
  });
  const firstCheckInToday = !existing;

  await prisma.checkIn.upsert({
    where: { userId_date: { userId: uid, date } },
    create: { userId: uid, date, leverIds: JSON.stringify(clean) },
    update: { leverIds: JSON.stringify(clean) },
  });

  // Boss HP = 当月打卡天数（有打卡记录即算一天）
  const { year, month } = currentYearMonth();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const bossBefore = await prisma.monthlyBoss.findUnique({
    where: { userId_year_month: { userId: uid, year, month } },
  });
  const days = await prisma.checkIn.count({
    where: { userId: uid, date: { startsWith: prefix } },
  });
  await prisma.monthlyBoss.updateMany({
    where: { userId: uid, year, month },
    data: { hp: days },
  });

  // 本次打卡是否刚好把 Boss 打到血量归零（此前未击败 → 现在击败）
  const bossJustDefeated =
    !!bossBefore &&
    bossBefore.hp < bossBefore.totalDays &&
    days >= bossBefore.totalDays;

  // 重算 streak、发 XP、判升级、查徽章
  const reward = await applyCheckInRewards(uid, {
    completedLevers: clean.length,
    totalLevers: owned.length,
    firstCheckInToday,
    bossJustDefeated,
  });

  // 打卡联动：宠物心情 happy、亲密度 +3（只在首次写入当天打卡时触发）
  if (firstCheckInToday) await applyCheckInBonus(uid);

  return NextResponse.json({
    date,
    leverIds: clean,
    bossHp: days,
    xpEarned: reward.xpEarned,
    leveledUp: reward.leveledUp,
    level: reward.level,
    levelTitle: reward.levelTitle,
    totalXP: reward.totalXP,
    currentXP: reward.currentXP,
    streak: reward.streak,
    newBadges: reward.newBadges,
    bossJustDefeated: reward.bossJustDefeated,
  });
}
