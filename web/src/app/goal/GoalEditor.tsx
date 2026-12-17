'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '../AppShell';
import PageHeader from '../PageHeader';

type Lever = { id: string; obstacle: string; plan: string };

export default function GoalEditor() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedTip, setSavedTip] = useState('');

  const [antiVision, setAntiVision] = useState('');
  const [vision, setVision] = useState('');
  const [yearGoal, setYearGoal] = useState('');
  const [constraintText, setConstraintText] = useState('');
  const [bossContent, setBossContent] = useState('');

  const [levers, setLevers] = useState<Lever[]>([]);
  const [newObstacle, setNewObstacle] = useState('');
  const [newPlan, setNewPlan] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/goal').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/levers').then((r) => (r.ok ? r.json() : [])),
    ]).then(([goalData, leverData]) => {
      if (goalData?.goal) {
        setAntiVision(goalData.goal.antiVision ?? '');
        setVision(goalData.goal.vision ?? '');
        setYearGoal(goalData.goal.yearGoal ?? '');
        setConstraintText(goalData.goal.constraintText ?? '');
      }
      setBossContent(goalData?.boss?.content ?? '');
      setLevers(leverData);
      setLoading(false);
    });
  }, []);

  async function save() {
    setSaving(true);
    setSavedTip('');
    const res = await fetch('/api/goal', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ antiVision, vision, yearGoal, constraintText, bossContent }),
    });
    setSaving(false);
    setSavedTip(res.ok ? '已保存' : '保存失败，请重试');
  }

  async function addLever() {
    if (!newObstacle.trim() && !newPlan.trim()) return;
    const res = await fetch('/api/levers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ obstacle: newObstacle, plan: newPlan }),
    });
    if (res.ok) {
      const lever = await res.json();
      setLevers([...levers, lever]);
      setNewObstacle('');
      setNewPlan('');
    }
  }

  async function removeLever(id: string) {
    const res = await fetch(`/api/levers/${id}`, { method: 'DELETE' });
    if (res.ok) setLevers(levers.filter((l) => l.id !== id));
  }

  if (loading) return <main className="mx-auto max-w-lg px-6 py-8">加载中…</main>;



  return (
    <AppShell>
      <main className="mx-auto w-full max-w-2xl px-6 pb-10 lg:px-12 lg:pb-16">
        <PageHeader title="六组件" />

        <div className="space-y-7">
        <section>
          <label className="eyebrow mb-2 block">反愿景</label>
          <p className="mb-2 text-[0.8125rem] text-ink-400">如果不改变，一年后会怎样？</p>
          <textarea rows={3} value={antiVision} onChange={(e) => setAntiVision(e.target.value)} className="field" />
        </section>
        <section>
          <label className="eyebrow mb-2 block">愿景</label>
          <p className="mb-2 text-[0.8125rem] text-ink-400">理想的一天 / 一年是什么样？</p>
          <textarea rows={3} value={vision} onChange={(e) => setVision(e.target.value)} className="field" />
        </section>
        <section>
          <label className="eyebrow mb-2 block">年度目标</label>
          <textarea rows={2} value={yearGoal} onChange={(e) => setYearGoal(e.target.value)} className="field" />
        </section>
        <section>
          <label className="eyebrow mb-2 block">制约</label>
          <p className="mb-2 text-[0.8125rem] text-ink-400">最大的阻碍是什么？</p>
          <textarea rows={2} value={constraintText} onChange={(e) => setConstraintText(e.target.value)} className="field" />
        </section>
        <section>
          <label className="eyebrow mb-2 block">本月 Boss</label>
          <p className="mb-2 text-[0.8125rem] text-ink-400">当月最重要的战役</p>
          <textarea rows={2} value={bossContent} onChange={(e) => setBossContent(e.target.value)} className="field" />
        </section>

        <button onClick={save} disabled={saving} className="key-primary">
          {saving ? '保存中…' : '保存'}
        </button>
        {savedTip && <p className="text-center text-[0.8125rem] text-ink-400">{savedTip}</p>}

        <section className="mt-10 border-t border-ink-900/8 pt-8 dark:border-white/8">
          <h2 className="text-lg font-semibold tracking-tight">每日杠杆</h2>
          <p className="mt-1.5 mb-5 text-[0.8125rem] text-ink-400">
            WOOP：先写下障碍，再定行动计划
          </p>
          <ul className="mb-5">
            {levers.map((l) => (
              <li
                key={l.id}
                className="flex items-start justify-between gap-3 border-t border-ink-900/8 py-4 first:border-t-0 dark:border-white/8"
              >
                <div className="min-w-0 text-[0.9375rem]">
                  <p className="text-ink-400">障碍：{l.obstacle}</p>
                  <p className="mt-0.5">计划：{l.plan}</p>
                </div>
                <button
                  onClick={() => removeLever(l.id)}
                  className="key-ghost -mr-2 shrink-0 text-ink-600 hover:text-red-600 dark:text-ink-400 dark:hover:text-red-400"
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
          <div className="space-y-3">
            <input
              value={newObstacle}
              onChange={(e) => setNewObstacle(e.target.value)}
              placeholder="内心障碍（如果…）"
              className="field"
            />
            <input
              value={newPlan}
              onChange={(e) => setNewPlan(e.target.value)}
              placeholder="行动计划（我就…）"
              className="field"
            />
            <button onClick={addLever} className="key-secondary">
              添加杠杆
            </button>
          </div>
        </section>
        </div>
      </main>
    </AppShell>
  );
}
