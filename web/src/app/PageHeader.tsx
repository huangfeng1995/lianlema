'use client';

import { useRouter } from 'next/navigation';

/**
 * 内页标题区：
 * - 桌面端只显示标题（导航在侧边栏，不需要返回）
 * - 移动端额外显示返回按钮（底部 tab bar 之外的兜底）
 */
export default function PageHeader({
  title,
  backHref = '/',
}: {
  title: string;
  backHref?: string;
}) {
  const router = useRouter();
  return (
    <header className="mb-9 flex items-center justify-between gap-4 px-6 lg:mb-11 lg:px-12 lg:pt-10">
      <h1 className="text-[1.375rem] font-semibold tracking-tight lg:text-[2rem]">
        {title}
      </h1>
      <button onClick={() => router.push(backHref)} className="key-ghost -mr-2 lg:hidden">
        返回
      </button>
    </header>
  );
}
