import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { todayStr } from '@/lib/date';
import { chatCompletion } from '@/lib/llm';
import {
  adaptPreferences,
  buildChatMessages,
  buildMemory,
  buildMemoryContext,
  buildSystemPrompt,
  extractWhatWasLearned,
  failureReply,
  generateLearningConfirmation,
  isAutonomyLow,
  isCorrectionMessage,
  notConfiguredReply,
  recordPushback,
  sanitizeText,
} from '@/lib/pet';
import {
  addMemory,
  addMessage,
  applyChatBonus,
  buildPetContext,
  getMemories,
  getOrCreatePet,
  getRecentMessages,
  saveAutonomySignals,
  savePreferences,
  toAutonomySignals,
  toPreferences,
} from '@/lib/pet-store';

export const dynamic = 'force-dynamic';

const MAX_MESSAGE_LEN = 1000;

export async function POST(req: Request) {
  const uid = await getSessionUserId();
  if (!uid) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const body = (await req.json().catch(() => null)) ?? {};
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) return NextResponse.json({ error: '消息不能为空' }, { status: 400 });
  if (message.length > MAX_MESSAGE_LEN) {
    return NextResponse.json({ error: `消息最长 ${MAX_MESSAGE_LEN} 字` }, { status: 400 });
  }

  const today = todayStr();
  const pet = await getOrCreatePet(uid);
  const prefs = toPreferences(pet);

  // 1. 自主感信号：每条用户消息都记录一次（命中 pushback 扣分，否则缓慢恢复）
  const signals = recordPushback(toAutonomySignals(pet), message, today);
  await saveAutonomySignals(uid, signals);

  // 2. 纠正分支：不走 LLM，直接道歉 + 调整偏好 + 落一条长期记忆
  if (isCorrectionMessage(message)) {
    const learnedWhat = extractWhatWasLearned(message);
    const nextPrefs = adaptPreferences(prefs, message);
    if (nextPrefs !== prefs) await savePreferences(uid, nextPrefs);
    const reply = generateLearningConfirmation(message, learnedWhat);
    await addMessage(uid, 'user', message);
    await addMessage(uid, 'assistant', reply);
    await addMemory(uid, buildMemory({
      userMessage: message,
      petResponse: reply,
      learnedWhat,
      now: new Date(),
    }));
    return NextResponse.json({ reply, llmUsed: false, kind: 'correction' });
  }

  // 3. 正常对话：拼 system prompt（含上下文 + 长期记忆），调云端 LLM
  const [ctx, memories, history] = await Promise.all([
    buildPetContext(uid),
    getMemories(uid),
    getRecentMessages(uid, 10),
  ]);
  const systemPrompt = buildSystemPrompt({
    ctx,
    tone: prefs.tone,
    responseLength: prefs.responseLength,
    useEmoji: prefs.useEmoji,
    memoryContext: buildMemoryContext(memories, new Date()),
    autonomyLow: isAutonomyLow(signals),
  });
  const messages = buildChatMessages({ systemPrompt, history, userMessage: message });

  const result = await chatCompletion(messages, { maxTokens: 500 });

  let reply: string;
  let llmUsed = false;
  if (result.ok) {
    reply = sanitizeText(result.content);
    if (!reply) {
      reply = failureReply(pet.name, 'empty_response', today);
    } else {
      llmUsed = true;
    }
  } else if (result.reason === 'not_configured') {
    reply = notConfiguredReply(pet.name);
  } else {
    reply = failureReply(pet.name, result.reason, today);
  }

  await addMessage(uid, 'user', message);
  await addMessage(uid, 'assistant', reply);
  // 仅 LLM 成功时给对话奖励（心情 calm、亲密度 +1），与 Flutter 口径一致
  if (llmUsed) await applyChatBonus(uid);

  return NextResponse.json({ reply, llmUsed, kind: 'chat' });
}
