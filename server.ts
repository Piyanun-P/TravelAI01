import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type RequestHandler } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  VERIFIED_PLACES,
  KNOWLEDGE_BASE,
  VIBE_TAGS,
  PROVINCES,
  type VerifiedPlace,
} from './src/data/thailandCatalog.ts';

// Load .env.local first (higher priority), then .env; existing process.env values are never overwritten.
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 503,
      message:
        'ไม่สามารถเชื่อมต่อ Gemini API ได้ กรุณาตรวจสอบค่า GEMINI_API_KEY ในไฟล์ .env หรือ .env.local (หรือ Settings > Secrets หากใช้งานบน AI Studio)',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'โควตาการเรียกใช้ Gemini API เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
    };
  }
  console.error('[Gemini API Error]', raw);
  return {
    status: 502,
    message: 'ไม่สามารถประมวลผลผ่าน Gemini API ได้ในขณะนี้ กรุณาลองใหม่อีกครั้งภายหลัง',
  };
}

function createRateLimiter(options: {
  max: number;
  windowMs: number;
  message: string;
}): RequestHandler {
  const hits = new Map<string, number[]>();
  const { max, windowMs, message } = options;

  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: message });
      return;
    }

    recent.push(now);
    hits.set(key, recent);

    // Light opportunistic pruning to keep memory bounded
    if (hits.size > 500) {
      for (const [k, timestamps] of hits) {
        if (timestamps.every((ts) => now - ts >= windowMs)) {
          hits.delete(k);
        }
      }
    }

    next();
  };
}

const MAX_STOPS = 100;
const MAX_CUSTOM_EXPENSES = 50;
const MAX_BUDGET_SATANG = 1_000_000_000; // 10,000,000 THB
const MAX_TITLE_LENGTH = 120;
const MAX_LABEL_LENGTH = 120;
const MAX_IMAGE_BASE64_LENGTH = 3_500_000; // ~2.6 MB binary JPEG/PNG/WebP

const PLACE_MAP = new Map<string, VerifiedPlace>(VERIFIED_PLACES.map((p) => [p.id, p]));

interface DayStopInput {
  day: number;
  placeId: string;
}

interface CustomExpenseInput {
  id: string;
  label: string;
  costSatang: number;
  basis: 'PER_PERSON' | 'PER_GROUP';
}

