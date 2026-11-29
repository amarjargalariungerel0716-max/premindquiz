import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import multer from 'multer';
import { extractText } from 'unpdf';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { GoogleGenAI, ThinkingLevel, Type, type Part, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Vercel bundles api/index.ts into a function under /api. Resolve project data
// from the deployment root there, while keeping local development unchanged.
const APP_ROOT = process.env.VERCEL === '1' ? process.cwd() : __dirname;

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB

const upload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
  },
});

// Pre-fetched catalog of all 185 official БШУЯ textbook page URLs from econtent.edu.mn
const ECONTENT_CACHE_PATH = path.resolve(APP_ROOT, 'server/data/econtentPagesCache.json');
let econtentPagesCache: Record<string, string[]> = {};
try {
  if (fs.existsSync(ECONTENT_CACHE_PATH)) {
    const raw = fs.readFileSync(ECONTENT_CACHE_PATH, 'utf8');
    econtentPagesCache = JSON.parse(raw) as Record<string, string[]>;
    console.log(
      `Loaded pre-fetched БШУЯ textbook cache: ${Object.keys(econtentPagesCache).length} books`
    );
  }
} catch (cacheErr) {
  console.warn('Could not load econtentPagesCache.json:', cacheErr);
}

// Firebase Admin SDK (ID token verification only — needs no IAM on Starter Tier)
const FIREBASE_CONFIG_PATH = path.resolve(APP_ROOT, 'firebase-applet-config.json');
let firebaseProjectId = '';
try {
  if (fs.existsSync(FIREBASE_CONFIG_PATH)) {
    const parsedCfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as {
      projectId?: string;
    };
    if (parsedCfg.projectId && parsedCfg.projectId !== 'remixed-project-id') {
      firebaseProjectId = parsedCfg.projectId;
    }
  }
} catch (cfgErr) {
  console.warn('Could not read firebase-applet-config.json:', cfgErr);
}

const firebaseAdminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const studyPackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Clear engaging lesson title in Mongolian' },
    subject: { type: Type.STRING, description: 'Subject name in Mongolian e.g. Хими, Математик, Дурын сэдэв' },
    symbol: { type: Type.STRING, description: '1-2 character short symbol like H, Ch, Ma, Bi, Hi' },
    codeNumber: { type: Type.STRING, description: 'Short numeric code like 1.1 or 06 or 12' },
    accent: { type: Type.STRING, description: 'One of: teal, indigo, coral, amber' },
    description: { type: Type.STRING, description: '1-2 sentence overview of the study pack' },
    slides: {
      type: Type.ARRAY,
      description: '5 to 8 visually structured presentation teaching slides',
      items: {
        type: Type.OBJECT,
        properties: {
          slideNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          keyTakeaway: { type: Type.STRING },
          bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          memoryTip: { type: Type.STRING },
          teacherNote: { type: Type.STRING },
          formulaOrTag: { type: Type.STRING },
        },
        required: ['slideNumber', 'title', 'keyTakeaway', 'bullets', 'memoryTip', 'teacherNote'],
      },
    },
    flashcards: {
      type: Type.ARRAY,
      description: '6 to 8 interactive flashcards',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          term: { type: Type.STRING },
          hint: { type: Type.STRING },
          definition: { type: Type.STRING },
          example: { type: Type.STRING },
        },
        required: ['id', 'term', 'hint', 'definition', 'example'],
      },
    },
    questions: {
      type: Type.ARRAY,
      description:
        'Interactive questions mixing all 5 types: mc (multiple choice), tf (true/false), num (numeric), ord (ordering), mt (matching pairs)',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, description: 'Must be one of: mc, tf, num, ord, mt' },
          prompt: { type: Type.STRING },
          answer: { type: Type.STRING, description: 'Used when type=mc' },
          distractors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 wrong answers when type=mc',
          },
          answerBoolean: { type: Type.BOOLEAN, description: 'Used when type=tf' },
          answerNumber: { type: Type.NUMBER, description: 'Used when type=num' },
          unit: { type: Type.STRING, description: 'Optional unit when type=num' },
          tolerance: { type: Type.NUMBER, description: 'Optional tolerance when type=num' },
          orderedItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-4 items in the exact correct order when type=ord',
          },
          pairs: {
            type: Type.ARRAY,
            description: '3-4 left/right matching pairs when type=mt',
            items: {
              type: Type.OBJECT,
              properties: {
                left: { type: Type.STRING },
                right: { type: Type.STRING },
              },
              required: ['left', 'right'],
            },
          },
          explanation: { type: Type.STRING },
        },
        required: ['id', 'type', 'prompt', 'explanation'],
      },
    },
    notes: {
      type: Type.ARRAY,
      description: '3 to 4 concise summary note sections',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'summary', 'keyPoints'],
      },
    },
  },
  required: ['title', 'subject', 'symbol', 'codeNumber', 'accent', 'description', 'slides', 'flashcards', 'questions', 'notes'],
};

const ebookIndexSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Book title inferred from the uploaded e-book' },
    chapters: {
      type: Type.ARRAY,
      description: '4 to 12 main chapters or lesson topics extracted from the book',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          pageRange: { type: Type.STRING },
        },
        required: ['title', 'summary'],
      },
    },
  },
  required: ['title', 'chapters'],
};

function parseModelJson<T>(rawText: string): T {
  let clean = rawText.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  try {
    return JSON.parse(clean) as T;
  } catch {
    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(clean.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new SyntaxError('INVALID_MODEL_JSON');
  }
}

function sanitizeGeneratedPack(
  raw: Record<string, unknown>,
  gradeLevel: string,
  sourceBookTitle?: string
) {
  const validAccents = ['teal', 'indigo', 'coral', 'amber'] as const;
  const accent = validAccents.includes(raw.accent as (typeof validAccents)[number])
    ? (raw.accent as (typeof validAccents)[number])
    : 'teal';

  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const normalizedSlides = rawSlides
    .map((s: Record<string, unknown>, idx: number) => ({
      slideNumber: typeof s?.slideNumber === 'number' ? s.slideNumber : idx + 1,
      title: String(s?.title || `Слайд ${idx + 1}`),
      keyTakeaway: String(s?.keyTakeaway || ''),
      bullets: Array.isArray(s?.bullets) ? s.bullets.map(String).filter(Boolean) : [],
      memoryTip: String(s?.memoryTip || ''),
      teacherNote: String(s?.teacherNote || ''),
      formulaOrTag: typeof s?.formulaOrTag === 'string' ? s.formulaOrTag : undefined,
    }))
    .filter((s) => s.title && (s.keyTakeaway || s.bullets.length > 0));

  const rawFlashcards = Array.isArray(raw.flashcards) ? raw.flashcards : [];
  const normalizedFlashcards = rawFlashcards
    .map((fc: Record<string, unknown>, idx: number) => ({
      id: typeof fc?.id === 'string' && fc.id ? fc.id : `fc-${idx + 1}`,
      term: String(fc?.term || ''),
      hint: String(fc?.hint || ''),
      definition: String(fc?.definition || ''),
      example: String(fc?.example || ''),
    }))
    .filter((fc) => fc.term && fc.definition);

  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const normalizedQuestions = rawQuestions
    .map((q: Record<string, unknown>, idx: number) => {
      const id = typeof q?.id === 'string' && q.id ? q.id : `q-${idx + 1}`;
      const prompt = typeof q?.prompt === 'string' ? q.prompt : '';
      const explanation = typeof q?.explanation === 'string' ? q.explanation : '';
      if (!prompt) return null;

      if (q.type === 'mc' && typeof q.answer === 'string' && Array.isArray(q.distractors)) {
        const distractors = q.distractors.map(String).filter((d) => d && d !== q.answer);
        if (distractors.length >= 2) {
          return {
            id,
            type: 'mc' as const,
            prompt,
            answer: q.answer,
            distractors: distractors.slice(0, 3),
            explanation,
          };
        }
      }
      if (q.type === 'tf' && typeof q.answerBoolean === 'boolean') {
        return {
          id,
          type: 'tf' as const,
          prompt,
          answerBoolean: q.answerBoolean,
          explanation,
        };
      }
      if (q.type === 'num') {
        const numericVal =
          typeof q.answerNumber === 'number'
            ? q.answerNumber
            : typeof q.answerNumber === 'string'
              ? parseFloat(q.answerNumber)
              : NaN;
        if (!Number.isNaN(numericVal)) {
          return {
            id,
            type: 'num' as const,
            prompt,
            answerNumber: numericVal,
            unit: typeof q.unit === 'string' ? q.unit : '',
            tolerance: typeof q.tolerance === 'number' ? q.tolerance : 0,
            explanation,
          };
        }
      }
      if (q.type === 'ord' && Array.isArray(q.orderedItems) && q.orderedItems.length >= 3) {
        return {
          id,
          type: 'ord' as const,
          prompt,
          orderedItems: q.orderedItems.map(String),
          explanation,
        };
      }
      if (q.type === 'mt' && Array.isArray(q.pairs) && q.pairs.length >= 2) {
        const seenRight = new Set<string>();
        const cleanPairs = q.pairs
          .filter((p: Record<string, unknown>) => typeof p?.left === 'string' && typeof p?.right === 'string')
          .map((p: Record<string, unknown>) => ({ left: String(p.left), right: String(p.right) }))
          .filter((p) => {
            if (seenRight.has(p.right)) return false;
            seenRight.add(p.right);
            return true;
          });
        if (cleanPairs.length >= 2) {
          return {
            id,
            type: 'mt' as const,
            prompt,
            pairs: cleanPairs,
            explanation,
          };
        }
      }
      return null;
    })
    .filter(Boolean);

  return {
    id: `pack-${Date.now()}`,
    title: String(raw.title || 'Шинэ хичээлийн багц'),
    subject: String(raw.subject || 'Ерөнхий эрдэм'),
    gradeLevel,
    symbol: String(raw.symbol || 'PQ').slice(0, 2),
    codeNumber: String(raw.codeNumber || '06'),
    accent,
    description: String(raw.description || ''),
    slides: normalizedSlides,
    flashcards: normalizedFlashcards,
    questions: normalizedQuestions,
    notes: Array.isArray(raw.notes) ? raw.notes : [],
    isBuiltIn: false,
    sourceBookTitle,
    createdAt: new Date().toISOString(),
  };
}

function handleGeminiError(err: unknown, res: express.Response, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? ((err as { status: number }).status)
      : undefined;
  console.error('PreMindQuiz Gemini error:', { status, message });

  if (message === 'MISSING_API_KEY') {
    return res.status(500).json({
      error: 'GEMINI_API_KEY тохируулагдаагүй байна. Settings > Secrets хэсгээс API түлхүүрээ шалгана уу.',
    });
  }
  if (
    status === 403 ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('API key not valid') ||
    message.includes('403')
  ) {
    return res.status(403).json({
      error: 'API түлхүүр буруу эсвэл зөвшөөрөлгүй байна. Settings > Secrets хэсгээс шалгана уу.',
    });
  }
  if (status === 429 || message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'Хүсэлтийн хязгаар түр дүүрсэн байна. Хэдэн секундийн дараа дахин оролдоно уу.',
    });
  }
  if (status === 404 || message.includes('NOT_FOUND')) {
    return res.status(502).json({
      error: 'AI загварын холболт түр саатлаа. Дахин оролдоно уу.',
    });
  }
  if (
    status === 503 ||
    status === 504 ||
    message.includes('UNAVAILABLE') ||
    message.includes('DEADLINE_EXCEEDED') ||
    message.includes('fetch failed')
  ) {
    return res.status(503).json({
      error: 'Сервер түр ачаалалтай эсвэл холболт тасарлаа. Хэдэн секундийн дараа дахин оролдоно уу.',
    });
  }
  if (err instanceof SyntaxError || message.includes('INVALID_MODEL_JSON')) {
    return res.status(502).json({
      error: 'Бүтээл үүсгэх формат дутуу ирлээ. Дахин дарж үүсгэнэ үү.',
    });
  }

  return res.status(500).json({ error: fallbackMsg });
}

