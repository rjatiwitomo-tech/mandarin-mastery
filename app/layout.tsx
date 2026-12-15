import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Noto_Sans_SC } from 'next/font/google';
import './globals.css';
import BottomNav from '@/components/BottomNav';
import PinGate from '@/components/PinGate';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const notoSC = Noto_Sans_SC({
  weight: ['400', '500', '700'],
  preload: false,
  variable: '--font-hanzi',
});

export const metadata: Metadata = {
  title: 'Mandarin Mastery',
  description: 'Aplikasi belajar bahasa Mandarin HSK 1-9',
  appleWebApp: {
    capable: true,
    title: 'Mandarin Mastery',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={notoSC.variable}>
      <body className={`${jakarta.className} bg-[#EFECE6] text-slate-900 antialiased`}>
        <PinGate>
          <div className="relative mx-auto min-h-screen max-w-md overflow-x-clip bg-[#F8F6F2] shadow-xl">
            {/* Dekorasi cahaya lembut di bagian atas layar */}
            <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-rose-200/40 blur-3xl" />
            <main className="relative z-10 px-4 pt-6 pb-28">{children}</main>
            <BottomNav />
          </div>
        </PinGate>
      </body>
    </html>
  );
}