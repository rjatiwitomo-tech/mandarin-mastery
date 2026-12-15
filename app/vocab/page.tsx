'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { speakMandarin } from '@/lib/speech';
import { pinyin } from 'pinyin-pro';
import {
  Search,
  Volume2,
  Plus,
  X,
  Upload,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface VocabItem {
  id: number;
  hsk_level: number;
  hanzi: string;
  pinyin: string;
  meaning_id: string;
}

interface NewVocabRow {
  hsk_level: number;
  hanzi: string;
  pinyin: string;
  meaning_id: string;
}

const ITEMS_PER_PAGE = 10;

export default function VocabListPage() {
  const [vocabs, setVocabs] = useState([] as VocabItem[]);
  const [progressMap, setProgressMap] = useState({} as Record<number, string>);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // State Modal Impor Massal
  const [showImport, setShowImport] = useState(false);
  const [importLevel, setImportLevel] = useState(1);
  const [bulkText, setBulkText] = useState('');
  const [importing, setImporting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [{ data: vocabData }, { data: progData }] = await Promise.all([
      supabase
        .from('vocabularies')
        .select('id, hsk_level, hanzi, pinyin, meaning_id')
        .eq('hsk_level', selectedLevel)
        .order('id', { ascending: true }),
      supabase.from('user_progress').select('vocab_id, status'),
    ]);

    setVocabs((vocabData as VocabItem[]) || []);
    const map: Record<number, string> = {};
    (progData || []).forEach((p: { vocab_id: number; status: string }) => {
      map[p.vocab_id] = p.status;
    });
    setProgressMap(map);
    setLoading(false);
  }, [selectedLevel]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset ke halaman 1 setiap kali ganti level HSK atau mengetik pencarian
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedLevel, search]);

  const handleBulkImport = async () => {
    if (!bulkText.trim() || importing) return;
    setImporting(true);

    const lines = bulkText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const rows: NewVocabRow[] = [];
    for (const line of lines) {
      const parts = line.split('|').map((p) => p.trim());
      const hanzi = parts[0];
      if (!hanzi) continue;

      const hasCustomPinyin = parts.length >= 3;
      const pinyinVal = hasCustomPinyin ? parts[1] : pinyin(hanzi);
      const meaningVal = hasCustomPinyin ? parts[2] : parts[1] || '-';

      rows.push({
        hsk_level: importLevel,
        hanzi,
        pinyin: pinyinVal,
        meaning_id: meaningVal,
      });
    }

    if (rows.length > 0) {
      await supabase.from('vocabularies').insert(rows);
      setBulkText('');
      setShowImport(false);
      setSelectedLevel(importLevel);
      setCurrentPage(1);
      await fetchData();
    }

    setImporting(false);
  };

  const filtered = vocabs.filter(
    (v) =>
      v.hanzi.includes(search) ||
      v.pinyin.toLowerCase().includes(search.toLowerCase()) ||
      v.meaning_id.toLowerCase().includes(search.toLowerCase())
  );

  // Hitung pembagian halaman (Pagination)
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedVocabs = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const goToPage = (page: number) => {
    const target = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const statusBadge = (status?: string) => {
    switch (status) {
      case 'mastered':
        return (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            Hafal
          </span>
        );
      case 'review':
        return (
          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-700">
            Review
          </span>
        );
      case 'learning':
        return (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
            Belajar
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
            Baru
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* BAGIAN ATAS FREEZE (STICKY) */}
      <div className="sticky top-0 z-30 -mx-4 -mt-6 space-y-3 border-b border-slate-200/70 bg-[#F8F6F2]/95 px-4 pt-6 pb-3.5 backdrop-blur-md">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Kamus HSK</h1>
            <p className="text-xs font-medium text-slate-500">
              {filtered.length} kosakata di HSK {selectedLevel}
              {filtered.length > 0 && ` • Hal ${safePage}/${totalPages}`}
            </p>
          </div>
          <button
            onClick={() => {
              setImportLevel(selectedLevel);
              setShowImport(true);
            }}
            className="flex items-center gap-1.5 rounded-2xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-red-600/20 active:scale-95"
          >
            <Plus className="h-4 w-4" /> Impor Kata
          </button>
        </header>

        {/* Filter Level HSK 1 - 9 */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                selectedLevel === lvl
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              HSK {lvl}
            </button>
          ))}
        </div>

        {/* Kolom Pencarian */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Hanzi, Pinyin, atau arti..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm shadow-2xs outline-none focus:border-red-500"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-2.5 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* DAFTAR KOSAKATA (YANG DI-SCROLL) */}
      {loading ? (
        <p className="py-10 text-center text-sm font-medium text-slate-500">
          Memuat kosakata...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
          <p className="text-sm font-medium text-slate-500">
            {search
              ? `Tidak ditemukan kata "${search}" di HSK ${selectedLevel}.`
              : `Belum ada data kosakata untuk HSK ${selectedLevel}.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {paginatedVocabs.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-hanzi text-2xl font-bold text-slate-900">
                      {item.hanzi}
                    </span>
                    <span className="text-sm font-bold text-red-600">
                      {item.pinyin}
                    </span>
                    {statusBadge(progressMap[item.id])}
                  </div>
                  <p className="text-sm text-slate-700">{item.meaning_id}</p>
                </div>

                <button
                  onClick={() => speakMandarin(item.hanzi, 0.9)}
                  className="rounded-full bg-slate-100 p-2.5 text-slate-700 active:bg-red-50 active:text-red-600"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          {/* KONTROL HALAMAN (PAGINATION) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
              <button
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" /> Sebelumnya
              </button>

              <span className="text-xs font-bold text-slate-600">
                Halaman {safePage} dari {totalPages}
              </span>

              <button
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                className="flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white disabled:bg-slate-100 disabled:text-slate-400 active:scale-95"
              >
                Berikutnya <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL IMPOR KOSAKATA MASSAL */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Impor Kosakata Baru
              </h2>
              <button
                onClick={() => setShowImport(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">
                Pilih Level HSK
              </label>
              <select
                value={importLevel}
                onChange={(e) => setImportLevel(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm font-semibold"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    HSK {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">
                Daftar Kosakata (1 kata per baris)
              </label>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Format: <code>Hanzi | Arti</code> (Pinyin otomatis terisi)
              </p>
              <textarea
                rows={6}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`Contoh:\n电脑 | Komputer\n手机 | Ponsel\n咖啡 | Kopi`}
                className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-red-500"
              />
            </div>

            <button
              disabled={importing || !bulkText.trim()}
              onClick={handleBulkImport}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 py-3.5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {importing ? 'Menyimpan...' : 'Simpan ke Database'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}