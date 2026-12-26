import { useState } from 'react';
import {
  Trash2,
  Plus,
  Car,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Compass,
  ArrowRight,
  Sparkles,
  BookmarkCheck,
} from 'lucide-react';
import {
  formatWholeBahtFromSatang,
  type CustomExpense,
  type DayStop,
  type PlanEvaluation,
} from '../types/travel';
import {
  TRIP_PRESETS,
  getSuggestedPackingItems,
  type TripPreset,
} from '../data/vibeMeta';
import { ThailandMap } from './ThailandMap';

const BUDGET_PRESETS = [3000, 5000, 10000, 15000, 30000];

interface PlannerWorkspaceProps {
  tripTitle: string;
  onTripTitleChange: (title: string) => void;
  days: number;
  onDaysChange: (days: number) => void;
  travelers: number;
  onTravelersChange: (travelers: number) => void;
  budgetLimitBaht: number;
  onBudgetLimitChange: (baht: number) => void;
  stops: DayStop[];
  onRemoveStop: (day: number, placeId: string) => void;
  onMoveStopDay: (fromDay: number, toDay: number, placeId: string) => void;
  onAutoOrganizeByProvince: () => void;
  customExpenses: CustomExpense[];
  onAddCustomExpense: (expense: Omit<CustomExpense, 'id'>) => void;
  onRemoveCustomExpense: (id: string) => void;
  onApplyPreset: (preset: TripPreset) => void;
  workflowStatus: 'DRAFT' | 'BUDGET_OK' | 'APPROVED';
  evaluation: PlanEvaluation | null;
  isEvaluating: boolean;
  guardFeedback: { type: 'info' | 'success' | 'error'; message: string } | null;
  onSaveTrip: () => Promise<void>;
  onGoToExplore: () => void;
  onGoToApproved: () => void;
}

