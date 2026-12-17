'use client';

import { useEffect, useRef, useState } from 'react';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function Chat({
  petName,
  petEmoji,
  initialMessages,
}: {
  petName: string;
  petEmoji: string;
  initialMessages: Msg[];
}) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setSending(true);
    try {
      const res = await fetch('/api/pet/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json().catch(() => null);
      const reply =
        res.ok && data?.reply
          ? String(data.reply)
          : `（${data?.error ?? '出了点问题，稍后再试'}）`;
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: `（网络异常，${petName}没收到）` },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex flex-1 flex-col">
      <div className="mb-4 flex-1 space-y-2.5 overflow-y-auto" style={{ maxHeight: '52vh' }}>
        {messages.length === 0 && (
          <p className="py-10 text-center text-[0.875rem] text-ink-400">
            和 {petName} 聊聊今天吧
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
            <span className="bubble inline-block" data-who={m.role === 'user' ? 'me' : 'pet'}>
              {m.role === 'assistant' && <span className="mr-1">{petEmoji}</span>}
              {m.content}
            </span>
          </div>
        ))}
        {sending && (
          <div className="text-left">
            <span className="bubble inline-block text-ink-400" data-who="pet">
              {petEmoji} 正在输入…
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="flex items-end gap-2">
        <input
          className="field min-h-[48px] flex-1"
          placeholder={`对 ${petName} 说点什么…`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) send();
          }}
          maxLength={1000}
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          className="flex min-h-[48px] shrink-0 items-center rounded-xl bg-ember-600 px-5 text-[0.9375rem] font-semibold text-white transition-all active:translate-y-0.5 disabled:opacity-35 dark:bg-ember-500 dark:text-[#1a1206]"
        >
          发送
        </button>
      </div>
    </section>
  );
}