function parseTripInput(body: unknown):
  | {
      ok: true;
      data: {
        days: number;
        travelers: number;
        budgetLimitSatang: number;
        stops: DayStopInput[];
        customExpenses: CustomExpenseInput[];
      };
    }
  | { ok: false; error: string } {
  const raw = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};

  const rawDays = Number(raw.days ?? 2);
  const days = Number.isFinite(rawDays) ? Math.max(1, Math.min(14, Math.trunc(rawDays))) : 2;

  const rawTravelers = Number(raw.travelers ?? 2);
  const travelers = Number.isFinite(rawTravelers)
    ? Math.max(1, Math.min(20, Math.trunc(rawTravelers)))
    : 2;

  const rawBudget = Number(raw.budgetLimitSatang ?? 0);
  if (!Number.isFinite(rawBudget) || rawBudget < 0 || rawBudget > MAX_BUDGET_SATANG) {
    return { ok: false, error: 'งบประมาณต้องอยู่ระหว่าง 0 ถึง 10,000,000 บาท' };
  }
  const budgetLimitSatang = Math.trunc(rawBudget);

  if (raw.stops !== undefined && !Array.isArray(raw.stops)) {
    return { ok: false, error: 'รูปแบบรายการสถานที่ (stops) ไม่ถูกต้อง' };
  }
  const rawStops = Array.isArray(raw.stops) ? raw.stops : [];
  if (rawStops.length > MAX_STOPS) {
    return { ok: false, error: `เพิ่มสถานที่ได้ไม่เกิน ${MAX_STOPS} รายการต่อทริป` };
  }

  const stops: DayStopInput[] = [];
  for (const item of rawStops) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'พบข้อมูลสถานที่ไม่ถูกต้องในแผน' };
    }
    const rec = item as Record<string, unknown>;
    const dayNum = Number(rec.day);
    const placeId = typeof rec.placeId === 'string' ? rec.placeId.trim() : '';
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > days) {
      return { ok: false, error: `หมายเลขวันของสถานที่ต้องอยู่ระหว่าง 1 ถึง ${days}` };
    }
    if (!PLACE_MAP.has(placeId)) {
      return { ok: false, error: `ไม่พบรหัสสถานที่ "${placeId}" ในฐานข้อมูล` };
    }
    stops.push({ day: dayNum, placeId });
  }

  if (raw.customExpenses !== undefined && !Array.isArray(raw.customExpenses)) {
    return { ok: false, error: 'รูปแบบรายการค่าใช้จ่ายเพิ่มเติม (customExpenses) ไม่ถูกต้อง' };
  }
  const rawExpenses = Array.isArray(raw.customExpenses) ? raw.customExpenses : [];
  if (rawExpenses.length > MAX_CUSTOM_EXPENSES) {
    return { ok: false, error: `เพิ่มรายการค่าใช้จ่ายเพิ่มเติมได้ไม่เกิน ${MAX_CUSTOM_EXPENSES} รายการ` };
  }

  const customExpenses: CustomExpenseInput[] = [];
  for (const [idx, item] of rawExpenses.entries()) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'พบข้อมูลค่าใช้จ่ายเพิ่มเติมไม่ถูกต้อง' };
    }
    const rec = item as Record<string, unknown>;
    const label = typeof rec.label === 'string' ? rec.label.trim().slice(0, MAX_LABEL_LENGTH) : '';
    const costNum = Number(rec.costSatang);
    const basis = rec.basis === 'PER_PERSON' || rec.basis === 'PER_GROUP' ? rec.basis : null;
    if (!label) {
      return { ok: false, error: 'กรุณาระบุชื่อรายการค่าใช้จ่ายเพิ่มเติมให้ครบถ้วน' };
    }
    if (!Number.isFinite(costNum) || costNum < 0 || costNum > MAX_BUDGET_SATANG) {
      return { ok: false, error: `จำนวนเงินของรายการ "${label}" ไม่ถูกต้อง` };
    }
    if (!basis) {
      return { ok: false, error: `ฐานการคำนวณของรายการ "${label}" ต้องเป็น PER_PERSON หรือ PER_GROUP` };
    }
    const id =
      typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim().slice(0, 64) : `exp-item-${idx}`;
    customExpenses.push({ id, label, costSatang: Math.trunc(costNum), basis });
  }

  return {
    ok: true,
    data: { days, travelers, budgetLimitSatang, stops, customExpenses },
  };
}

