import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('File .env.local tidak ditemukan!');
  }
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    process.env[key] = val;
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const geminiKey = process.env.GEMINI_API_KEY;

if (!supabaseUrl || !supabaseKey || !geminiKey) {
  console.error('❌ Pastikan SUPABASE_URL, SUPABASE_ANON_KEY, dan GEMINI_API_KEY terisi di .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targetLevel = Number(process.argv[2] || 1);
const standard = process.argv[3] === 'new' ? 'new' : 'old';

if (targetLevel < 1 || targetLevel > 9) {
  console.error('❌ Pilih level HSK antara 1 sampai 9. Contoh: node scripts/seed-hsk.mjs 1');
  process.exit(1);
}

async function fetchHskWordlist(level, std) {
  const fileKey = std === 'new' && level >= 7 ? '7-9' : String(level);
  const url = `https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/wordlists/exclusive/${std}/${fileKey}.json`;

  console.log(`📥 Mengunduh daftar kosakata HSK ${level} (${std === 'new' ? 'HSK 3.0' : 'HSK 2.0'})...`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Gagal mengunduh data dari GitHub (HTTP ${res.status})`);
  }
  const rawList = await res.json();

  return rawList.map((item) => {
    const form = item.forms?.[0] || {};
    return {
      hanzi: item.simplified,
      pinyin: form.transcriptions?.pinyin || '',
      en_meaning: (form.meanings || []).slice(0, 3).join('; '),
    };
  });
}

async function enrichWithGemini(batch, level) {
  const prompt = `Kamu adalah leksikografer Mandarin-Indonesia. Terjemahkan dan lengkapi daftar kosakata HSK ${level} berikut ke dalam bahasa Indonesia yang natural dan ringkas.

Input JSON:
${JSON.stringify(batch)}

Kembalikan HANYA array JSON valid dengan urutan dan jumlah item yang SAMA PERSIS, berisi field:
- "hanzi": sama persis dengan input
- "meaning_id": arti utama dalam bahasa Indonesia (maksimal 3-4 kata, pisahkan dengan " / " jika ada 2 arti umum)
- "part_of_speech": salah satu dari ("kata benda", "kata kerja", "kata sifat", "kata keterangan", "kata ganti", "kata hubung", "kata depan", "ungkapan")
- "example_hanzi": 1 contoh kalimat Mandarin sangat singkat sesuai level HSK ${level}
- "example_pinyin": pinyin lengkap bernada untuk contoh kalimat
- "example_meaning_id": terjemahan Indonesia untuk contoh kalimat`;

  const MAX_RETRIES = 4;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        }),
      }
    );

    const data = await res.json();

    if (res.ok) {
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
      const cleanedText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      return JSON.parse(cleanedText);
    }

    const errMsg = data?.error?.message || `HTTP ${res.status}`;
    if (attempt < MAX_RETRIES) {
      const waitSec = attempt * 6;
      process.stdout.write(`(server sibuk, coba ulang ${attempt}/${MAX_RETRIES - 1} dalam ${waitSec} dtk)... `);
      await sleep(waitSec * 1000);
    } else {
      throw new Error(errMsg);
    }
  }
}

async function main() {
  const allWords = await fetchHskWordlist(targetLevel, standard);
  console.log(`📚 Total ditemukan: ${allWords.length} kosakata.`);

  const { data: existingRows } = await supabase
    .from('vocabularies')
    .select('hanzi')
    .eq('hsk_level', targetLevel);

  const existingSet = new Set((existingRows || []).map((r) => r.hanzi));
  const pendingWords = allWords.filter((w) => !existingSet.has(w.hanzi));

  if (pendingWords.length === 0) {
    console.log(`✅ Semua kosakata HSK ${targetLevel} sudah lengkap di database!`);
    return;
  }

  console.log(`⚡ ${existingSet.size} kata sudah ada, memproses ${pendingWords.length} kata baru...\n`);

  const BATCH_SIZE = 25;
  for (let i = 0; i < pendingWords.length; i += BATCH_SIZE) {
    const batch = pendingWords.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(pendingWords.length / BATCH_SIZE);

    process.stdout.write(`⏳ Batch ${batchNum}/${totalBatches} (${batch.length} kata)... `);

    try {
      const enriched = await enrichWithGemini(batch, targetLevel);

      const rowsToInsert = batch.map((orig, idx) => {
        const ai = enriched[idx] || {};
        return {
          hsk_level: targetLevel,
          hanzi: orig.hanzi,
          pinyin: orig.pinyin,
          meaning_id: ai.meaning_id || orig.en_meaning || '-',
          part_of_speech: ai.part_of_speech || 'kosakata',
          example_hanzi: ai.example_hanzi || null,
          example_pinyin: ai.example_pinyin || null,
          example_meaning_id: ai.example_meaning_id || null,
        };
      });

      const { error } = await supabase.from('vocabularies').insert(rowsToInsert);
      if (error) throw new Error(error.message);

      console.log('Tersimpan ✅');
    } catch (err) {
      console.log(`Gagal ❌ (${err.message})`);
      console.log('💡 Jalankan ulang perintah yang sama untuk melanjutkan dari kata yang belum tersimpan.');
      process.exit(1);
    }

    if (i + BATCH_SIZE < pendingWords.length) {
      await sleep(4000);
    }
  }

  console.log(`\n🎉 Selesai! Seluruh kosakata HSK ${targetLevel} berhasil masuk ke Supabase.`);
}

main();