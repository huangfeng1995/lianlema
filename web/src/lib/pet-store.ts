// 宠物状态的读写编排（对应 Flutter 的 StorageService 宠物相关部分 + PetService 单例状态）。
// Flutter 版是进程级单例 + SharedPreferences，多用户并发下会串数据；
// 这里全部改为按 userId 落库。

import { prisma } from '@/lib/db';
import { currentYearMonth, todayStr } from '@/lib/date';
import { getOrCreateStats } from '@/lib/progress';
import {
  addIntimacy,
  calculateMood,
  getPetType,
  intimacyLevel,
  INTIMACY_PER_CHAT,
  INTIMACY_PER_CHECKIN,
  MOOD_AFTER_CHAT,
  type AutonomySignals,
  type PetContext,
  type PetMemoryRecord,
  type PetMood,
  type PetPreferences,
} from '@/lib/pet';

export type PetRow = {
  id: string;
  userId: string;
  name: string;
  type: string;
  mood: string;
  moodUpdatedAt: Date;
  consecutiveIdleDays: number;
  intimacy: number;
  tone: string;
  responseLength: string;
  useEmoji: boolean;
  autonomyScore: number;
  consecutivePushbackDays: number;
  lastPushbackDate: string | null;
  lastActiveAt: Date | null;
};

export async function getOrCreatePet(userId: string): Promise<PetRow> {
  return prisma.pet.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export function toPreferences(pet: PetRow): PetPreferences {
  return {
    tone: pet.tone as PetPreferences['tone'],
    responseLength: pet.responseLength as PetPreferences['responseLength'],
    useEmoji: pet.useEmoji,
  };
}

export function toAutonomySignals(pet: PetRow): AutonomySignals {
  return {
    autonomyScore: pet.autonomyScore,
    consecutivePushbackDays: pet.consecutivePushbackDays,
    lastPushbackDate: pet.lastPushbackDate ?? '',
  };
}

/** 读取全部长期记忆，按时间倒序 */
export async function getMemories(userId: string): Promise<PetMemoryRecord[]> {
  const rows = await prisma.petMemory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
  return rows.map((r) => ({
    type: r.type,
    wing: r.wing as PetMemoryRecord['wing'],
    importance: r.importance as PetMemoryRecord['importance'],
    tags: JSON.parse(r.tags) as PetMemoryRecord['tags'],
    content: r.content,
    petResponse: r.petResponse,
    correctionNote: r.correctionNote,
    summary: r.summary,
    createdAt: r.createdAt,
  }));
}

export async function addMemory(
  userId: string,
  memory: Omit<PetMemoryRecord, 'createdAt'>,
): Promise<void> {
  await prisma.petMemory.create({
    data: {
      userId,
      type: memory.type,
      wing: memory.wing,
      importance: memory.importance,
      tags: JSON.stringify(memory.tags),
      content: memory.content,
      petResponse: memory.petResponse,
      correctionNote: memory.correctionNote,
      summary: memory.summary,
    },
  });
  // 清理：只保留最近 100 条非永久记忆（Flutter 版因排序方向错误从未生效）
  const rows = await prisma.petMemory.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, wing: true, importance: true },
  });
  if (rows.length <= 100) return;
  const removable = rows
    .slice(100)
    .filter((r) => r.wing !== 'identity' && r.wing !== 'milestone' && r.wing !== 'lesson' && r.importance !== 'high')
    .map((r) => r.id);
  if (removable.length > 0) {
    await prisma.petMemory.deleteMany({ where: { userId, id: { in: removable } } });
  }
}

/** 读取最近 N 条对话（升序返回，便于直接喂给 prompt） */
export async function getRecentMessages(
  userId: string,
  limit = 10,
): Promise<{ role: 'user' | 'assistant'; content: string }[]> {
  const rows = await prisma.petMessage.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return rows
    .reverse()
    .map((r) => ({ role: r.role, content: r.content }))
    .filter((r): r is { role: 'user' | 'assistant'; content: string } =>
      r.role === 'user' || r.role === 'assistant',
    );
}

