'use client';

import { useState } from 'react';
import type { DailyReport, WeeklyReport, MonthlyReport } from '@/lib/gamification';

type Props = {
  today: string;
  weekday: string;
  daily: DailyReport;
  dailyText: string;
  weekly: WeeklyReport;
  weeklyText: string;
  monthly: MonthlyReport;
};

type TabKey = 'day' | 'week' | 'month';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'day', label: '日' },
  { key: 'week', label: '周' },
  { key: 'month', label: '月' },
];

/** 主指标组：大数字成对并排，桌面端不拉得过散 */
function Figures({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-9 grid max-w-lg grid-cols-2 gap-x-8 gap-y-6">{children}</div>
  );
}

/** 主指标：编辑式大数字 */
function Figure({
  value,
  unit,
  label,
  accent = false,
}: {
  value: string | number;
  unit?: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="eyebrow mb-2">{label}</p>
      <p
        className={`figure tnum ${accent ? 'text-ember-600 dark:text-ember-500' : ''}`}
      >
        {value}
        {unit && <span className="ml-1 text-[0.9375rem] font-medium text-ink-400">{unit}</span>}
      </p>
    </div>
  );
}

/** 次级指标：发丝线分隔的小行 */
function Row({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between border-t border-ink-900/8 py-3 first:border-t-0 dark:border-white/8">
      <span className="text-[0.8125rem] text-ink-600 dark:text-ink-400">{label}</span>
      <span className={`tnum text-[0.875rem] font-medium ${tone}`}>{value}</span>
    </div>
  );
}

/** 日/周/月报告：模式开关 + 大数字排版 */
export default function ReportsTabs(props: Props) {
  const [tab, setTab] = useState<TabKey>('day');
  const { daily, dailyText, weekly, weeklyText, monthly } = props;
  const summary = 'text-[0.9375rem] leading-relaxed text-ink-600 dark:text-ink-400';

  return (
    <div>
      {/* 模式开关 */}
      <div className="switch mb-9 max-w-md" role="tablist" aria-label="报告周期">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            data-on={tab === t.key}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'day' && (
        <section className="motion-rise">
          <p className="eyebrow mb-2">
            {props.today} · {props.weekday}
          </p>
          <p className={`mb-8 ${summary}`}>{dailyText}</p>
          <Figures>
            <Figure
              value={`${daily.completedLevers}/${daily.totalLevers}`}
              label="完成杠杆"
              accent={daily.totalLevers > 0 && daily.completedLevers === daily.totalLevers}
            />
            <Figure value={daily.streak} unit="天" label="连续打卡" accent />
          </Figures>
          {daily.completedContents.length > 0 && (
            <ul className="text-[0.9375rem]">
              {daily.completedContents.map((c) => (
                <li
                  key={c}
                  className="flex items-start gap-3 border-t border-ink-900/8 py-3 first:border-t-0 dark:border-white/8"
                >
                  <span className="mt-0.5 text-emerald-600 dark:text-emerald-400" aria-hidden>
                    ✓
                  </span>
                  <span className="text-ink-600 dark:text-ink-400">{c}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'week' && (
        <section className="motion-rise">
          <p className="eyebrow mb-2">
            {weekly.weekStart} ~ {weekly.weekEnd}
          </p>
          <p className={`mb-8 ${summary}`}>{weeklyText}</p>
          <Figures>
            <Figure value={`${weekly.checkInDays}/${weekly.totalDays}`} unit="天" label="本周出勤" accent />
            <Figure value={weekly.xpEarned} unit="XP" label="本周 XP" accent />
          </Figures>
          <div className="text-[0.9375rem]">
            <Row label="上周出勤" value={`${weekly.previousWeekDays}/7 天`} />
            <Row label="历史最长连续" value={`${weekly.longestStreak} 天`} />
          </div>
          {weekly.highlights.length > 0 && (
            <ul className="mt-6 text-[0.9375rem] text-ink-600 dark:text-ink-400">
              {weekly.highlights.map((h) => (
                <li key={h} className="border-t border-ink-900/8 py-3 first:border-t-0 dark:border-white/8">
                  {h}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'month' && (
        <section className="motion-rise">
          <p className="eyebrow mb-8">
            {monthly.year} 年 {monthly.month} 月
          </p>
          <Figures>
            <Figure value={`${monthly.checkInDays}/${monthly.totalDays}`} unit="天" label="本月打卡" accent />
            <Figure value={monthly.xpEarned} unit="XP" label="本月 XP" accent />
          </Figures>
          <div className="text-[0.9375rem]">
            <Row
              label="月度 Boss"
              value={monthly.bossDefeated ? '已击败 🎉' : `进行中 ${monthly.bossTotalHp} HP`}
              tone={
                monthly.bossDefeated
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-ember-700 dark:text-ember-400'
              }
            />
            {monthly.newIdentity && <Row label="当前身份" value={monthly.newIdentity} />}
          </div>
          {monthly.badgesEarned.length > 0 && (
            <div className="console-panel mt-8 p-6">
              <p className="eyebrow mb-2 text-white/40">本月获得徽章</p>
              <p className="text-[0.9375rem] leading-relaxed text-amber-200">
                {monthly.badgesEarned.join('、')}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
