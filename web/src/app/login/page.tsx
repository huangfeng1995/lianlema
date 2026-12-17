'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push('/');
      router.refresh();
    } else {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? '操作失败，请重试');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-12">
      {/* 品牌区：字重与留白撑起气场，不用图标 */}
      <header className="motion-rise mb-11">
        <p className="eyebrow mb-4">习惯打卡</p>
        <h1 className="text-[3.25rem] font-bold leading-[0.9] tracking-[-0.04em]">
          练了吗
        </h1>
        <p className="mt-4 max-w-[17rem] text-[0.9375rem] leading-relaxed text-ink-600 dark:text-ink-400">
          把年度目标拆成每天能打勾的杠杆。
        </p>
      </header>

      <form onSubmit={submit} className="motion-rise space-y-4" style={{ animationDelay: '80ms' }}>
        <div>
          <label className="eyebrow mb-2 block">手机号</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="numeric"
            placeholder="11 位手机号"
            className="field"
          />
        </div>
        <div>
          <label className="eyebrow mb-2 block">密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? '至少 6 位' : ''}
            className="field"
          />
        </div>
        {error && <p className="text-[0.875rem] text-red-600 dark:text-red-400">{error}</p>}
        <button type="submit" disabled={loading} className="key-primary mt-2">
          {loading ? '请稍候…' : mode === 'login' ? '登录' : '注册'}
        </button>
      </form>

      <button
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login');
          setError('');
        }}
        className="key-ghost -ml-3 mt-5 self-start"
      >
        {mode === 'login' ? '没有账号？注册一个' : '已有账号？去登录'}
      </button>
    </main>
  );
}