function selectRelevantBookExcerpt(pages: string[], topic: string): string {
  if (!pages.length) return '';
  const keywords = topic
    .toLowerCase()
    .split(/[^a-z0-9а-яөүё]+/i)
    .filter((w) => w.length >= 3);

  const scored = pages.map((text, idx) => {
    const lower = text.toLowerCase();
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) score += 1;
    }
    return { page: idx + 1, text, score };
  });

  scored.sort((a, b) => b.score - a.score || a.page - b.page);
  const topPages = scored.slice(0, 12).sort((a, b) => a.page - b.page);

  let combined = '';
  for (const p of topPages) {
    const chunk = `[Хуудас ${p.page}]\n${p.text.trim()}\n\n`;
    if (combined.length + chunk.length > 36000) break;
    combined += chunk;
  }
  return combined;
}

function parsePageRange(rangeStr: unknown, totalPages: number): [number, number] | null {
  if (typeof rangeStr !== 'string') return null;
  const nums = rangeStr.match(/\d+/g)?.map(Number).filter((n) => n >= 1 && n <= totalPages);
  if (!nums || nums.length === 0) return null;
  if (nums.length === 1) {
    const start = Math.max(1, nums[0]);
    return [start, Math.min(totalPages, start + 5)];
  }
  const start = Math.max(1, Math.min(nums[0], nums[1]));
  const end = Math.min(totalPages, Math.max(nums[0], nums[1]));
  return [start, end];
}

