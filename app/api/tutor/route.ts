import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY belum diisi di file .env.local' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { message, hskLevel, topic, history } = body;

    const systemInstruction = `Kamu adalah guru bahasa Mandarin pribadi yang ramah, sabar, dan terstruktur untuk pelajar Indonesia.
Level pelajar saat ini: HSK ${hskLevel} (dari skala HSK 1-9).
Topik latihan: ${topic}.

Aturan menjawab:
1. Gunakan kosakata dan struktur tata bahasa Mandarin yang sesuai dengan level HSK ${hskLevel}.
2. Balas percakapan secara alami dalam bahasa Mandarin (Hanzi), sertakan Pinyin bernada lengkap, dan terjemahan bahasa Indonesia.
3. Jika pengguna menulis dalam bahasa Mandarin dan ada kesalahan tata bahasa, pilihan kata, atau urutan kalimat, berikan koreksi singkat yang jelas dan versi yang lebih natural. Jika pengguna menulis dalam bahasa Indonesia, bantu ajarkan cara mengatakannya dalam bahasa Mandarin lalu lanjutkan obrolan.
4. Di akhir balasan, ajukan 1 pertanyaan lanjutan singkat dalam bahasa Mandarin agar percakapan terus mengalir.

Kembalikan jawaban HANYA dalam format JSON valid tanpa markdown dengan struktur persis seperti ini:
{
  "reply_hanzi": "Balasan dalam aksara Hanzi",
  "reply_pinyin": "Pinyin lengkap dengan nada",
  "reply_id": "Terjemahan bahasa Indonesia",
  "correction": "Catatan koreksi tata bahasa / tips singkat dalam bahasa Indonesia (atau null jika tidak ada yang perlu dikoreksi)"
}`;

    const conversationContext = (history || [])
      .slice(-6)
      .map((m: { role: string; text: string }) => `${m.role === 'user' ? 'Pelajar' : 'Guru'}: ${m.text}`)
      .join('\n');

    const prompt = `${systemInstruction}\n\nRiwayat singkat:\n${conversationContext}\n\nPesan terbaru Pelajar: ${message}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Gagal menghubungi Gemini API' },
        { status: 500 }
      );
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return NextResponse.json(parsed);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}