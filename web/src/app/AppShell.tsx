'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from './LogoutButton';
import ThemeToggle from './ThemeToggle';

const NAV = [
  { href: '/', label: '首页', icon: '🏠' },
  { href: '/checkin', label: '打卡', icon: '✅' },
  { href: '/reports', label: '报告', icon: '📈' },
  { href: '/pet', label: '宠物', icon: '🦊' },
  { href: '/goal', label: '六组件', icon: '🎯' },
] as const;

/** 侧边栏 / 底栏共用的当前页判定 */
function useActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember-600 text-lg shadow-[0_2px_0_0_#b8470b] dark:bg-ember-500 dark:shadow-[0_2px_0_0_#9a3412]"
        aria-hidden
      >
        🔥
      </span>
      <span className="text-[1.0625rem] font-semibold tracking-tight">练了吗</span>
    </Link>
  );
}

/**
 * 应用外壳：
 * - 桌面（lg 以上）左侧常驻导航栏，主内容在右侧
 * - 移动端顶部品牌栏 + 底部 tab bar
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const isActive = useActive();

  return (
    <div className="lg:flex">
      {/* ===== 桌面侧边栏 ===== */}
      <aside className="sticky top-0 hidden h-screen w-[17rem] shrink-0 flex-col border-r border-ink-900/8 px-5 py-6 lg:flex dark:border-white/8">
        <div className="mb-8">
          <Brand />
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => {
            const on = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors ${
                  on
                    ? 'bg-ink-900/[0.06] font-medium text-ink-900 dark:bg-white/[0.09] dark:text-[#f4f1ea]'
                    : 'text-ink-600 hover:bg-ink-900/[0.04] dark:text-ink-400 dark:hover:bg-white/[0.05]'
                }`}
              >
                <span className="text-[1.0625rem] leading-none" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
                {on && (
                  <span
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-ember-500"
                    aria-hidden
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 border-t border-ink-900/8 pt-4 dark:border-white/8">
          <ThemeToggle />
          <LogoutButton />
        </div>
      </aside>

      {/* ===== 主内容区 ===== */}
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        {/* 移动端顶栏 */}
        <div className="mb-7 flex items-center justify-between px-6 pt-6 lg:hidden">
          <Link
            href="/"
            className="-ml-1 flex min-h-[44px] items-center gap-2 pr-2"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-ember-600 text-[0.9375rem] dark:bg-ember-500"
              aria-hidden
            >
              🔥
            </span>
            <span className="text-[0.9375rem] font-semibold tracking-tight">练了吗</span>
          </Link>
          <div className="-mr-2 flex items-center">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        {children}
      </div>

      {/* ===== 移动端底部 tab bar ===== */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-900/8 bg-canvas/85 backdrop-blur-xl lg:hidden dark:border-white/8 dark:bg-canvas-deep/85"
        aria-label="主导航"
      >
        <ul className="mx-auto flex max-w-lg">
          {NAV.map((item) => {
            const on = isActive(item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-[58px] flex-col items-center justify-center gap-1 transition-colors ${
                    on ? 'text-ember-600 dark:text-ember-500' : 'text-ink-400'
                  }`}
                >
                  <span className="text-[1.125rem] leading-none" aria-hidden>
                    {item.icon}
                  </span>
                  <span className="text-[0.6875rem] font-medium">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
