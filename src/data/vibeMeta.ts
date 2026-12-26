import type { DayStop } from '../types/travel';

export const VIBE_EMOJI: Record<string, string> = {
  'ทะเลหมอก': '🌫️',
  'คาเฟ่สโลว์ไลฟ์': '☕',
  'ธรรมชาติเงียบสงบ': '🌿',
  'ทะเลสีมรกต': '🏝️',
  'เมืองเก่าสถาปัตยกรรม': '🏛️',
  'ริมน้ำชมพระอาทิตย์ตก': '🌅',
  'ภูเขานาขั้นบันได': '⛰️',
  'อาหารพื้นถิ่น': '🍜',
  'ศิลปะและวัฒนธรรม': '🎨',
  'ถ่ายรูปฟีลฟิล์ม': '📸',
};

export interface PackingItem {
  id: string;
  label: string;
  emoji: string;
  reason: string;
}

const PACKING_BY_VIBE: Record<string, Omit<PackingItem, 'id'>[]> = {
  'ทะเลสีมรกต': [
    { emoji: '🧴', label: 'ครีมกันแดด & แว่นกันแดด', reason: 'ทะเลสีมรกต' },
    { emoji: '👜', label: 'กระเป๋ากันน้ำ / ซองกันน้ำมือถือ', reason: 'ทะเลสีมรกต' },
    { emoji: '👙', label: 'ชุดว่ายน้ำ & ผ้าเช็ดตัวแห้งไว', reason: 'ทะเลสีมรกต' },
  ],
  'ทะเลหมอก': [
    { emoji: '🧥', label: 'เสื้อกันหนาว / เสื้อคลุมกันลม', reason: 'ทะเลหมอก' },
    { emoji: '👟', label: 'รองเท้าผ้าใบ/เดินป่าพื้นกันลื่น', reason: 'ทะเลหมอก' },
  ],
  'ภูเขานาขั้นบันได': [
    { emoji: '🧢', label: 'หมวกกันแดด & ขวดน้ำพกพา', reason: 'ภูเขานาขั้นบันได' },
    { emoji: '🦟', label: 'สเปรย์กันยุงสำหรับพื้นที่ธรรมชาติ', reason: 'ภูเขานาขั้นบันได' },
  ],
  'ธรรมชาติเงียบสงบ': [
    { emoji: '🦟', label: 'สเปรย์กันยุง & ยาพกพาพื้นฐาน', reason: 'ธรรมชาติเงียบสงบ' },
  ],
  'คาเฟ่สโลว์ไลฟ์': [
    { emoji: '🔋', label: 'พาวเวอร์แบงก์ & สายชาร์จ', reason: 'คาเฟ่สโลว์ไลฟ์' },
  ],
  'ถ่ายรูปฟีลฟิล์ม': [
    { emoji: '📷', label: 'กล้องฟิล์ม / เมมโมรี่การ์ดสำรอง', reason: 'ถ่ายรูปฟีลฟิล์ม' },
  ],
  'เมืองเก่าสถาปัตยกรรม': [
    { emoji: '🩴', label: 'รองเท้าเดินสบาย (เดินเยอะ)', reason: 'เมืองเก่าสถาปัตยกรรม' },
    { emoji: '☂️', label: 'ร่มพับกันแดด/กันฝน', reason: 'เมืองเก่าสถาปัตยกรรม' },
  ],
  'ศิลปะและวัฒนธรรม': [
    { emoji: '🧣', label: 'ชุดสุภาพสำหรับเข้าชมวัด/โบราณสถาน', reason: 'ศิลปะและวัฒนธรรม' },
  ],
  'ริมน้ำชมพระอาทิตย์ตก': [
    { emoji: '🕶️', label: 'แว่นกันแดดช่วงบ่าย & เสื้อคลุมบางๆ', reason: 'ริมน้ำชมพระอาทิตย์ตก' },
  ],
  'อาหารพื้นถิ่น': [
    { emoji: '💵', label: 'เงินสดย่อยสำหรับตลาด/ร้านท้องถิ่น', reason: 'อาหารพื้นถิ่น' },
  ],
};