export function PlannerWorkspace({
  tripTitle,
  onTripTitleChange,
  days,
  onDaysChange,
  travelers,
  onTravelersChange,
  budgetLimitBaht,
  onBudgetLimitChange,
  stops,
  onRemoveStop,
  onMoveStopDay,
  onAutoOrganizeByProvince,
  customExpenses,
  onAddCustomExpense,
  onRemoveCustomExpense,
  onApplyPreset,
  workflowStatus,
  evaluation,
  isEvaluating,
  guardFeedback,
  onSaveTrip,
  onGoToExplore,
  onGoToApproved,
}: PlannerWorkspaceProps) {
  const [expLabel, setExpLabel] = useState('');
  const [expBaht, setExpBaht] = useState('');
  const [expBasis, setExpBasis] = useState<'PER_PERSON' | 'PER_GROUP'>('PER_GROUP');
  const [saving, setSaving] = useState(false);
  const [mapDay, setMapDay] = useState<number | 'all'>('all');
  const [checkedPacking, setCheckedPacking] = useState<Record<string, boolean>>({});

  const tripVibeTags = Array.from(
    new Set((evaluation?.dayPlans ?? []).flatMap((d) => d.places.flatMap((p) => p.vibeTags)))
  );
  const packingItems = getSuggestedPackingItems(tripVibeTags);
  const packedCount = packingItems.filter((item) => checkedPacking[item.id]).length;

  const budgetLimitSatang = Math.round(budgetLimitBaht * 100);
  const totalCostSatang = evaluation?.totalCostSatang ?? 0;
  const remainingSatang = budgetLimitSatang - totalCostSatang;
  const isOverBudget = totalCostSatang > budgetLimitSatang;
  const isRouteBlocked = Boolean(evaluation && !evaluation.routeFeasible);
  const suggestedBudgetBaht = Math.ceil(totalCostSatang / 100 / 500) * 500;
  const usagePct =
    budgetLimitSatang > 0
      ? Math.min(100, Math.round((totalCostSatang / budgetLimitSatang) * 100))
      : totalCostSatang > 0
      ? 100
      : 0;

  const budgetMood = isOverBudget
    ? {
        emoji: '😅',
        text: `เกินงบอยู่ ฿${formatWholeBahtFromSatang(Math.abs(remainingSatang))}`,
        pill: 'bg-[#FCEBEC] text-[#7D2830] border-[#EDB8BD]',
      }
    : usagePct >= 85
    ? {
        emoji: '🙂',
        text: 'ใกล้เต็มงบแล้ว กำลังพอดีเลย',
        pill: 'bg-[#FDF3D1] text-[#4A3F20] border-[#F3E0A4]',
      }
    : {
        emoji: '😄',
        text: `เหลืออีก ฿${formatWholeBahtFromSatang(remainingSatang)} ชิลๆ เลย`,
        pill: 'bg-[#E4F1EC] text-[#265245] border-[#BDDCD0]',
      };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(expBaht);
    if (!expLabel.trim() || Number.isNaN(parsed) || parsed < 0) return;
    onAddCustomExpense({
      label: expLabel.trim(),
      costSatang: Math.round(parsed * 100),
      basis: expBasis,
    });
    setExpLabel('');
    setExpBaht('');
  };

  const handleSaveClick = async () => {
    setSaving(true);
    try {
      await onSaveTrip();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Compact Header & Trip Controls */}
      <section className="glass-surface rounded-[32px] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#C46E6E]">แผนการเดินทางของคุณ</p>
            <h1 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#2F2F2F]">
              จัดทริปให้ลงตัวในที่เดียว
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TRIP_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setMapDay('all');
                  onApplyPreset(preset);
                }}
                className="btn-pop px-3 py-1.5 rounded-full bg-[#FAF6F5] hover:bg-[#F9E3E3] border border-[#EFE6E4] text-xs font-medium text-[#2F2F2F] whitespace-nowrap"
              >
                <span aria-hidden="true">{preset.emoji}</span> {preset.title}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 pt-2 border-t border-[#F0EAE8]">
          <div className="lg:col-span-5">
            <label htmlFor="trip-title-input" className="block text-xs font-medium text-[#5C5C5C] mb-1.5">
              ชื่อทริป
            </label>
            <input
              id="trip-title-input"
              type="text"
              value={tripTitle}
              onChange={(e) => onTripTitleChange(e.target.value)}
              placeholder="เช่น เชียงใหม่ชิลๆ 2 วัน"
              className="w-full min-h-[44px] px-4 py-2 text-sm font-medium text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#F3C6C6] focus:bg-white transition-colors"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="trip-days-select" className="block text-xs font-medium text-[#5C5C5C] mb-1.5">
              จำนวนวัน
            </label>
            <select
              id="trip-days-select"
              value={days}
              onChange={(e) => onDaysChange(Number(e.target.value))}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-medium text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#F3C6C6]"
            >
              {Array.from({ length: 14 }, (_, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {idx + 1} วัน
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="trip-travelers-input" className="block text-xs font-medium text-[#5C5C5C] mb-1.5">
              จำนวนคน
            </label>
            <div className="flex items-center gap-1.5 bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl p-1">
              <button
                type="button"
                onClick={() => onTravelersChange(Math.max(1, travelers - 1))}
                aria-label="ลดจำนวนคน"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#F9E3E3] text-[#2F2F2F] font-semibold transition-colors shrink-0"
              >
                −
              </button>
              <span className="flex-1 text-center text-sm font-semibold tabular-nums">
                {travelers}
              </span>
              <button
                type="button"
                onClick={() => onTravelersChange(Math.min(20, travelers + 1))}
                aria-label="เพิ่มจำนวนคน"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#F9E3E3] text-[#2F2F2F] font-semibold transition-colors shrink-0"
              >
                +
              </button>
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="trip-budget-input" className="block text-xs font-medium text-[#5C5C5C] mb-1.5">
              งบประมาณ (บาท)
            </label>
            <input
              id="trip-budget-input"
              type="number"
              min={0}
              max={10000000}
              step={500}
              value={budgetLimitBaht}
              onChange={(e) =>
                onBudgetLimitChange(Math.max(0, Math.min(10000000, Number(e.target.value) || 0)))
              }
              className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold tabular-nums text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#F3C6C6] focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Route Map + Daily Itinerary + Expenses */}
        <div className="lg:col-span-8 space-y-5">
          {/* Interactive Route Map */}
          {stops.length > 0 && evaluation && (
            <section className="editorial-card-sky rounded-[28px] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#2F2F2F]">
                  🗺️ แผนที่เส้นทาง
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMapDay('all')}
                    className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                      mapDay === 'all'
                        ? 'bg-[#2F2F2F] text-white'
                        : 'bg-white/85 text-[#5C5C5C] hover:bg-white'
                    }`}
                  >
                    ทุกวัน
                  </button>
                  {evaluation.dayPlans
                    .filter((d) => d.places.length > 0)
                    .map((d) => (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => setMapDay(d.day)}
                        className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                          mapDay === d.day
                            ? 'bg-[#F3C6C6] text-[#2F2F2F]'
                            : 'bg-white/85 text-[#5C5C5C] hover:bg-white'
                        }`}
                      >
                        วันที่ {d.day}
                      </button>
                    ))}
                </div>
              </div>
              <ThailandMap
                mode="route"
                dayPlans={evaluation.dayPlans}
                selectedDay={mapDay}
                heightClass="h-[280px]"
              />
            </section>
          )}

          {/* Single Smart Route Conflict Card with 1-click Auto Fix */}
          {isRouteBlocked && (
            <section className="editorial-card-blush rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#A43942] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#2F2F2F]">
                    มีสถานที่อยู่คนละจังหวัดในวันเดียวกัน
                  </h3>
                  <p className="text-xs text-[#5C5C5C] mt-0.5">
                    กดปุ่มเดียวให้เราแยกวันตามจังหวัดให้ลงตัวได้เลย ไม่ต้องย้ายเองทีละที่
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onAutoOrganizeByProvince}
                className="btn-pop min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2F2F2F] rounded-full whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F8DC88]" />
                <span>จัดวันให้อัตโนมัติ</span>
              </button>
            </section>
          )}

          {/* Day-by-Day Itinerary */}
          {stops.length === 0 ? (
            <div className="glass-surface rounded-[28px] p-10 text-center space-y-3">
              <Compass className="w-8 h-8 text-[#C46E6E] mx-auto" />
              <h2 className="text-base font-semibold text-[#2F2F2F]">ยังไม่มีสถานที่ในแผน</h2>
              <p className="text-sm text-[#5C5C5C] max-w-sm mx-auto">
                เลือกจากทริปแนะนำด้านบน หรือกลับไปสำรวจสถานที่ตามฟีลได้เลย
              </p>
              <button
                type="button"
                onClick={onGoToExplore}
                className="btn-pop inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2F2F2F] rounded-full"
              >
                <span>ไปหน้าสำรวจ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {(evaluation?.dayPlans ?? []).map((dayPlan) => (
                <section
                  key={dayPlan.day}
                  className="glass-surface rounded-[28px] overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-[#FAF6F5] border-b border-[#EFE6E4] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-[#2F2F2F]">
                        วันที่ {dayPlan.day}
                      </span>
                      <span className="text-xs text-[#737373] tabular-nums">
                        {dayPlan.places.length} จุดหมาย
                        {dayPlan.totalDriveMin > 0 ? ` · ขับรถ ~${dayPlan.totalDriveMin} นาที` : ''}
                      </span>
                    </div>
                    {dayPlan.places.length > 0 && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          dayPlan.feasible
                            ? 'bg-[#E4F1EC] text-[#265245]'
                            : 'bg-[#FCEBEC] text-[#7D2830]'
                        }`}
                      >
                        {dayPlan.feasible ? 'เส้นทางโอเค' : 'ข้ามจังหวัด'}
                      </span>
                    )}
                  </div>

                  {dayPlan.places.length === 0 ? (
                    <div className="px-5 py-5 text-xs text-[#737373] flex items-center justify-between">
                      <span>วันนี้ยังว่างอยู่</span>
                      <button
                        type="button"
                        onClick={onGoToExplore}
                        className="font-semibold text-[#2F2F2F] hover:underline"
                      >
                        + เพิ่มสถานที่
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F2ECEA]">
                      {dayPlan.places.map((place, idx) => {
                        const segment = idx > 0 ? dayPlan.segments[idx - 1] : null;
                        const placeTotalSatang =
                          place.costBasis === 'PER_PERSON'
                            ? place.estCostSatang * travelers
                            : place.estCostSatang;

                        return (
                          <div key={`${dayPlan.day}-${place.id}`} className="px-5 py-4">
                            {segment && (
                              <div className="mb-3 pb-2.5 border-b border-dashed border-[#E6D8D6] flex items-center gap-2 text-xs text-[#737373] tabular-nums">
                                <Car className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {segment.distanceKm} กม. · ประมาณ {segment.estDriveMin} นาที
                                  {segment.crossProvince ? ' (ข้ามจังหวัด)' : ''}
                                </span>
                              </div>
                            )}

                            <div className="flex items-start gap-3.5">
                              <img
                                src={place.imageUrl}
                                alt={place.nameTh}
                                referrerPolicy="no-referrer"
                                className="w-18 h-16 rounded-2xl object-cover shrink-0 bg-[#FAF6F5]"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[#C46E6E]">
                                      {place.province}
                                    </div>
                                    <h3 className="text-sm font-semibold text-[#2F2F2F] leading-snug truncate">
                                      {place.nameTh}
                                    </h3>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className="text-sm font-bold text-[#2F2F2F] tabular-nums">
                                      ฿{formatWholeBahtFromSatang(placeTotalSatang)}
                                    </div>
                                    <div className="text-[11px] text-[#737373]">
                                      {place.costBasis === 'PER_PERSON'
                                        ? `${travelers} คน`
                                        : 'เหมา'}
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#737373]">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    <span>{place.openingHoursText.split(' ')[0]}</span>
                                  </span>

                                  <div className="flex items-center gap-1.5">
                                    <select
                                      aria-label={`ย้าย ${place.nameTh} ไปวันอื่น`}
                                      value={dayPlan.day}
                                      onChange={(e) =>
                                        onMoveStopDay(
                                          dayPlan.day,
                                          Number(e.target.value),
                                          place.id
                                        )
                                      }
                                      className="px-2.5 py-1 text-xs font-medium bg-[#FAF6F5] border border-[#EFE6E4] rounded-full text-[#2F2F2F]"
                                    >
                                      {Array.from({ length: 14 }, (_, i) => (
                                        <option key={i + 1} value={i + 1}>
                                          วันที่ {i + 1}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveStop(dayPlan.day, place.id)}
                                      aria-label={`ลบ ${place.nameTh}`}
                                      className="p-1.5 text-[#737373] hover:text-[#C84B55] rounded-full hover:bg-[#FCEBEC] transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* Custom Expenses */}
          <section className="glass-surface rounded-[28px] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#2F2F2F]">
              ค่าใช้จ่ายอื่นๆ (ที่พัก · เดินทาง)
            </h2>

            {customExpenses.length > 0 && (
              <div className="divide-y divide-[#F2ECEA] border border-[#EFE6E4] rounded-2xl overflow-hidden">
                {customExpenses.map((exp) => {
                  const totalSatang =
                    exp.basis === 'PER_PERSON' ? exp.costSatang * travelers : exp.costSatang;
                  return (
                    <div
                      key={exp.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-sm bg-white"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#2F2F2F] truncate">{exp.label}</div>
                        <div className="text-[11px] text-[#737373]">
                          {exp.basis === 'PER_PERSON' ? `ต่อคน × ${travelers}` : 'เหมาทั้งทริป'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-[#2F2F2F] tabular-nums">
                          ฿{formatWholeBahtFromSatang(totalSatang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomExpense(exp.id)}
                          aria-label={`ลบ ${exp.label}`}
                          className="p-1.5 text-[#737373] hover:text-[#C84B55] rounded-full"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form
              onSubmit={handleAddExpenseSubmit}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2"
            >
              <input
                type="text"
                value={expLabel}
                onChange={(e) => setExpLabel(e.target.value)}
                placeholder="เช่น ค่าที่พัก หรือ ค่าน้ำมัน"
                className="sm:col-span-5 min-h-[42px] px-3.5 py-2 text-xs sm:text-sm text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-full focus:outline-none focus:ring-2 focus:ring-[#F3C6C6] focus:bg-white"
              />
              <input
                type="number"
                min={0}
                step="10"
                value={expBaht}
                onChange={(e) => setExpBaht(e.target.value)}
                placeholder="บาท"
                className="sm:col-span-2 min-h-[42px] px-3.5 py-2 text-xs sm:text-sm tabular-nums text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-full focus:outline-none focus:ring-2 focus:ring-[#F3C6C6] focus:bg-white"
              />
              <select
                aria-label="ฐานการคำนวณค่าใช้จ่าย"
                value={expBasis}
                onChange={(e) => setExpBasis(e.target.value as 'PER_PERSON' | 'PER_GROUP')}
                className="sm:col-span-3 min-h-[42px] px-3 py-2 text-xs font-medium text-[#2F2F2F] bg-[#FAF6F5] border border-[#EFE6E4] rounded-full focus:outline-none focus:ring-2 focus:ring-[#F3C6C6]"
              >
                <option value="PER_GROUP">เหมาทั้งทริป</option>
                <option value="PER_PERSON">คิดต่อคน</option>
              </select>
              <button
                type="submit"
                className="btn-pop sm:col-span-2 min-h-[42px] inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#2F2F2F] bg-[#FDF3D1] hover:bg-[#F8DC88] border border-[#F3E0A4] rounded-full whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่ม</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right: Clean Sticky Budget Summary & 1-Click Save */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="glass-surface rounded-[32px] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#2F2F2F]">สรุปงบประมาณ</h2>
              {isEvaluating && <Loader2 className="w-4 h-4 text-[#737373] animate-spin" />}
            </div>

            <div>
              <div className="text-3xl font-bold tracking-tight text-[#2F2F2F] tabular-nums">
                ฿{formatWholeBahtFromSatang(totalCostSatang)}
              </div>
              <div className="mt-1 text-xs text-[#737373] tabular-nums">
                เฉลี่ยคนละ ฿{formatWholeBahtFromSatang(evaluation?.perPersonAvgSatang ?? 0)} · จากงบ ฿
                {budgetLimitBaht.toLocaleString()}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="w-full h-2.5 bg-[#F2ECEA] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverBudget
                      ? 'bg-[#C84B55]'
                      : usagePct >= 85
                      ? 'bg-[#E5B84B]'
                      : 'bg-[#3B7A67]'
                  }`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>

              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${budgetMood.pill}`}
              >
                <span aria-hidden="true">{budgetMood.emoji}</span>
                <span>{budgetMood.text}</span>
              </div>
            </div>

            {/* Quick Budget Chips */}
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onBudgetLimitChange(preset)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors tabular-nums ${
                    budgetLimitBaht === preset
                      ? 'bg-[#2F2F2F] text-white border-[#2F2F2F]'
                      : 'bg-white text-[#5C5C5C] border-[#EFE6E4] hover:bg-[#FAF6F5]'
                  }`}
                >
                  ฿{preset.toLocaleString()}
                </button>
              ))}
            </div>

            {/* 1-Click Smart Fix when Over Budget */}
            {isOverBudget && suggestedBudgetBaht > budgetLimitBaht && (
              <button
                type="button"
                onClick={() => onBudgetLimitChange(suggestedBudgetBaht)}
                className="btn-pop w-full py-2.5 px-4 rounded-full bg-[#FDF3D1] hover:bg-[#F8DC88] border border-[#F3E0A4] text-xs font-semibold text-[#4A3F20]"
              >
                ✨ ปรับงบให้พอดี (฿{suggestedBudgetBaht.toLocaleString()})
              </button>
            )}

            {/* Clean Single Feedback Banner */}
            {guardFeedback && (
              <div
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-medium leading-relaxed ${
                  guardFeedback.type === 'error'
                    ? 'bg-[#FCEBEC] text-[#7D2830]'
                    : guardFeedback.type === 'success'
                    ? 'bg-[#E4F1EC] text-[#265245]'
                    : 'bg-[#DCEEF4] text-[#2F2F2F]'
                }`}
              >
                {guardFeedback.message}
              </div>
            )}

            {/* ONE Primary Save Button */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={
                  isRouteBlocked
                    ? onAutoOrganizeByProvince
                    : workflowStatus === 'APPROVED'
                    ? onGoToApproved
                    : handleSaveClick
                }
                disabled={saving || stops.length === 0}
                className="btn-pop w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2F2F2F] hover:bg-[#444444] disabled:opacity-45 rounded-full shadow-sm"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRouteBlocked ? (
                  <Sparkles className="w-4 h-4 text-[#F8DC88]" />
                ) : workflowStatus === 'APPROVED' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#D1E8DF]" />
                ) : (
                  <BookmarkCheck className="w-4 h-4 text-[#F3C6C6]" />
                )}
                <span>
                  {isRouteBlocked
                    ? 'จัดวันให้อัตโนมัติก่อนบันทึก'
                    : workflowStatus === 'APPROVED'
                    ? 'บันทึกแล้ว — ดูทริปของฉัน'
                    : 'บันทึกทริป'}
                </span>
              </button>

              {workflowStatus === 'APPROVED' && (
                <button
                  type="button"
                  onClick={onGoToApproved}
                  className="w-full py-1.5 text-xs font-semibold text-[#3B7A67] hover:underline"
                >
                  เปิดดูการ์ดทริปของคุณ →
                </button>
              )}

              <p className="text-[11px] text-[#737373] text-center leading-relaxed">
                ราคาเป็นค่าประมาณการเพื่อวางแผน ไม่มีการจองหรือตัดเงิน
              </p>
            </div>
          </div>

          {/* Compact Auto Packing Checklist */}
          <div className="glass-surface rounded-[28px] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#2F2F2F]">
                🎒 เช็กลิสต์จัดกระเป๋า
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-[#FDF3D1] text-[11px] font-semibold text-[#4A3F20] tabular-nums">
                {packedCount}/{packingItems.length}
              </span>
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {packingItems.map((item) => {
                const checked = Boolean(checkedPacking[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#E4F1EC]/70 text-[#265245] line-through'
                        : 'bg-[#FAF6F5] text-[#2F2F2F] hover:bg-[#F3E9E7]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedPacking((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="w-3.5 h-3.5 accent-[#2F2F2F] rounded"
                    />
                    <span aria-hidden="true">{item.emoji}</span>
                    <span className="flex-1 truncate font-medium">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
