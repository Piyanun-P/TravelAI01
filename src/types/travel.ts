import type { VerifiedPlace } from '../data/thailandCatalog';

export interface DayStop {
  day: number;
  placeId: string;
}

export interface CustomExpense {
  id: string;
  label: string;
  costSatang: number;
  basis: 'PER_PERSON' | 'PER_GROUP';
}

export interface RouteSegment {
  fromId: string;
  toId: string;
  distanceKm: number;
  estDriveMin: number;
  crossProvince: boolean;
}

export interface DayPlanEvaluation {
  day: number;
  places: VerifiedPlace[];
  segments: RouteSegment[];
  totalDriveMin: number;
  totalActivityMin: number;
  warnings: string[];
  feasible: boolean;
}

export interface BudgetLineItem {
  id: string;
  label: string;
  category: 'place' | 'custom';
  basis: 'PER_PERSON' | 'PER_GROUP';
  unitSatang: number;
  lineTotalSatang: number;
  sourceNote: string;
  day?: number;
}

export interface PlanEvaluation {
  dayPlans: DayPlanEvaluation[];
  lineItems: BudgetLineItem[];
  totalCostSatang: number;
  perPersonAvgSatang: number;
  budgetLimitSatang: number;
  remainingSatang: number;
  isWithinBudget: boolean;
  routeFeasible: boolean;
  warnings: string[];
  snapshotHash: string;
}

export interface ApprovedTripRecord extends PlanEvaluation {
  approvalId: string;
  tripTitle: string;
  versionNo: number;
  days: number;
  travelers: number;
  approvedAt: string;
  status: 'APPROVED';
  disclaimer: string;
}

export interface VisionAiRecommendation {
  nameTh: string;
  province: string;
  reason: string;
}

export interface VisionMatchedPlace extends VerifiedPlace {
  matchedTags: string[];
  matchScore: number;
}

export interface VisionAnalysisResult {
  detectedScene: string;
  moodSummary: string;
  suggestedTags: string[];
  suggestedProvince: string;
  aiRecommendedPlaces: VisionAiRecommendation[];
  matchedPlaces: VisionMatchedPlace[];
  privacyNotice: string;
}

export interface RagSource {
  id: string;
  title: string;
  province: string;
  sourceName: string;
  sourceUrl: string;
  verifiedAt: string;
}

export interface RagTurn {
  id: string;
  question: string;
  answer?: string;
  error?: string;
  grounded: boolean;
  abstained: boolean;
  usedLlmFallback?: boolean;
  sourceMode?: 'verified_rag' | 'gemini_llm_web' | 'gemini_llm';
  sources: RagSource[];
  createdAt: string;
}

export function formatBahtFromSatang(satang: number): string {
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(satang / 100);
}

export function formatWholeBahtFromSatang(satang: number): string {
  return new Intl.NumberFormat('th-TH', {
    maximumFractionDigits: 0,
  }).format(Math.round(satang / 100));
}