export function getSuggestedPackingItems(vibeTags: string[]): PackingItem[] {
  const seen = new Set<string>();
  const items: PackingItem[] = [
    { id: 'base-id', emoji: '🪪', label: 'บัตรประชาชน / ใบขับขี่', reason: 'พื้นฐาน' },
    { id: 'base-power', emoji: '🔌', label: 'สายชาร์จมือถือ & อะแดปเตอร์', reason: 'พื้นฐาน' },
  ];
  seen.add(items[0].label);
  seen.add(items[1].label);

  for (const tag of vibeTags) {
    const suggestions = PACKING_BY_VIBE[tag] || [];
    for (const s of suggestions) {
      if (!seen.has(s.label)) {
        seen.add(s.label);
        items.push({
          id: `pack-${tag}-${items.length}`,
          ...s,
        });
      }
    }
  }

  return items;
}

export interface TripPreset {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  days: number;
  travelers: number;
  budgetLimitBaht: number;
  stops: DayStop[];
  customExpenses: {
    label: string;
    costSatang: number;
    basis: 'PER_PERSON' | 'PER_GROUP';
  }[];
}

export const TRIP_PRESETS: TripPreset[] = [
  {
    id: 'preset-chiangmai',
    emoji: '☕',
    title: 'เชียงใหม่สายชิล 2 วัน',
    subtitle: 'แม่กำปอง · บ้านข้างวัด',
    days: 2,
    travelers: 2,
    budgetLimitBaht: 7500,
    stops: [
      { day: 1, placeId: 'cnx-maekampong' },
      { day: 2, placeId: 'cnx-baankangwat' },
    ],
    customExpenses: [
      { label: 'ที่พักโฮมสเตย์ / บูทีคเชียงใหม่ (1 คืน)', costSatang: 240000, basis: 'PER_GROUP' },
      { label: 'เช่ารถขับเที่ยวและค่าน้ำมัน (2 วัน)', costSatang: 180000, basis: 'PER_GROUP' },
    ],
  },
  {
    id: 'preset-krabi',
    emoji: '🏝️',
    title: 'กระบี่ทะเลมรกต 2 วัน',
    subtitle: 'เกาะห้อง · คลองหรูด',
    days: 2,
    travelers: 2,
    budgetLimitBaht: 9500,
    stops: [
      { day: 1, placeId: 'kbi-hong-lagoon' },
      { day: 2, placeId: 'kbi-khlong-root' },
    ],
    customExpenses: [
      { label: 'ที่พักอ่าวนาง / คลองม่วง (1 คืน)', costSatang: 280000, basis: 'PER_GROUP' },
      { label: 'ค่าอาหารทะเลและรถรับส่งท้องถิ่น', costSatang: 120000, basis: 'PER_GROUP' },
    ],
  },
  {
    id: 'preset-bangkok',
    emoji: '🌅',
    title: 'กรุงเทพฯ เมืองเก่า 1 วัน',
    subtitle: 'ตลาดน้อย · ท่าเตียนชมวัดอรุณฯ',
    days: 1,
    travelers: 2,
    budgetLimitBaht: 2500,
    stops: [
      { day: 1, placeId: 'bkk-talat-noi' },
      { day: 1, placeId: 'bkk-tha-tien-arun' },
    ],
    customExpenses: [
      { label: 'ค่า MRT & เรือด่วนเจ้าพระยา', costSatang: 20000, basis: 'PER_GROUP' },
    ],
  },
  {
    id: 'preset-nan',
    emoji: '⛰️',
    title: 'น่านหมอก & นาขั้นบันได 2 วัน',
    subtitle: 'วัดภูมินทร์ · สะปันปัว',
    days: 2,
    travelers: 2,
    budgetLimitBaht: 8000,
    stops: [
      { day: 1, placeId: 'nan-phumin-temple' },
      { day: 2, placeId: 'nan-sapan-pua' },
    ],
    customExpenses: [
      { label: 'ที่พักวิวภูเขาสะปัน (1 คืน)', costSatang: 260000, basis: 'PER_GROUP' },
      { label: 'เช่ารถขับขึ้นถนนลอยฟ้า 1256', costSatang: 200000, basis: 'PER_GROUP' },
    ],
  },
];
