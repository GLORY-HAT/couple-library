import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Library",
  description: "Hat & 她的专属阅读空间",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh">
      <body className="flex h-screen bg-gray-50 text-gray-800 font-sans">
        
        {/* 全局侧边导航栏 */}
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-6">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Our Library.
            </h1>
            <p className="text-sm text-gray-500 mt-1">Hat & 她的专属阅读空间</p>
          </div>
          
          <nav className="flex-1 px-4 space-y-2 mt-4">
            <Link href="/" className="flex items-center px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
              📚 我们的书房
            </Link>
            <Link href="/sparks" className="flex items-center px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
              ✨ 思想火花
            </Link>
            <Link href="/meetings" className="flex items-center px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
              ☕ 每周读书会
            </Link>
          </nav>
        </aside>

        {/* 这里的 children 就是你每个具体页面的内容 */}
        {children}

      </body>
    </html>
  );
}