async function fetchEcontentPageUrls(econtentId: string): Promise<string[]> {
  if (!/^\d{1,6}$/.test(econtentId)) {
    throw new Error('INVALID_ECONTENT_ID');
  }
  const cached = econtentPagesCache[econtentId];
  if (Array.isArray(cached) && cached.length > 0) {
    return cached;
  }

  const res = await fetch(`https://econtent.edu.mn/pages/more.php?id=${econtentId}`, {
    headers: {
      Accept: 'application/json, text/html, */*',
      'User-Agent': 'Mozilla/5.0 (compatible; PreMindQuiz/1.0)',
      Referer: 'https://econtent.edu.mn/',
    },
  });
  if (!res.ok) {
    throw new Error(`ECONTENT_HTTP_${res.status}`);
  }

  const responseText = await res.text();
  const urls: string[] = [];
  // econtent returns escaped JSON URLs on some pages and plain URLs on others.
  // Extract candidates first, then validate host/path instead of relying on one exact HTML shape.
  const candidates = responseText.match(/https?:[^\s"'<>]+/gi) || [];
  for (const candidate of candidates) {
    const normalized = candidate
      .replace(/\\\//g, '/')
      .replace(/&amp;/gi, '&')
      .replace(/\\u0026/gi, '&')
      .replace(/[),;\]]+$/g, '')
      .replace(/ /g, '%20');
    try {
      const parsed = new URL(normalized);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'econtent.edu.mn' &&
        parsed.pathname.startsWith('/content/') &&
        /\.(?:jpe?g|png|webp)$/i.test(parsed.pathname)
      ) {
        const clean = parsed.toString();
        if (!urls.includes(clean)) urls.push(clean);
      }
    } catch {
      // Ignore malformed URL candidates from the upstream response.
    }
  }

  if (urls.length > 0) {
    econtentPagesCache[econtentId] = urls;
  }
  return urls;
}

async function fetchImageAsPart(url: string): Promise<Part | null> {
  try {
    const safeUrl = url.replace(/ /g, '%20');
    if (!safeUrl.startsWith('https://econtent.edu.mn/content/')) return null;
    const res = await fetch(safeUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PreMindQuiz/1.0)',
        Referer: 'https://econtent.edu.mn/',
      },
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      inlineData: {
        mimeType: 'image/jpeg',
        data: buf.toString('base64'),
      },
    };
  } catch {
    return null;
  }
}

