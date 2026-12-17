import { redirect } from 'next/navigation';
import { getSessionUserId } from '@/lib/auth';
import { isLlmConfigured } from '@/lib/llm';
import Link from 'next/link';
import {
  generateGreeting,
  generateGreetingSubtitle,
  generateSuggestion,
  getPetType,
  intimacyLevel,
  intimacyLevelName,
  moodEmoji,
  moodText,
} from '@/lib/pet';
import {
  buildPetContext,
  getRecentMessages,
  syncMood,
} from '@/lib/pet-store';
import Chat from './Chat';
import AppShell from '../AppShell';
import PageHeader from '../PageHeader';

export const dynamic = 'force-dynamic';

export default async function PetPage() {
  const uid = await getSessionUserId();
  if (!uid) redirect('/login');

  const [{ pet, mood }, ctx, history] = await Promise.all([
    syncMood(uid),
    buildPetContext(uid),
    getRecentMessages(uid, 30),
  ]);
  const type = getPetType(pet.type);
  const intimacyPct = Math.round((pet.intimacy % 20) * 5);

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-2xl flex-col px-6 pb-10 lg:px-12 lg:pb-16">
        <PageHeader title={`${type.emoji} ${pet.name}`} />

        {/* 宠物小窝：发光球体 + 亲密度 */}
        <section className="motion-rise mb-8 flex flex-col items-center text-center">
          <div className="nest">
            <span className="text-[3.5rem] leading-none" aria-hidden>
              {type.emoji}
            </span>
          </div>
          <p className="mt-6 text-lg font-semibold tracking-tight">
            <span aria-hidden className="mr-1.5">
              {moodEmoji(mood)}
            </span>
            {moodText(mood)}
          </p>
          <p className="mt-2 max-w-[19rem] text-[0.9375rem] leading-relaxed text-ink-600 dark:text-ink-400">
            {generateGreeting(mood, pet.tone)}
          </p>
          <p className="mt-1.5 text-[0.8125rem] text-ink-400">
            {generateGreetingSubtitle(ctx)}
          </p>

          {/* 亲密度 */}
          <div className="mt-7 w-full max-w-[19rem]">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-[0.8125rem] font-medium">
                亲密度 Lv.{intimacyLevel(pet.intimacy)} · {intimacyLevelName(pet.intimacy)}
              </span>
              <span className="tnum text-[0.8125rem] text-ink-400">{pet.intimacy}/100</span>
            </div>
            <div className="meter">
              <i
                className="bg-ember-500"
                style={{
                  width: `${Math.min(100, intimacyPct)}%`,
                  boxShadow: '0 0 10px rgb(249 115 22 / 0.45)',
                }}
              />
            </div>
          </div>

          {!ctx.checkedInToday && (
            <p className="mt-7 max-w-[19rem] rounded-2xl bg-ember-50 px-4 py-3 text-left text-[0.875rem] leading-relaxed text-ember-900 dark:bg-ember-500/10 dark:text-ember-200">
              💡 {generateSuggestion(ctx, pet.tone)}
            </p>
          )}
          {!isLlmConfigured() && (
            <p className="mt-4 text-[0.75rem] text-ink-400">（未配置 LLM，宠物现在只能离线回复）</p>
          )}
        </section>

        <Chat
          petName={pet.name}
          petEmoji={type.emoji}
          initialMessages={history}
        />
      </main>
    </AppShell>
  );
}