function computeTripBudgetAndFeasibility(params: {
  days: number;
  travelers: number;
  budgetLimitSatang: number;
  stops: DayStopInput[];
  customExpenses: CustomExpenseInput[];
}) {
  const { days, travelers, budgetLimitSatang, stops, customExpenses } = params;
  const placeMap = PLACE_MAP;

  const dayPlans = Array.from({ length: days }, (_, i) => {
    const dayNum = i + 1;
    const dayStops = stops
      .filter((s) => s.day === dayNum)
      .map((s) => placeMap.get(s.placeId))
      .filter((p): p is VerifiedPlace => Boolean(p));

    const segments: {
      fromId: string;
      toId: string;
      distanceKm: number;
      estDriveMin: number;
      crossProvince: boolean;
    }[] = [];
    const warnings: string[] = [];

    let totalDurationMin = 0;
    let totalDriveMin = 0;

    dayStops.forEach((place, idx) => {
      totalDurationMin += place.recommendedDurationMin;
      if (idx > 0) {
        const prev = dayStops[idx - 1];
        const dist = haversineKm(prev.lat, prev.lng, place.lat, place.lng);
        const roadDist = Math.round(dist * 1.25 * 10) / 10;
        const driveMin = Math.max(12, Math.round((roadDist / 45) * 60));
        const crossProvince = prev.province !== place.province;
        segments.push({
          fromId: prev.id,
          toId: place.id,
          distanceKm: roadDist,
          estDriveMin: driveMin,
          crossProvince,
        });
        totalDriveMin += driveMin;
        if (crossProvince) {
          warnings.push(
            `วันที่ ${dayNum}: "${prev.nameTh}" (${prev.province}) และ "${place.nameTh}" (${place.province}) อยู่ต่างจังหวัดกัน ระยะทางประมาณ ${roadDist} กม.`
          );
        } else if (roadDist > 90) {
          warnings.push(
            `วันที่ ${dayNum}: ระยะทางระหว่าง "${prev.nameTh}" ไป "${place.nameTh}" ค่อนข้างไกล (~${roadDist} กม. / ${driveMin} นาที)`
          );
        }
      }
    });

    if (totalDurationMin + totalDriveMin > 600) {
      warnings.push(
        `วันที่ ${dayNum}: เวลารวมกิจกรรมและการเดินทาง ~${Math.round(
          (totalDurationMin + totalDriveMin) / 60
        )} ชม. อาจแน่นเกินไปสำหรับฟีลเที่ยวสบายๆ`
      );
    }

    return {
      day: dayNum,
      places: dayStops,
      segments,
      totalDriveMin,
      totalActivityMin: totalDurationMin,
      warnings,
      feasible: warnings.length === 0,
    };
  });

  // Exact integer satang calculation
  const lineItems: {
    id: string;
    label: string;
    category: 'place' | 'custom';
    basis: 'PER_PERSON' | 'PER_GROUP';
    unitSatang: number;
    lineTotalSatang: number;
    sourceNote: string;
    day?: number;
  }[] = [];

  for (const dp of dayPlans) {
    for (const place of dp.places) {
      const unitSatang = Math.trunc(place.estCostSatang);
      const lineTotalSatang =
        place.costBasis === 'PER_PERSON' ? unitSatang * travelers : unitSatang;
      lineItems.push({
        id: `day-${dp.day}-${place.id}`,
        label: `วันที่ ${dp.day} · ${place.nameTh}`,
        category: 'place',
        basis: place.costBasis,
        unitSatang,
        lineTotalSatang,
        sourceNote: `${place.costNote} · ที่มา: ${place.sourceName}`,
        day: dp.day,
      });
    }
  }

  for (const exp of customExpenses) {
    const unitSatang = Math.max(0, Math.trunc(exp.costSatang));
    const lineTotalSatang =
      exp.basis === 'PER_PERSON' ? unitSatang * travelers : unitSatang;
    lineItems.push({
      id: exp.id,
      label: exp.label,
      category: 'custom',
      basis: exp.basis,
      unitSatang,
      lineTotalSatang,
      sourceNote: 'ค่าใช้จ่ายประมาณการที่ผู้ใช้กรอกเพิ่มเติม',
    });
  }

  const totalCostSatang = lineItems.reduce((sum, item) => sum + item.lineTotalSatang, 0);
  const perPersonAvgSatang = travelers > 0 ? Math.ceil(totalCostSatang / travelers) : totalCostSatang;
  const remainingSatang = budgetLimitSatang - totalCostSatang;
  const isWithinBudget = totalCostSatang <= budgetLimitSatang;
  const allWarnings = dayPlans.flatMap((d) => d.warnings);
  const routeFeasible = allWarnings.length === 0;

  const canonicalPayload = JSON.stringify({
    days,
    travelers,
    budgetLimitSatang,
    stops: stops.map((s) => `${s.day}:${s.placeId}`),
    customExpenses: customExpenses.map((e) => `${e.label}:${Math.trunc(e.costSatang)}:${e.basis}`),
    totalCostSatang,
  });

  const snapshotHash = crypto
    .createHash('sha256')
    .update(canonicalPayload)
    .digest('hex')
    .slice(0, 16);

  return {
    dayPlans,
    lineItems,
    totalCostSatang,
    perPersonAvgSatang,
    budgetLimitSatang,
    remainingSatang,
    isWithinBudget,
    routeFeasible,
    warnings: allWarnings,
    snapshotHash,
  };
}

