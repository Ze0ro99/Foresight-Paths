import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { getGeminiCandidateModels } from '@/lib/gemini-config.mjs';
import { scrubSensitiveData } from '@/lib/portal-ecosystem';
import type { AppLocale } from '@/lib/types';

const TARGET_LANGUAGE_MAP: Record<AppLocale, string> = {
  ar: 'Arabic (العربية الفصحى)',
  en: 'English',
  fr: 'French (Français)',
  id: 'Indonesian (Bahasa Indonesia)',
  vi: 'Vietnamese (Tiếng Việt)',
};

function normalizeLocale(val: unknown): AppLocale {
  return val === 'en' || val === 'fr' || val === 'id' || val === 'vi' ? val : 'ar';
}

export async function POST(req: NextRequest) {
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return NextResponse.json({ error: 'Unable to read request body.' }, { status: 400 });
  }

  if (new TextEncoder().encode(raw).byteLength > 16 * 1024) {
    return NextResponse.json({ error: 'Message exceeds 16KB limit.' }, { status: 413 });
  }

  let parsed: { text?: unknown; targetLocale?: unknown };
  try {
    parsed = JSON.parse(raw) as { text?: unknown; targetLocale?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (typeof parsed.text !== 'string' || !parsed.text.trim()) {
    return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
  }

  const targetLocale = normalizeLocale(parsed.targetLocale);
  const { scrubbed, redactionsCount } = scrubSensitiveData(parsed.text.trim().slice(0, 2000));

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return NextResponse.json(
      {
        status: 'not_ready',
        error:
          targetLocale === 'ar'
            ? 'الترجمة الحية بانتظار ضبط GEMINI_API_KEY في الخادم.'
            : 'Live AI translation awaits GEMINI_API_KEY configuration on the server.',
      },
      { status: 503 }
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const candidateModels = getGeminiCandidateModels();
  const targetLang = TARGET_LANGUAGE_MAP[targetLocale];

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `Translate the following team chat message into ${targetLang}. Preserve any [REDACTED_*] tokens verbatim and return strictly JSON.\n\nMessage:\n${scrubbed}`,
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING },
              detectedSourceLanguage: { type: Type.STRING },
            },
            required: ['translatedText', 'detectedSourceLanguage'],
          },
        },
      });

      const out = JSON.parse(response.text || '{}') as {
        translatedText?: string;
        detectedSourceLanguage?: string;
      };

      if (out.translatedText && out.translatedText.trim()) {
        return NextResponse.json({
          ok: true,
          translatedText: out.translatedText.trim(),
          detectedSourceLanguage: out.detectedSourceLanguage || 'auto',
          targetLocale,
          redactionsApplied: redactionsCount,
          modelUsed: model,
        });
      }
    } catch (err) {
      console.warn('Chat translation attempt failed', {
        model,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json(
    {
      error:
        targetLocale === 'ar'
          ? 'تعذّر إتمام الترجمة الآلية حالياً، حاول مرة أخرى.'
          : 'Unable to complete automated translation right now.',
    },
    { status: 502 }
  );
}
