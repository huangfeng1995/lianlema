import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { todayStr } from '@/lib/date';
import { isLlmConfigured } from '@/lib/llm';
import {
  generateGreeting,
  generateGreetingSubtitle,
  generateProactiveInsights,
  generateSuggestion,
  getPetType,
  intimacyLevel,
  intimacyLevelName,
  moodEmoji,
  moodText,
  type PetMood,
} from '@/lib/pet';
import {
  buildPetContext,
  getRecentMessages,
  syncMood,
  toAutonomySignals,
} from '@/lib/pet-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const today = todayStr();
  const [{ pet, mood }, ctx, history] = await Promise.all([
    syncMood(uid),
    buildPetContext(uid),
    getRecentMessages(uid, 30),
  ]);

  const type = getPetType(pet.type);
  const insights = generateProactiveInsights(ctx, today);

  return NextResponse.json({
    llmConfigured: isLlmConfigured(),
    pet: {
      name: pet.name,
      type: pet.type,
      emoji: type.emoji,
      personality: type.personalityDesc,
      specialAbility: type.specialAbility,
      mood: mood as PetMood,
      moodText: moodText(mood),
      moodEmoji: moodEmoji(mood),
      intimacy: pet.intimacy,
      intimacyLevel: intimacyLevel(pet.intimacy),
      intimacyName: intimacyLevelName(pet.intimacy),
      tone: pet.tone,
      responseLength: pet.responseLength,
      useEmoji: pet.useEmoji,
      autonomyScore: pet.autonomyScore,
      autonomyLow: toAutonomySignals(pet).autonomyScore < 0.5,
    },
    context: {
      streak: ctx.streak,
      totalCheckIns: ctx.totalCheckIns,
      checkedInToday: ctx.checkedInToday,
      currentBossHp: ctx.currentBossHp,
      currentBossTotal: ctx.currentBossTotal,
      dailyLevers: ctx.dailyLevers,
    },
    greeting: generateGreeting(mood, pet.tone),
    subtitle: generateGreetingSubtitle(ctx),
    suggestion: generateSuggestion(ctx, pet.tone),
    insight: insights.length > 0 ? insights[0] : null,
    messages: history,
  });
}
