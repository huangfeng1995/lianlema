import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: '练了吗',
  description: '习惯打卡与游戏化目标管理',
  // manifest 由 app/manifest.ts 约定式生成，Next 会自动注入 <link rel="manifest">，这里不再手写避免重复
  appleWebApp: {
    capable: true,
    title: '练了吗',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f1ea' },
    { media: '(prefers-color-scheme: dark)', color: '#16130f' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // suppressHydrationWarning：防闪烁脚本会在 hydration 前改 html 的 class/style
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink-900 antialiased dark:bg-canvas-deep dark:text-[#f4f1ea]">
        {children}
      </body>
    </html>
  );
}
