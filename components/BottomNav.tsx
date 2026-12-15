'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Layers, BookOpen, FileText, Sparkles } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/study', label: 'Belajar', icon: Layers },
  { href: '/read', label: 'Bacaan', icon: FileText },
  { href: '/vocab', label: 'HSK', icon: BookOpen },
  { href: '/practice', label: 'Latihan', icon: Sparkles },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 left-0 right-0 z-50 mx-auto max-w-md px-4">
      <nav className="flex items-center justify-around rounded-3xl border border-white/80 bg-white/90 px-2 py-2 shadow-lg shadow-slate-900/10 backdrop-blur-md">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 rounded-2xl px-3 py-1.5 transition-all duration-200 ${
                isActive
                  ? 'bg-red-600 text-white shadow-sm shadow-red-600/30 scale-105'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-bold tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}