export async function createApp() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Non-sensitive diagnostics for verifying the deployed API without exposing secrets.
  app.get('/api/premind/health', (_req, res) => {
    return res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      firebaseAdminConfigured: Boolean(firebaseAdminApp),
      cachedBookCount: Object.keys(econtentPagesCache).length,
      timestamp: new Date().toISOString(),
    });
  });

  // Same-origin proxy strictly for official econtent.edu.mn textbook page JPEGs
  app.get('/api/premind/econtent-asset', async (req, res) => {
    const rawUrl = String(req.query.url || '').replace(/ /g, '%20');
    if (!rawUrl.startsWith('https://econtent.edu.mn/content/')) {
      return res.status(400).send('Invalid asset URL');
    }
    try {
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PreMindQuiz/1.0)',
          Referer: 'https://econtent.edu.mn/',
        },
      });
      if (!upstream.ok) {
        return res.status(upstream.status).send('Asset not found');
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const arrayBuf = await upstream.arrayBuffer();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(Buffer.from(arrayBuf));
    } catch {
      return res.status(502).send('Failed to load asset');
    }
  });

  // Live or pre-fetched page list for any БШУЯ econtent.edu.mn textbook ID
  app.get('/api/premind/econtent-pages', async (req, res) => {
    const id = String(req.query.id || '').trim();
    if (!/^\d{1,6}$/.test(id)) {
      return res.status(400).json({ error: 'Номын ID буруу байна.' });
    }
    try {
      const pageUrls = await fetchEcontentPageUrls(id);
      if (pageUrls.length === 0) {
        return res.status(404).json({ error: 'Номын хуудсууд олдсонгүй.' });
      }
      return res.json({
        econtentId: id,
        totalPages: pageUrls.length,
        pageUrls,
      });
    } catch {
      return res.status(502).json({ error: 'econtent.edu.mn-тэй холбогдож чадсангүй.' });
    }
  });

  // Fetch official БШУЯ textbook from cache/econtent.edu.mn and extract real TOC chapters
  app.post('/api/premind/import-econtent-book', async (req, res) => {
    const { econtentId, grade, subject, title } = req.body ?? {};
    const id = String(econtentId || '').trim();
    if (!/^\d{1,6}$/.test(id)) {
      return res.status(400).json({ error: 'БШУЯ номын ID буруу байна.' });
    }

    try {
      const pageUrls = await fetchEcontentPageUrls(id);
      if (pageUrls.length === 0) {
        return res.status(404).json({ error: 'Энэ номын хуудсууд олдсонгүй.' });
      }

      // Fetch first 7 pages (cover + Table of Contents) to index real chapters
      const tocCandidates = pageUrls.slice(0, 7);
      const imageParts = (await Promise.all(tocCandidates.map(fetchImageAsPart))).filter(
        (p): p is Part => p !== null
      );

      let chapters: Array<{ title: string; summary: string; pageRange?: string }> = [];
      let extractedTitle = String(title || `${subject} ${grade}-р анги`);

      if (imageParts.length > 0 && process.env.GEMINI_API_KEY) {
        try {
          const ai = getGeminiClient();
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: {
              parts: [
                ...imageParts,
                {
                  text: `Энэ бол БШУЯ-ны ${grade}-р ангийн "${extractedTitle}" (${subject}) сурах бичгийн эхний хуудсууд (гарчиг болон агуулга). Нийт ${pageUrls.length} хуудастай. Энэ номын албан ёсны бүлгүүд, сэдэв ба хуудасны дугаарыг (pageRange) яг үнэнээр нь гаргаж өгнө үү.`,
                },
              ],
            },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction:
                'You are a Mongolian БШУЯ textbook indexer. Read the Table of Contents images carefully and return the official book title plus 4 to 12 real chapters with concise Mongolian summaries and exact pageRange strings (e.g. "6–28").',
              responseMimeType: 'application/json',
              responseSchema: ebookIndexSchema,
            },
          });
          const parsed = parseModelJson<{ title?: string; chapters?: typeof chapters }>(
            response.text ?? '{}'
          );
          if (typeof parsed.title === 'string' && parsed.title.trim()) {
            extractedTitle = parsed.title.trim();
          }
          if (Array.isArray(parsed.chapters)) {
            chapters = parsed.chapters;
          }
        } catch (aiErr) {
          console.error('TOC vision indexing fallback:', aiErr);
        }
      }

      return res.json({
        econtentId: id,
        title: extractedTitle,
        totalPages: pageUrls.length,
        econtentPageUrls: pageUrls,
        chapters,
      });
    } catch {
      return res.status(502).json({
        error: 'БШУЯ сурах бичгийг татаж авахад алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.',
      });
    }
  });

  // Multipart upload supporting up to 100 MB БШУЯ textbooks
  app.post('/api/premind/index-ebook', (req, res) => {
    upload.single('file')(req, res, async (uploadErr) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            error: 'Файлын хэмжээ 100 МБ-аас хэтэрсэн байна. 100 МБ-аас бага файл оруулна уу.',
          });
        }
        return res.status(400).json({
          error: 'Файл хүлээн авахад алдаа гарлаа.',
        });
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Сурах бичгийн файл илгээгдээгүй байна.' });
      }

      const grade = String(req.body?.grade || '9');
      const subject = String(req.body?.subject || 'Ерөнхий');
      const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
      const isPdf =
        file.mimetype === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf');

      try {
        const ai = getGeminiClient();
        let pages: string[] = [];
        let totalPages = 1;
        const parts: Part[] = [];

        if (isPdf) {
          const buffer = await fs.promises.readFile(file.path);
          const extracted = await extractText(new Uint8Array(buffer), { mergePages: false });
          pages = Array.isArray(extracted.text)
            ? extracted.text.map((p) => String(p || '').trim())
            : [String(extracted.text || '')];
          totalPages = extracted.totalPages || pages.length || 1;

          const totalChars = pages.reduce((acc, p) => acc + p.length, 0);
          if (totalChars >= 200) {
            const tocSample = pages
              .slice(0, 14)
              .map((t, i) => `[Хуудас ${i + 1}]\n${t}`)
              .join('\n\n')
              .slice(0, 28000);
            parts.push({
              text: `БШУЯ сурах бичиг (${grade}-р анги, ${subject}), файл: ${originalName}, нийт ${totalPages} хуудас.\n\nАгуулгын эхлэл ба хуудсууд:\n${tocSample}`,
            });
          } else if (file.size <= 18 * 1024 * 1024) {
            parts.push({
              inlineData: {
                mimeType: 'application/pdf',
                data: buffer.toString('base64'),
              },
            });
            parts.push({
              text: `Энэхүү сканнердсан сурах бичгээс (${grade}-р анги, ${subject}) үндсэн гарчиг болон бүлгүүдийг гаргаж өгнө үү.`,
            });
          } else {
            const uploadedFile = await ai.files.upload({
              file: file.path,
              config: { mimeType: 'application/pdf' },
            });
            try {
              const response = await ai.models.generateContent({
                model: 'gemini-3.8-flash',
                contents: [
                  uploadedFile,
                  `Энэхүү ${grade}-р ангийн ${subject} хичээлийн сурах бичгээс номын нэр болон 4–12 үндсэн бүлгийн жагсаалтыг гаргаж өгнө үү.`,
                ],
                config: {
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  systemInstruction:
                    'You are a Mongolian school textbook indexer. Extract the book title and 4 to 12 main chapters/topics with short Mongolian summaries and page ranges.',
                  responseMimeType: 'application/json',
                  responseSchema: ebookIndexSchema,
                },
              });
              const parsedLarge = parseModelJson<{ title?: string; chapters?: unknown[] }>(
                response.text ?? '{}'
              );
              return res.json({
                title: parsedLarge.title || originalName.replace(/\.[^.]+$/, ''),
                totalPages,
                pages,
                chapters: Array.isArray(parsedLarge.chapters) ? parsedLarge.chapters : [],
              });
            } finally {
              if (uploadedFile.name) {
                await ai.files.delete({ name: uploadedFile.name }).catch(() => {});
              }
            }
          }
        } else {
          const textRaw = await fs.promises.readFile(file.path, 'utf8');
          for (let i = 0; i < textRaw.length; i += 2500) {
            pages.push(textRaw.slice(i, i + 2500));
          }
          totalPages = Math.max(1, pages.length);
          parts.push({
            text: `Сурах бичгийн текст (${grade}-р анги, ${subject}), файл: ${originalName}.\n\n${textRaw.slice(0, 30000)}`,
          });
        }

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction:
              'You are a Mongolian school textbook indexer. Extract the official book title and 4 to 12 main chapters/topics with concise Mongolian summaries and page ranges.',
            responseMimeType: 'application/json',
            responseSchema: ebookIndexSchema,
          },
        });

        const parsed = parseModelJson<{ title?: string; chapters?: unknown[] }>(
          response.text ?? '{}'
        );
        return res.json({
          title: parsed.title || originalName.replace(/\.[^.]+$/, ''),
          totalPages,
          pages,
          chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
        });
      } catch (err: unknown) {
        return handleGeminiError(err, res, 'Сурах бичиг задлан шинжлэхэд алдаа гарлаа.');
      } finally {
        await fs.promises.unlink(file.path).catch(() => {});
      }
    });
  });

  // Generate complete StudyPack + Presentation from any arbitrary topic, PDF pages, or econtent textbook
  app.post('/api/premind/generate', async (req, res) => {
    try {
      if (firebaseAdminApp) {
        const authHeader = String(req.headers.authorization || '');
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (!token) {
          return res.status(401).json({
            error: 'Үргэлжлүүлэхэд хэрэглэгчийн түр эрх шаардлагатай. Хуудсыг шинэчилж дахин оролдоно уу.',
          });
        }
        try {
          await getAdminAuth(firebaseAdminApp).verifyIdToken(token);
        } catch {
          return res.status(401).json({
            error: 'Таны түр эрх хүчингүй эсвэл хугацаа дууссан байна. Хуудсыг шинэчилж дахин оролдоно уу.',
          });
        }
      }

      const {
        topic,
        roleMode,
        gradeLevel,
        subject,
        questionCount,
        generationFocus,
        ebook,
        pageRange,
      } = req.body ?? {};

      const ebookPages: string[] = Array.isArray(ebook?.pages) ? ebook.pages : [];
      let econtentPageUrls: string[] = Array.isArray(ebook?.econtentPageUrls)
        ? ebook.econtentPageUrls
        : [];

      // Look up pre-fetched page URLs automatically if econtentId was provided
      if (econtentPageUrls.length === 0 && ebook?.econtentId) {
        try {
          econtentPageUrls = await fetchEcontentPageUrls(String(ebook.econtentId));
        } catch {
          // Proceed cleanly with topic if image fetch fails
        }
      }

      const hasEbookText =
        ebookPages.length > 0 ||
        (typeof ebook?.textContent === 'string' && ebook.textContent.trim().length > 0);
      const hasEbookImages = econtentPageUrls.length > 0;

      if (
        (!topic || typeof topic !== 'string' || topic.trim().length < 2) &&
        !hasEbookText &&
        !hasEbookImages
      ) {
        return res.status(400).json({
          error: 'Хичээл эсвэл үзүүлэнгийн сэдэв оруулах эсвэл сурах бичиг сонгоно уу.',
        });
      }

      const ai = getGeminiClient();
      const targetRole =
        roleMode === 'teacher'
          ? 'Багш (хичээл заах үзүүлэн, ангийн хөгжилтэй тайлбар болон шалгалт бэлдэх)'
          : 'Сурагч (ойлгоход маш хөгжилтэй, сонирхолтой, шалгалтад бэлдэх)';
      const count = Math.min(12, Math.max(6, Number(questionCount) || 8));
      const slideCountRange = generationFocus === 'presentation' ? '7 to 8' : '5 to 6';

      const systemInstruction = [
        'You are an imaginative, expert Mongolian curriculum designer, presenter, and interactive quiz author for PreMindQuiz.',
        'PreMindQuiz VOICE: warm, encouraging, playful and clear, like a friendly older sibling who is also a great teacher. Use short sentences (about 18 words or fewer) and concrete, familiar Mongolian examples where natural (ger, mal, Tuul river, Ulaanbaatar weather, Naadam, school life). Address students informally as "чи"; address teachers politely as "та" (in teacherNote). Make memoryTip a playful, easy mnemonic. Quiz explanations must be kind and explain WHY the answer is right, never shaming a wrong choice. No emojis, no slang that feels forced, no long lectures.',
        'LANGUAGE: standard modern Mongolian Cyrillic with correct spelling (Ө, Ү, Ё, Ы, Й, double vowels, hyphenation). Use the established scientific terminology of the Mongolian school textbooks; keep chemical formulas, math symbols and units in their standard notation. Match vocabulary and difficulty to the stated grade level.',
        'ACCURACY: state only facts you are confident are correct and standard in school curricula. Never invent statistics, dates, names, quotations or sources. Prefer rounded textbook values for constants and say "ойролцоогоор" when a value is approximate. If the topic is ambiguous, choose the most widely accepted school-level interpretation. Each quiz question must have exactly one unambiguously correct answer, and distractors must be plausible but clearly wrong.',
        `Audience role: ${targetRole}. Level/Context: ${String(gradeLevel || 'Дурын сэдэв')}. Subject: ${String(subject || 'Дурын сэдэв')}.`,
        'Write all content in fluent, lively, engaging, fun Mongolian Cyrillic.',
        'Whether the user enters an official school textbook chapter OR any arbitrary creative/real-world topic (space, dinosaurs, sports, coding, history, art, etc.), always generate a complete, joyful, accurate presentation + flashcards + quiz.',
        'If textbook pages or textbook page images are provided, ground your slides, definitions, examples, and quiz questions in those pages.',
        `Produce: (1) ${slideCountRange} clear, visually structured teaching presentation slides (each with a catchy title, bold keyTakeaway, 3 crisp bullets, fun memoryTip, practical teacherNote, and optional formulaOrTag), (2) 6-8 interactive flashcards, (3) ${count} varied interactive quiz questions mixing ALL 5 types: at least 3 mc (1 answer + 3 plausible distractors), 2 tf (true/false), 1 num (numeric answerNumber), 1 ord (3-4 steps in orderedItems), and 1 mt (3-4 matching pairs with unique right values), plus (4) 3-4 concise summary note sections.`,
      ].join(' ');

      const relevantExcerpt =
        ebookPages.length > 0
          ? selectRelevantBookExcerpt(ebookPages, String(topic || subject || ''))
          : typeof ebook?.textContent === 'string'
            ? ebook.textContent.slice(0, 36000)
            : '';

      const textPromptLines = [
        subject ? `Хичээл / Чиглэл: ${subject}` : '',
        gradeLevel ? `Анги / Түвшин: ${gradeLevel}` : '',
        ebook?.title ? `БШУЯ Сурах бичиг: ${ebook.title}` : '',
        pageRange ? `Сонгосон хуудасны муж: ${pageRange}` : '',
        generationFocus === 'presentation'
          ? 'Онцгой хүсэлт: 7–8 слайдтай ангид тавих өндөр чанартай, хөгжилтэй үзүүлэн (Presentation) голчилж бэлд.'
          : '',
        typeof topic === 'string' && topic.trim() ? `Сэдэв / Хүсэлт:\n${topic.trim()}` : '',
        relevantExcerpt ? `Номын холбогдох хуудсууд:\n${relevantExcerpt}` : '',
      ].filter(Boolean);

      const parts: Part[] = [];

      if (econtentPageUrls.length > 0) {
        const parsedRange = parsePageRange(pageRange, econtentPageUrls.length);
        let selectedUrls: string[] = [];
        if (parsedRange) {
          const [start, end] = parsedRange;
          selectedUrls = econtentPageUrls.slice(start - 1, Math.min(end, start + 5));
        } else {
          const step = Math.max(1, Math.floor(econtentPageUrls.length / 5));
          const indices = [
            0,
            Math.min(2, econtentPageUrls.length - 1),
            Math.min(step, econtentPageUrls.length - 1),
            Math.min(step * 2, econtentPageUrls.length - 1),
            Math.min(step * 3, econtentPageUrls.length - 1),
          ];
          selectedUrls = [...new Set(indices)].map((i) => econtentPageUrls[i]).slice(0, 5);
        }
        const pageImgParts = (await Promise.all(selectedUrls.map(fetchImageAsPart))).filter(
          (p): p is Part => p !== null
        );
        parts.push(...pageImgParts);
      }

      parts.push({ text: textPromptLines.join('\n\n') });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: studyPackSchema,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Хоосон хариу ирлээ. Дахин оролдоно уу.' });
      }

      const parsed = parseModelJson<Record<string, unknown>>(rawText);
      const pack = sanitizeGeneratedPack(
        parsed,
        String(gradeLevel || 'Дурын сэдэв'),
        ebook?.title ? String(ebook.title) : undefined
      );

      if (pack.slides.length === 0 || pack.questions.length === 0 || pack.flashcards.length === 0) {
        return res.status(502).json({ error: 'Үзүүлэн эсвэл асуулт дутуу үүслээ. Дахин оролдоно уу.' });
      }

      return res.json({ pack });
    } catch (err: unknown) {
      return handleGeminiError(
        err,
        res,
        'Хичээлийн багц үүсгэх үед алдаа гарлаа. Түр хүлээгээд дахин оролдоно уу.'
      );
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  return app;
}

if (process.env.VERCEL !== '1') {
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`PreMindQuiz server running on http://0.0.0.0:${PORT}`);
    });
  });
}