export async function addMessage(
  userId: string,
  role: 'user' | 'assistant',
  content: string,
): Promise<void> {
  await prisma.petMessage.create({ data: { userId, role, content } });
}

/**
 * 构建宠物上下文。移植自 buildContext()：六组件 + 今日打卡 + streak + Boss HP + 宠物状态。
 */
export async function buildPetContext(userId: string): Promise<PetContext> {
  const today = todayStr();
  const { year, month } = currentYearMonth();
  const [goal, boss, levers, checkin, stats, pet] = await Promise.all([
    prisma.goal.findUnique({ where: { userId_year: { userId, year } } }),
    prisma.monthlyBoss.findUnique({ where: { userId_year_month: { userId, year, month } } }),
    prisma.dailyLever.findMany({
      where: { userId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.checkIn.findUnique({ where: { userId_date: { userId, date: today } } }),
    getOrCreateStats(userId),
    getOrCreatePet(userId),
  ]);

  const type = getPetType(pet.type);

  return {
    antiVision: goal?.antiVision ?? '',
    vision: goal?.vision ?? '',
    yearGoal: goal?.yearGoal ?? '',
    monthlyBoss: boss?.content ?? '',
    dailyLevers: levers.map((l) => l.plan),
    constraints: goal?.constraintText ?? '',
    streak: stats.streak,
    totalCheckIns: stats.totalCheckIns,
    checkedInToday: checkin !== null,
    currentBossHp: boss?.hp ?? 0,
    currentBossTotal: boss?.totalDays ?? 0,
    lastActiveDate: today,
    petName: pet.name,
    petEmoji: type.emoji,
    petPersonality: type.personalityDesc,
    intimacyLevel: intimacyLevel(pet.intimacy),
  };
}

/** 同步心情（按上下文推导），返回最新宠物行 */
export async function syncMood(userId: string): Promise<{ pet: PetRow; mood: PetMood }> {
  const pet = await getOrCreatePet(userId);
  const ctx = await buildPetContext(userId);
  const { mood, consecutiveIdleDays } = calculateMood(ctx, todayStr());
  const updated = await prisma.pet.update({
    where: { userId },
    data: { mood, consecutiveIdleDays, moodUpdatedAt: new Date() },
  });
  return { pet: updated, mood };
}

/** 打卡联动：心情 happy、活跃时间更新、亲密度 +3 */
export async function applyCheckInBonus(userId: string): Promise<void> {
  const pet = await getOrCreatePet(userId);
  await prisma.pet.update({
    where: { userId },
    data: {
      mood: 'happy',
      moodUpdatedAt: new Date(),
      lastActiveAt: new Date(),
      intimacy: addIntimacy(pet.intimacy, INTIMACY_PER_CHECKIN),
    },
  });
}

/** 对话成功：心情 calm、亲密度 +1 */
export async function applyChatBonus(userId: string): Promise<void> {
  const pet = await getOrCreatePet(userId);
  await prisma.pet.update({
    where: { userId },
    data: {
      mood: MOOD_AFTER_CHAT,
      moodUpdatedAt: new Date(),
      intimacy: addIntimacy(pet.intimacy, INTIMACY_PER_CHAT),
    },
  });
}

/** 持久化自主感信号 */
export async function saveAutonomySignals(
  userId: string,
  signals: AutonomySignals,
): Promise<void> {
  await prisma.pet.update({
    where: { userId },
    data: {
      autonomyScore: signals.autonomyScore,
      consecutivePushbackDays: signals.consecutivePushbackDays,
      lastPushbackDate: signals.lastPushbackDate || null,
    },
  });
}

/** 持久化偏好 */
export async function savePreferences(
  userId: string,
  prefs: PetPreferences,
): Promise<void> {
  await prisma.pet.update({
    where: { userId },
    data: {
      tone: prefs.tone,
      responseLength: prefs.responseLength,
      useEmoji: prefs.useEmoji,
    },
  });
}