async function startServer() {
  const app = express();

  // Configurable CORS for Vercel frontend -> Railway backend deployments
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.length === 0 || allowedOrigins.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '256kb' }));

  const visionRateLimiter = createRateLimiter({
    max: 20,
    windowMs: 60_000,
    message: 'เรียกใช้วิเคราะห์ภาพบ่อยเกินกำหนด กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
  });
  const ragRateLimiter = createRateLimiter({
    max: 30,
    windowMs: 60_000,
    message: 'ส่งคำถาม AI บ่อยเกินกำหนด กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
  });

  // 1. Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'tiewtamfeel-ai-travel-planner-v2',
      placesCount: VERIFIED_PLACES.length,
      knowledgeCount: KNOWLEDGE_BASE.length,
      geminiConfigured: Boolean(createGeminiClient()),
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Place search by vibe tags, province, query & budget
  app.post('/api/places/search', (req, res) => {
    const province = typeof req.body?.province === 'string' ? req.body.province : 'ทุกจังหวัด';
    const tags: string[] = Array.isArray(req.body?.tags) ? req.body.tags : [];
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().toLowerCase() : '';
    const maxBudgetSatang =
      typeof req.body?.maxBudgetSatang === 'number' && req.body.maxBudgetSatang > 0
        ? Math.trunc(req.body.maxBudgetSatang)
        : null;

    const scored = VERIFIED_PLACES.filter((place) => {
      if (province && province !== 'ทุกจังหวัด' && place.province !== province) {
        return false;
      }
      if (maxBudgetSatang !== null && place.estCostSatang > maxBudgetSatang) {
        return false;
      }
      if (query) {
        const hay = `${place.nameTh} ${place.nameEn} ${place.province} ${place.moodSummary} ${place.description} ${place.vibeTags.join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
      .map((place) => {
        const matchedTags = tags.filter((t) => place.vibeTags.includes(t));
        const matchScore =
          tags.length === 0 ? 100 : Math.round((matchedTags.length / tags.length) * 100);
        return {
          ...place,
          matchedTags,
          matchScore,
        };
      })
      .filter((p) => (tags.length === 0 ? true : p.matchedTags.length > 0))
      .sort((a, b) => b.matchScore - a.matchScore || a.estCostSatang - b.estCostSatang);

    res.json({
      count: scored.length,
      places: scored,
      disclaimer: 'ราคาทุกตัวเป็นค่าประมาณการอ้างอิง โปรดตรวจสอบราคาและเวลาเปิด-ปิดก่อนเดินทาง',
    });
  });

  // 3. Vision analysis (ephemeral in-memory processing via Gemini Vision + real instant place matching)
  app.post('/api/vision', visionRateLimiter, express.json({ limit: '4mb' }), async (req, res) => {
    const consentAccepted = Boolean(req.body?.consentAccepted);
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase() : '';
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

    if (!consentAccepted) {
      res.status(400).json({
        error: 'กรุณายืนยันความยินยอมในการส่งภาพเพื่อวิเคราะห์ฟีลท่องเที่ยว (นโยบาย PDPA ไม่จัดเก็บภาพถาวร)',
      });
      return;
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mimeType) || !imageBase64) {
      res.status(400).json({
        error: 'รองรับเฉพาะไฟล์ภาพ JPEG, PNG หรือ WebP เท่านั้น กรุณาเลือกไฟล์ภาพใหม่อีกครั้ง',
      });
      return;
    }

    if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      res.status(413).json({
        error: 'ขนาดข้อมูลภาพหลังเข้ารหัสใหญ่เกินกำหนด กรุณาเลือกภาพที่เล็กลง',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในไฟล์ .env หรือ .env.local จึงไม่สามารถวิเคราะห์ภาพผ่าน Gemini Vision ได้',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'คุณคือผู้เชี่ยวชาญด้านการท่องเที่ยวไทย ทำหน้าที่วิเคราะห์ภาพถ่ายที่ผู้ใช้อัปโหลด (ไม่ว่าจะเป็นภาพในไทยหรือต่างประเทศ) เพื่อระบุสิ่งที่เห็นในภาพ โทนบรรยากาศ แท็กฟีลท่องเที่ยวที่ตรงที่สุด จังหวัดในไทยที่ให้ฟีลใกล้เคียงที่สุด และแนะนำสถานที่จริงในประเทศไทย 3 แห่งที่มีบรรยากาศใกล้เคียงกับภาพนี้ ตอบเป็นภาษาไทยที่เป็นธรรมชาติและแม่นยำ',
        input: [
          {
            type: 'image',
            mime_type: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
            data: imageBase64,
          },
          {
            type: 'text',
            text: `วิเคราะห์ภาพนี้และตอบเป็น JSON ตามโครงสร้างที่กำหนด:
1. detectedScene: บอกสั้นๆ ว่าในภาพคือสถานที่หรือบรรยากาศอะไร (ภาษาไทย 1 ประโยค)
2. moodSummary: สรุปฟีลและจุดเด่นของภาพที่เหมาะกับการวางแผนเที่ยวไทย (ภาษาไทย 1-2 ประโยค)
3. suggestedTags: เลือก 2-4 แท็กจากรายการนี้เท่านั้น: ${VIBE_TAGS.join(', ')}
4. suggestedProvince: เลือก 1 จังหวัดในไทยที่ให้ฟีลเข้ากับภาพมากที่สุดจากรายการนี้เท่านั้น: ${PROVINCES.filter(
              (p) => p !== 'ทุกจังหวัด'
            ).join(', ')}
5. aiRecommendedPlaces: แนะนำสถานที่จริงในประเทศไทย 3 แห่งที่มีฟีลใกล้เคียงกับภาพนี้มากที่สุด (ระบุ nameTh, province, reason สั้นๆ)`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedScene: {
                type: 'string',
                description: 'สิ่งที่เห็นในภาพแบบกระชับ 1 ประโยค',
              },
              moodSummary: {
                type: 'string',
                description: 'คำอธิบายฟีลและบรรยากาศของภาพเป็นภาษาไทย 1-2 ประโยค',
              },
              suggestedTags: {
                type: 'array',
                items: { type: 'string' },
                description: 'แท็กฟีลท่องเที่ยวที่ตรงกับภาพมากที่สุด 2-4 แท็กจากรายการที่กำหนด',
              },
              suggestedProvince: {
                type: 'string',
                description: 'จังหวัดในไทยที่เข้ากับบรรยากาศภาพมากที่สุด 1 จังหวัดจากรายการที่กำหนด',
              },
              aiRecommendedPlaces: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    nameTh: { type: 'string' },
                    province: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['nameTh', 'province', 'reason'],
                },
                description: 'สถานที่ท่องเที่ยวไทยจริง 3 แห่งที่มีฟีลใกล้เคียงกับภาพ',
              },
            },
            required: [
              'detectedScene',
              'moodSummary',
              'suggestedTags',
              'suggestedProvince',
              'aiRecommendedPlaces',
            ],
          },
        },
      });

      const rawText = (interaction.output_text ?? '{}')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '');

      let parsed: {
        detectedScene?: string;
        moodSummary?: string;
        suggestedTags?: string[];
        suggestedProvince?: string;
        aiRecommendedPlaces?: { nameTh: string; province: string; reason: string }[];
      } = {};

      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {};
      }

      const validTags = (parsed.suggestedTags || []).filter((t) => VIBE_TAGS.includes(t));
      const finalTags = validTags.length > 0 ? validTags : [VIBE_TAGS[0], VIBE_TAGS[2]];
      const validProvince = PROVINCES.includes(parsed.suggestedProvince || '')
        ? parsed.suggestedProvince!
        : 'ทุกจังหวัด';

      // Rank verified places immediately so photo search ALWAYS delivers concrete plannable matches
      const matchedPlaces = VERIFIED_PLACES.map((place) => {
        const matchedTags = finalTags.filter((t) => place.vibeTags.includes(t));
        const tagRatio = finalTags.length > 0 ? matchedTags.length / finalTags.length : 0;
        const provinceBonus = validProvince !== 'ทุกจังหวัด' && place.province === validProvince ? 30 : 0;
        const matchScore = Math.min(99, Math.max(35, Math.round(tagRatio * 70 + provinceBonus)));
        return {
          ...place,
          matchedTags,
          matchScore,
        };
      })
        .sort((a, b) => b.matchScore - a.matchScore || a.estCostSatang - b.estCostSatang)
        .slice(0, 4);

      res.json({
        detectedScene:
          parsed.detectedScene || 'ภาพบรรยากาศการท่องเที่ยวที่มีโทนสีและอารมณ์ชัดเจน',
        moodSummary:
          parsed.moodSummary ||
          'วิเคราะห์บรรยากาศจากภาพสำเร็จ พร้อมจับคู่สถานที่ท่องเที่ยวไทยที่ตรงฟีลให้แล้วด้านล่าง',
        suggestedTags: finalTags,
        suggestedProvince: validProvince,
        aiRecommendedPlaces: Array.isArray(parsed.aiRecommendedPlaces)
          ? parsed.aiRecommendedPlaces.slice(0, 3)
          : [],
        matchedPlaces,
        privacyNotice:
          'ภาพถูกประมวลผลด้วยโมเดล Gemini Flash Lite แบบประหยัดโควตาในหน่วยความจำชั่วคราว และลบทิ้งทันที',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Hybrid Grounded RAG + Free-Tier Gemini Flash Lite LLM Fallback Q&A
  app.post('/api/rag', ragRateLimiter, async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const provinceFilter = typeof req.body?.province === 'string' ? req.body.province : 'ทุกจังหวัด';

    if (!question) {
      res.status(400).json({ error: 'กรุณาพิมพ์คำถามเกี่ยวกับการท่องเที่ยวไทย' });
      return;
    }

    const ai = createGeminiClient();
    const qLower = question.toLowerCase();

    // Retrieve top 3 verified knowledge chunks from local RAG catalog (require genuine place/province relevance)
    const genericTags = new Set(['งบประมาณ', 'ราคา', 'อนุมัติ', 'คาเฟ่', 'อาหาร', 'ทะเล', 'ภูเขา', 'ธรรมชาติ']);
    const rankedChunks = KNOWLEDGE_BASE.map((chunk) => {
      let score = 0;
      let specificMatch = false;

      if (provinceFilter !== 'ทุกจังหวัด' && chunk.province === provinceFilter) {
        score += 4;
        specificMatch = true;
      }
      if (chunk.province !== 'ทุกจังหวัด' && qLower.includes(chunk.province.toLowerCase())) {
        score += 6;
        specificMatch = true;
      }
      for (const tag of chunk.tags) {
        const tLower = tag.toLowerCase();
        if (qLower.includes(tLower)) {
          if (genericTags.has(tLower)) {
            score += 2;
          } else {
            score += 6;
            specificMatch = true;
          }
        }
      }
      if (
        chunk.id === 'kb-budget-policy' &&
        (qLower.includes('สตางค์') || qLower.includes('อนุมัติแผน') || qLower.includes('จองโรงแรม'))
      ) {
        score += 8;
        specificMatch = true;
      }
      return { chunk, score, specificMatch };
    })
      .filter((item) => item.specificMatch && item.score >= 5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (!ai) {
      const fallbackSources = rankedChunks.map(({ chunk }) => ({
        id: chunk.id,
        title: chunk.title,
        province: chunk.province,
        sourceName: chunk.sourceName,
        sourceUrl: chunk.sourceUrl,
        verifiedAt: chunk.verifiedAt,
      }));
      res.status(503).json({
        error:
          'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในไฟล์ .env หรือ .env.local จึงไม่สามารถเรียกใช้ Gemini LLM ได้',
        sources: fallbackSources,
      });
      return;
    }

    // Mode A: Verified Local RAG Grounded Answer (using free-tier-friendly gemini-3.5-flash-lite)
    if (rankedChunks.length > 0) {
      const sources = rankedChunks.map(({ chunk }) => ({
        id: chunk.id,
        title: chunk.title,
        province: chunk.province,
        sourceName: chunk.sourceName,
        sourceUrl: chunk.sourceUrl,
        verifiedAt: chunk.verifiedAt,
      }));

      try {
        const contextText = rankedChunks
          .map(
            ({ chunk }, i) =>
              `[แหล่งที่ ${i + 1}: ${chunk.title} | ที่มา: ${chunk.sourceName} | ตรวจเมื่อ: ${chunk.verifiedAt}]\n${chunk.contentTh}`
          )
          .join('\n\n');

        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          store: false,
          system_instruction:
            'คุณคือผู้ช่วยวางแผนท่องเที่ยวไทย "เที่ยวตามฟีล" ตอบคำถามเป็นภาษาไทยที่อ่านง่าย ชัดเจน โดยอ้างอิงข้อมูลจากเอกสารที่ให้มาเป็นหลักพร้อมระบุ [แหล่งที่ 1], [แหล่งที่ 2] และหากคำถามมีรายละเอียดเพิ่มเติมที่อยู่นอกเอกสาร ให้ช่วยอธิบายคำแนะนำทั่วไปเพิ่มเติมได้อย่างชัดเจนโดยระบุว่าเป็นข้อมูลเสริมจาก AI และย้ำว่าราคาเป็นค่าประมาณการ',
          input: `คำถามของผู้เดินทาง: ${question}\n\nเอกสารอ้างอิงที่ผ่านการตรวจสอบ:\n${contextText}`,
        });

        const answer =
          interaction.output_text?.trim() ||
          'ไม่สามารถสรุปคำตอบจากเอกสารอ้างอิงได้ในขณะนี้ กรุณาตรวจสอบข้อมูลจากแหล่งอ้างอิงด้านล่าง';

        res.json({
          answer,
          grounded: true,
          abstained: false,
          usedLlmFallback: false,
          sourceMode: 'verified_rag',
          sources,
        });
        return;
      } catch (err) {
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({ error: formatted.message, sources });
        return;
      }
    }

    // Mode B: No local RAG match -> Fast Free-Tier Gemini Flash Lite LLM (no search quota burn)
    try {
      const promptWithProvince =
        provinceFilter !== 'ทุกจังหวัด'
          ? `บริบทจังหวัดที่สนใจ: ${provinceFilter}\nคำถามของผู้เดินทาง: ${question}`
          : `คำถามของผู้เดินทาง: ${question}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'คุณคือผู้ช่วยท่องเที่ยวอัจฉริยะ "เที่ยวตามฟีล" คำถามนี้ไม่มีอยู่ในฐานความรู้ RAG ภายในของแอป กรุณาตอบคำถามผู้เดินทางเป็นภาษาไทยอย่างครบถ้วน กระชับ อ่านง่าย แบ่งข้อย่อยชัดเจน พร้อมช่วงราคาประมาณการ เวลาเปิด-ปิด หรือวิธีเดินทางที่นำไปใช้จริงได้ และระบุตอนท้ายสั้นๆ ว่าเป็นคำตอบจาก Gemini Flash Lite AI (ควรตรวจสอบราคาและเวลาเปิด-ปิดล่าสุดก่อนเดินทาง)',
        input: promptWithProvince,
      });

      const answerText = interaction.output_text?.trim() || '';

      res.json({
        answer:
          answerText ||
          'ไม่สามารถสร้างคำตอบจาก Gemini AI ได้ในขณะนี้ กรุณาลองพิมพ์คำถามใหม่อีกครั้ง',
        grounded: false,
        abstained: false,
        usedLlmFallback: true,
        sourceMode: 'gemini_llm',
        sources: [],
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, sources: [] });
    }
  });

  // 5. Plan & Route Feasibility endpoint (/api/trips/plan)
  app.post('/api/trips/plan', (req, res) => {
    const parsed = parseTripInput(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const result = computeTripBudgetAndFeasibility(parsed.data);
    res.json(result);
  });

  // 6. Budget & Route Feasibility Engine endpoint (/api/budget) — exact integer satang + route guard
  app.post('/api/budget', (req, res) => {
    const parsed = parseTripInput(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    if (parsed.data.stops.length === 0) {
      res.status(400).json({ error: 'กรุณาเพิ่มสถานที่อย่างน้อย 1 แห่งก่อนตรวจสอบงบประมาณ' });
      return;
    }

    const result = computeTripBudgetAndFeasibility(parsed.data);

    if (!result.routeFeasible) {
      res.status(422).json({
        ...result,
        error: `ปฏิเสธการตรวจสอบเส้นทาง: พบสถานที่อยู่ต่างจังหวัดในวันเดียวกันหรือระยะทางเกินกำหนด (${result.warnings[0]}) — กรุณากด "จัดแยกวันตามจังหวัดอัตโนมัติ" หรือย้ายวันก่อนอนุมัติแผน`,
      });
      return;
    }

    if (!result.isWithinBudget) {
      res.status(422).json({
        ...result,
        error: `ยอดรวมเกินงบประมาณ ${(Math.abs(result.remainingSatang) / 100).toLocaleString(
          'th-TH',
          { minimumFractionDigits: 2 }
        )} บาท (${Math.abs(result.remainingSatang).toLocaleString()} สตางค์) — ระบบไม่อนุญาตให้อนุมัติแผนเกินงบ`,
      });
      return;
    }

    res.json(result);
  });

  // 7. Human-in-the-loop Trip Approval endpoint (/api/approve)
  app.post('/api/approve', (req, res) => {
    const tripTitle =
      typeof req.body?.tripTitle === 'string' && req.body.tripTitle.trim()
        ? req.body.tripTitle.trim().slice(0, MAX_TITLE_LENGTH)
        : 'ทริปเที่ยวตามฟีล';
    const versionNo = Math.max(1, Math.trunc(Number(req.body?.versionNo) || 1));
    const expectedHash = typeof req.body?.snapshotHash === 'string' ? req.body.snapshotHash : '';
    const disclaimerAccepted = Boolean(req.body?.disclaimerAccepted);

    if (!disclaimerAccepted) {
      res.status(400).json({
        error: 'กรุณากดยืนยันรับทราบว่าโครงการไม่ใช่ระบบจองหรือชำระเงิน และราคาเป็นค่าประมาณการ',
      });
      return;
    }

    const parsed = parseTripInput(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    if (parsed.data.stops.length === 0) {
      res.status(400).json({ error: 'ไม่สามารถอนุมัติแผนว่างได้ กรุณาเพิ่มสถานที่อย่างน้อย 1 แห่ง' });
      return;
    }

    const verified = computeTripBudgetAndFeasibility(parsed.data);

    if (!verified.routeFeasible) {
      res.status(422).json({
        error: `ปฏิเสธการอนุมัติ (Route Feasibility Guard): ไม่สามารถอนุมัติแผนที่มีสถานที่ต่างจังหวัดหรือเดินทางเกินกำหนดในวันเดียวกันได้ — กรุณาแยกจังหวัดไปคนละวันก่อนอนุมัติ`,
        ...verified,
      });
      return;
    }

    if (!verified.isWithinBudget) {
      res.status(422).json({
        error: 'ปฏิเสธการอนุมัติ (KPI 100% Budget Guard): ยอดรวมค่าใช้จ่ายเกินงบประมาณที่กำหนด',
        ...verified,
      });
      return;
    }

    if (!expectedHash || expectedHash !== verified.snapshotHash) {
      res.status(409).json({
        error:
          'ปฏิเสธการอนุมัติ (409 Conflict · KPI Version Guard): แผนมีการเปลี่ยนแปลงหลังการตรวจงบครั้งล่าสุด กรุณากดตรวจงบของรุ่นปัจจุบันใหม่อีกครั้ง',
        currentSnapshotHash: verified.snapshotHash,
      });
      return;
    }

    res.json({
      approvalId: `APV-${Date.now().toString(36).toUpperCase()}`,
      tripTitle,
      versionNo,
      approvedAt: new Date().toISOString(),
      status: 'APPROVED',
      disclaimer:
        'สรุปแผนการเดินทางนี้ผ่านการตรวจสอบเส้นทางและงบประมาณเรียบร้อยแล้ว ไม่ใช่ใบจองหรือหลักฐานการชำระเงิน ราคาทุกตัวเป็นค่าประมาณการ โปรดตรวจสอบอีกครั้งก่อนเดินทาง',
      ...verified,
    });
  });

  // Explicit 404 JSON for any unknown API route (must be before Vite / SPA fallback)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'ไม่พบ API endpoint ที่ร้องขอ' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TiewTamFeel server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
