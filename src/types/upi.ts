export type NavTab = 'protect' | 'activity' | 'safety' | 'settings';

export type RiskTier = 'low' | 'moderate' | 'high';

export type AssessmentSource =
  | 'payment_check'
  | 'shieldsense'
  | 'message_check'
  | 'qr_check';

export type PaymentChannelType = 'person_to_person' | 'merchant';

export type PaymentContextCategory =
  | 'none'
  | 'refund_or_cashback'
  | 'prize_or_lottery'
  | 'unexpected_collect'
  | 'job_or_task'
  | 'investment_return'
  | 'kyc_or_verification'
  | 'urgent_support';

export type AnswerChoice = 'yes' | 'no' | 'unsure';

export type PaymentAppSource =
  | 'GPay'
  | 'SuperMoney'
  | 'PhonePe'
  | 'Paytm'
  | 'BHIM / Generic UPI'
  | 'Manual Entry';

export type TransactionDirection = 'sent' | 'received';
export type TransactionStatus = 'success' | 'pending' | 'failed';
export type ParsingConfidence = 'high' | 'medium' | 'low';

export interface CapturedTransaction {
  id: string;
  appSource: PaymentAppSource;
  direction: TransactionDirection;
  amount: number;
  counterparty: string;
  status: TransactionStatus;
  timestamp: string; // ISO string
  referenceId: string; // UTR / UPI Ref if extracted
  rawNotificationText?: string;
  confidence: ParsingConfidence;
  needsConfirmation: boolean;
  userCorrected: boolean;
  isDemoSeed?: boolean;
  category: string;
  notes?: string;
  dedupKey: string;
}

export interface NotificationParseResult {
  success: boolean;
  error?: string;
  transaction?: Omit<CapturedTransaction, 'id'>;
  extractedFieldsCount: number;
  warnings: string[];
}

export interface PaymentCheckInput {
  amount: number;
  receiverId: string;
  paymentType: PaymentChannelType;
  description: string;
  timeOfDay: string; // HH:MM
  isNewReceiver: boolean;
  isUrgent: boolean;
  hasRepeatedPayments: boolean;
  isUnusuallyLarge: boolean;
  unexpectedContact: boolean;
  contextCategory: PaymentContextCategory;
}

export interface ShieldSenseInput {
  situationText: string;
  receiverId: string;
  amount: number | null;
  answers: Record<string, AnswerChoice>;
}

export type MessageSource = 'SMS' | 'WhatsApp' | 'Email' | 'Other';

export interface MessageIndicator {
  id: string;
  category: 'urgency' | 'impersonation' | 'url' | 'credential_trap' | 'financial_lure';
  title: string;
  matchedText: string;
  explanation: string;
  importance: 'High' | 'Moderate';
}

export interface MessageAnalysisResult {
  source: MessageSource;
  tier: RiskTier;
  statusLabel: 'Low Risk Signals' | 'Moderate Risk Signals' | 'High Risk Signals';
  simulatedScore: number;
  summary: string;
  detectedUrls: { url: string; suspicious: boolean; reason: string }[];
  indicators: MessageIndicator[];
  recommendations: string[];
  disclaimer: string;
}

export interface QrParsedUpiDetails {
  isUpiUri: boolean;
  payeeAddress?: string; // pa
  payeeName?: string; // pn
  amount?: number; // am
  currency?: string; // cu
  transactionNote?: string; // tn
  merchantCode?: string; // mc
  transactionRef?: string; // tr
}

export interface QrAnalysisResult {
  rawPayload: string;
  kind: 'upi_payment' | 'web_url' | 'other_text';
  tier: RiskTier;
  statusLabel: 'Low Risk Signals' | 'Moderate Risk Signals' | 'High Risk Signals';
  simulatedScore: number;
  summary: string;
  upiDetails?: QrParsedUpiDetails;
  urlAssessment?: {
    url: string;
    isHttpOnly: boolean;
    isShortener: boolean;
    suspiciousPatterns: string[];
  };
  warnings: string[];
  recommendations: string[];
  disclaimer: string;
}

export interface PersonalSafetyProfile {
  typicalMin: number;
  typicalMax: number;
  typicalDailyTxns: number;
  usualStartHour: number;
  usualEndHour: number;
  familiarReceivers: string[];
}

export interface RiskFactor {
  id: string;
  indicator: string;
  explanation: string;
  importance: 'High' | 'Moderate' | 'Low';
  suggestedAction: string;
}

export interface RiskDimensionSummary {
  key: 'context' | 'behavior' | 'receiver' | 'scam_signals';
  label: string;
  score: number;
  maxScore: number;
  summary: string;
}

export interface SafetyChecklistItem {
  id: string;
  label: string;
  detail: string;
  relevantTo: string[];
}

export interface AssessmentResult {
  tier: RiskTier;
  statusLabel: 'Low Risk Signals' | 'Moderate Risk Signals' | 'High Risk Signals';
  primaryMessage: string;
  secondaryMessage: string;
  simulatedScore: number;
  source: AssessmentSource;
  confidenceLevel: 'High' | 'Moderate' | 'Limited';
  dataQualityNotes: string[];
  detectedScamPatterns: string[];
  factors: RiskFactor[];
  recommendedActions: string[];
  thingsToAvoid: string[];
  dimensions: RiskDimensionSummary[];
  checklistItems: SafetyChecklistItem[];
  receiverNotice: string | null;
  disclaimer: string;
}

export interface WhatIfAssumptions {
  receiverVerified: boolean;
  typicalAmount: boolean;
  urgencyRemoved: boolean;
  noScamContext: boolean;
  normalFrequency: boolean;
}

export type ReviewStatus = 'Needs Review' | 'Reviewed';

export interface ActivityRecord {
  id: string;
  createdAt: string;
  dateLabel: string;
  source: AssessmentSource;
  amount: number | null;
  receiverId: string;
  tier: RiskTier;
  statusLabel: 'Low Risk Signals' | 'Moderate Risk Signals' | 'High Risk Signals';
  simulatedScore: number;
  shortReason: string;
  reviewStatus: ReviewStatus;
  isDemoSeed?: boolean;
  paymentInput?: PaymentCheckInput;
  shieldSenseInput?: ShieldSenseInput;
  messageText?: string;
  qrPayload?: string;
  result: AssessmentResult;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserSettings {
  theme: ThemePreference;
  showNumericScore: boolean;
  showDemoShortcuts: boolean;
  compactActivityView: boolean;
  safetyReminders: boolean;
  notificationTrackingEnabled: boolean;
  retentionDays: 30 | 90 | 365 | 0; // 0 = keep indefinitely
  language: 'English (India)';
}

export interface ScamGuide {
  id: string;
  title: string;
  category: string;
  severityHint: string;
  shortSummary: string;
  howItWorks: string;
  warningSigns: string[];
  whatScammersSay: string[];
  whatNeverToDo: string[];
  howToVerifySafely: string[];
  ifAlreadyPaid: string[];
}

export interface RedFlagQuizItem {
  id: string;
  scenarioTitle: string;
  messagePrompt: string;
  options: { id: string; label: string; isCorrect: boolean; feedback: string }[];
}

export interface SimulatedReceiverRecord {
  id: string;
  label: string;
  isFamiliar: boolean;
  simulatedReports: number;
  note: string;
}
