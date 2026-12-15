'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { speakMandarin } from '@/lib/speech';
import Link from 'next/link';
import {
  Flame,
  Play,
  BookOpen,
  Award,
  Sparkles,
  ChevronRight,
  Volume2,
  RefreshCw,
  PenTool,
  FileText,
} from 'lucide-react';

const DAILY_QUOTES = [
  {
    hanzi: '千里之行，始于足下',
    pinyin: 'Qiānlǐ zhī xíng, shǐ yú zúxià',
    meaning: 'Perjalanan seribu mil dimulai dari satu langkah pertama.',
  },
  {
    hanzi: '水滴石穿',
    pinyin: 'Shuǐ dī shí chuān',
    meaning: 'Tetesan air yang konsisten mampu melubangi batu karang.',
  },
  {
    hanzi: '好好学习，天天向上',
    pinyin: 'Hǎohǎo xuéxí, tiāntiān xiàngshàng',
    meaning: 'Belajarlah dengan giat, setiap hari semakin maju.',
  },
  {
    hanzi: '熟能生巧',
    pinyin: 'Shú néng shēng qiǎo',
    meaning: 'Latihan yang terus-menerus melahirkan kemahiran.',
  },
  {
    hanzi: '不积跬步，无以至千里',
    pinyin: 'Bù jī kuǐbù, wúyǐ zhì qiānlǐ',
    meaning: 'Tanpa langkah-langkah kecil, takkan sampai ke jarak seribu mil.',
  },
];

function getMandarinGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) {
    return { hanzi: '早上好！', pinyin: 'Zǎoshang hǎo', sub: 'Semangat pagi untuk kosakata baru' };
  }
  if (hour < 15) {
    return { hanzi: '中午好！', pinyin: 'Zhōngwǔ hǎo', sub: 'Luangkan 5 menit di sela aktivitas' };
  }
  if (hour < 18) {
    return { hanzi: '下午好！', pinyin: 'Xiàwǔ hǎo', sub: 'Waktunya menyegarkan ingatan Hanzi' };
  }
  return { hanzi: '晚上好！', pinyin: 'Wǎnshàng hǎo', sub: 'Tutup hari dengan satu sesi hafalan' };
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [stats, setStats] = useState({
    totalVocab: 0,
    masteredCount: 0,
    learningCount: 0,
    dueCount: 0,
    newAvailable: 0,
    streak: 0,
  });

  useEffect(() => {
    // Pilih kutipan berdasarkan tanggal hari ini
    const dayOfMonth = new Date().getDate();
    setQuoteIdx(dayOfMonth % DAILY_QUOTES.length);

    async function loadDashboard() {
      const nowIso = new Date().toISOString();

      const [{ count: totalVocab }, { data: progressData }, { data: logs }] =
        await Promise.all([
          supabase.from('vocabularies').select('*', { count: 'exact', head: true }),
          supabase.from('user_progress').select('status, next_review_date'),
          supabase
            .from('study_logs')
            .select('study_date, cards_reviewed')
            .order('study_date', { ascending: false })
            .limit(30),
        ]);

      const progressList = progressData || [];
      const masteredCount = progressList.filter((p) => p.status === 'mastered').length;
      const learningCount = progressList.filter(
        (p) => p.status === 'learning' || p.status === 'review'
      ).length;
      const dueCount = progressList.filter(
        (p) => new Date(p.next_review_date) <= new Date(nowIso)
      ).length;
      const total = totalVocab ?? 0;
      const newAvailable = Math.max(0, total - progressList.length);

      setStats({
        totalVocab: total,
        masteredCount,
        learningCount,
        dueCount,
        newAvailable,
        streak: logs?.length ?? 0,
      });
      setLoading(false);
    }

    loadDashboard();
  }, []);

  const greeting = getMandarinGreeting();
  const quote = DAILY_QUOTES[quoteIdx];
  const todayQueue = stats.dueCount + Math.min(10, stats.newAvailable);
  const masteryPercent =
    stats.totalVocab > 0
      ? Math.round(((stats.masteredCount + stats.learningCount * 0.5) / stats.totalVocab) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Header Sapaan Dinamis */}
      <header className="flex items-start justify-between">
        <div>
          <div className="flex items-baseline gap-2">
            <h1 className="font-hanzi text-2xl font-extrabold text-slate-900">
              {greeting.hanzi}
            </h1>
            <span className="text-xs font-bold text-red-600">{greeting.pinyin}</span>
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-500">{greeting.sub}</p>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-100 px-3 py-2 text-orange-700 shadow-xs">
          <Flame className="h-4 w-4 fill-orange-500 text-orange-600" />
          <span className="text-xs font-extrabold">{stats.streak} Hari</span>
        </div>
      </header>

      {/* Hero Card Sesi Belajar */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-600 p-6 text-white shadow-lg shadow-red-600/20">
        {/* Watermark Karakter Mandarin di Latar */}
        <span className="font-hanzi pointer-events-none absolute -right-3 -bottom-6 select-none text-[120px] font-bold leading-none text-white/10">
          学
        </span>

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wide backdrop-blur-xs">
              TARGET HARIAN • HSK 1–9
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="text-5xl font-extrabold tracking-tight">
              {loading ? '—' : todayQueue}
            </span>
            <div className="text-xs leading-snug text-rose-100">
              <p className="font-bold text-white">Kartu siap dipelajari</p>
              <p>
                {stats.dueCount} ulasan • {Math.min(10, stats.newAvailable)} kosakata baru
              </p>
            </div>
          </div>

          <Link
            href="/study"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-extrabold text-red-600 shadow-md transition-transform active:translate-y-0.5"
          >
            <Play className="h-4 w-4 fill-red-600" /> Mulai Sesi Hafalan
          </Link>
        </div>
      </div>

      {/* Kartu Motivasi Harian (Chengyu) */}
      <div className="rounded-3xl border border-amber-200/70 bg-gradient-to-br from-amber-50/90 to-orange-50/70 p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
            Pepatah Penyemangat Hari Ini
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => speakMandarin(quote.hanzi, 0.8)}
              className="rounded-full bg-white p-1.5 text-amber-700 shadow-xs active:scale-95"
              title="Dengarkan"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setQuoteIdx((prev) => (prev + 1) % DAILY_QUOTES.length)}
              className="rounded-full bg-white p-1.5 text-slate-500 shadow-xs active:scale-95"
              title="Ganti kutipan"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="font-hanzi mt-2 text-lg font-bold text-slate-900">{quote.hanzi}</p>
        <p className="text-xs font-semibold text-red-600">{quote.pinyin}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">“{quote.meaning}”</p>
      </div>

      {/* Kartu Pintasan AI Tutor */}
      <Link
        href="/tutor"
        className="group flex items-center justify-between rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-4 text-white shadow-md transition-transform active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-inner">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold">AI Tutor Mandarin</h2>
              <span className="rounded-full bg-violet-500/30 px-2 py-0.5 text-[9px] font-bold text-violet-200">
                AKTIF
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Latihan ngobrol &amp; cek tata bahasa otomatis
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-0.5" />
      </Link>

      {/* Progres & Statistik Kosakata */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800">Progres Penguasaan</span>
          <span className="text-xs font-bold text-emerald-600">{masteryPercent}%</span>
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(4, masteryPercent))}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-slate-50 p-3 text-center">
            <BookOpen className="mx-auto h-4 w-4 text-slate-500" />
            <p className="mt-1 text-lg font-extrabold text-slate-900">{stats.totalVocab}</p>
            <p className="text-[10px] font-medium text-slate-500">Bank Kata</p>
          </div>
          <div className="rounded-2xl bg-amber-50/70 p-3 text-center">
            <Flame className="mx-auto h-4 w-4 text-amber-500" />
            <p className="mt-1 text-lg font-extrabold text-amber-700">{stats.learningCount}</p>
            <p className="text-[10px] font-medium text-amber-700/80">Diproses</p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 p-3 text-center">
            <Award className="mx-auto h-4 w-4 text-emerald-600" />
            <p className="mt-1 text-lg font-extrabold text-emerald-700">{stats.masteredCount}</p>
            <p className="text-[10px] font-medium text-emerald-700/80">Hafal</p>
          </div>
        </div>
      </section>

      {/* Pintasan Cepat Modul */}
      <section className="grid grid-cols-2 gap-3">
        <Link
          href="/practice"
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs active:scale-95"
        >
          <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700">
            <PenTool className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900">Tulis Hanzi</p>
            <p className="text-[10px] text-slate-500">Urutan goresan</p>
          </div>
        </Link>

        <Link
          href="/read"
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs active:scale-95"
        >
          <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-slate-900">Cerita HSK</p>
            <p className="text-[10px] text-slate-500">Bacaan interaktif</p>
          </div>
        </Link>
      </section>
    </div>
  );
}