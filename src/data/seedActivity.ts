import {
  ActivityRecord,
  CapturedTransaction,
  PaymentCheckInput,
  PersonalSafetyProfile,
} from '../types/upi';
import { assessPaymentRisk, assessShieldSenseRisk } from '../services/riskEngine';
export { SIMULATED_RECEIVER_REGISTRY } from './receivers';

export const DEFAULT_PERSONAL_PROFILE: PersonalSafetyProfile = {
  typicalMin: 200,
  typicalMax: 5000,
  typicalDailyTxns: 4,
  usualStartHour: 7,
  usualEndHour: 22,
  familiarReceivers: [
    'freshmart.groceries@okicici',
    'anjali.sharma@oksbi',
    'metro.utilities@hdfcbank',
  ],
};

export interface DemoPaymentPreset {
  id: 'fake_refund' | 'urgent_stranger' | 'normal_merchant';
  label: string;
  description: string;
  input: PaymentCheckInput;
}

export const DEMO_PAYMENT_PRESETS: DemoPaymentPreset[] = [
  {
    id: 'fake_refund',
    label: 'Fake refund example',
    description: '₹12,500 · Unexpected refund request',
    input: {
      amount: 12500,
      receiverId: 'refund.desk99@okaxis',
      paymentType: 'person_to_person',
      description: 'Asked to pay/approve to unlock a pending order refund',
      timeOfDay: '23:15',
      isNewReceiver: true,
      isUrgent: true,
      hasRepeatedPayments: false,
      isUnusuallyLarge: true,
      unexpectedContact: true,
      contextCategory: 'refund_or_cashback',
    },
  },
  {
    id: 'urgent_stranger',
    label: 'Urgent unknown request',
    description: '₹18,000 · Pressured KYC warning',
    input: {
      amount: 18000,
      receiverId: 'quickserve.support@okaxis',
      paymentType: 'person_to_person',
      description: 'Caller warned account KYC will expire tonight',
      timeOfDay: '21:40',
      isNewReceiver: true,
      isUrgent: true,
      hasRepeatedPayments: true,
      isUnusuallyLarge: true,
      unexpectedContact: true,
      contextCategory: 'kyc_or_verification',
    },
  },
  {
    id: 'normal_merchant',
    label: 'Routine grocery payment',
    description: '₹680 · Familiar local store',
    input: {
      amount: 680,
      receiverId: 'freshmart.groceries@okicici',
      paymentType: 'merchant',
      description: 'Weekly groceries at local store',
      timeOfDay: '18:15',
      isNewReceiver: false,
      isUrgent: false,
      hasRepeatedPayments: false,
      isUnusuallyLarge: false,
      unexpectedContact: false,
      contextCategory: 'none',
    },
  },
];

// Build initial realistic multi-app captured transaction records (using today's local date so Today's Spending & Received summaries reflect real math!)
const now = new Date();
const todayIso = (hoursAgo: number) =>
  new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString();
const daysAgoIso = (days: number, hour: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  d.setHours(hour, 25, 0, 0);
  return d.toISOString();
};

export const SEED_CAPTURED_TRANSACTIONS: CapturedTransaction[] = [
  {
    id: 'TXN-9012',
    appSource: 'GPay',
    direction: 'sent',
    amount: 680,
    counterparty: 'FreshMart Groceries (freshmart.groceries@okicici)',
    status: 'success',
    timestamp: todayIso(2),
    referenceId: '432918475612',
    rawNotificationText:
      'Google Pay: You paid ₹680.00 to FreshMart Groceries (freshmart.groceries@okicici). UPI Ref: 432918475612.',
    confidence: 'high',
    needsConfirmation: false,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Groceries',
    dedupKey: 'ref:432918475612',
  },
  {
    id: 'TXN-9011',
    appSource: 'SuperMoney',
    direction: 'received',
    amount: 1200,
    counterparty: 'Anjali Sharma (anjali.sharma@oksbi)',
    status: 'success',
    timestamp: todayIso(4),
    referenceId: '432919002311',
    rawNotificationText:
      'super.money: Received ₹1,200 from Anjali Sharma (anjali.sharma@oksbi). Ref No 432919002311.',
    confidence: 'high',
    needsConfirmation: false,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Incoming Transfer',
    dedupKey: 'ref:432919002311',
  },
  {
    id: 'TXN-9010',
    appSource: 'PhonePe',
    direction: 'sent',
    amount: 450,
    counterparty: 'City Metro Recharge',
    status: 'success',
    timestamp: todayIso(5),
    referenceId: '432910884421',
    rawNotificationText:
      'PhonePe: Paid Rs. 450 to City Metro Recharge via UPI. UTR: 432910884421.',
    confidence: 'medium',
    needsConfirmation: true,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Transit',
    dedupKey: 'ref:432910884421',
  },
  {
    id: 'TXN-9009',
    appSource: 'Paytm',
    direction: 'sent',
    amount: 2490,
    counterparty: 'Metro Electricity BillDesk (metro.utilities@hdfcbank)',
    status: 'success',
    timestamp: daysAgoIso(1, 18),
    referenceId: '432811940284',
    rawNotificationText:
      'Paytm: Paid ₹2,490 to Metro Electricity BillDesk. Ref 432811940284.',
    confidence: 'high',
    needsConfirmation: false,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Utilities',
    dedupKey: 'ref:432811940284',
  },
  {
    id: 'TXN-9008',
    appSource: 'SuperMoney',
    direction: 'sent',
    amount: 320,
    counterparty: 'Chai Point Express',
    status: 'success',
    timestamp: daysAgoIso(2, 11),
    referenceId: '432755129012',
    confidence: 'high',
    needsConfirmation: false,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Food & Dining',
    dedupKey: 'ref:432755129012',
  },
  {
    id: 'TXN-9007',
    appSource: 'GPay',
    direction: 'received',
    amount: 3500,
    counterparty: 'Rohan Verma (rohan.verma@okaxis)',
    status: 'success',
    timestamp: daysAgoIso(3, 15),
    referenceId: '432699201445',
    confidence: 'high',
    needsConfirmation: false,
    userCorrected: false,
    isDemoSeed: true,
    category: 'Incoming Transfer',
    dedupKey: 'ref:432699201445',
  },
];

// Build seeded safety assessments
const seedPayment1: PaymentCheckInput = DEMO_PAYMENT_PRESETS[0].input;
const seedResult1 = assessPaymentRisk(seedPayment1, DEFAULT_PERSONAL_PROFILE);

const seedShieldSenseInput = {
  situationText:
    'Caller claimed to be courier support and asked me to scan a QR code and enter UPI PIN to receive ₹2,400 refund.',
  receiverId: 'prize.claim.upi@ybl',
  amount: 2400,
  answers: {
    ss_refund_prize: 'yes' as const,
    ss_pin_receive: 'yes' as const,
    ss_qr_receive: 'yes' as const,
    ss_unexpected_collect: 'no' as const,
    ss_impersonation: 'yes' as const,
    ss_remote_access: 'no' as const,
    ss_urgency: 'yes' as const,
    ss_investment_link: 'no' as const,
    ss_unfamiliar: 'yes' as const,
    ss_independent_verify: 'no' as const,
  },
};
const seedResult2 = assessShieldSenseRisk(seedShieldSenseInput, DEFAULT_PERSONAL_PROFILE);

const seedPayment3: PaymentCheckInput = {
  amount: 7500,
  receiverId: 'courier.desk@okaxis',
  paymentType: 'person_to_person',
  description: 'Customs clearance fee requested via SMS link',
  timeOfDay: '16:40',
  isNewReceiver: true,
  isUrgent: false,
  hasRepeatedPayments: false,
  isUnusuallyLarge: true,
  unexpectedContact: true,
  contextCategory: 'none',
};
const seedResult3 = assessPaymentRisk(seedPayment3, DEFAULT_PERSONAL_PROFILE);

const seedPayment4: PaymentCheckInput = DEMO_PAYMENT_PRESETS[2].input;
const seedResult4 = assessPaymentRisk(seedPayment4, DEFAULT_PERSONAL_PROFILE);

export const SEED_ACTIVITY_RECORDS: ActivityRecord[] = [
  {
    id: 'CHK-2041',
    createdAt: todayIso(1),
    dateLabel: 'Today',
    source: 'payment_check',
    amount: seedPayment1.amount,
    receiverId: seedPayment1.receiverId,
    tier: seedResult1.tier,
    statusLabel: seedResult1.statusLabel,
    simulatedScore: seedResult1.simulatedScore,
    shortReason: 'Suspicious refund scenario with urgent unfamiliar request',
    reviewStatus: 'Needs Review',
    isDemoSeed: true,
    paymentInput: seedPayment1,
    result: seedResult1,
  },
  {
    id: 'SHD-2040',
    createdAt: daysAgoIso(1, 19),
    dateLabel: 'Yesterday',
    source: 'shieldsense',
    amount: seedShieldSenseInput.amount,
    receiverId: seedShieldSenseInput.receiverId,
    tier: seedResult2.tier,
    statusLabel: seedResult2.statusLabel,
    simulatedScore: seedResult2.simulatedScore,
    shortReason: 'QR-code & UPI PIN trap detected in courier refund call',
    reviewStatus: 'Needs Review',
    isDemoSeed: true,
    shieldSenseInput: seedShieldSenseInput,
    result: seedResult2,
  },
  {
    id: 'CHK-2039',
    createdAt: daysAgoIso(2, 16),
    dateLabel: '2 days ago',
    source: 'payment_check',
    amount: seedPayment3.amount,
    receiverId: seedPayment3.receiverId,
    tier: seedResult3.tier,
    statusLabel: seedResult3.statusLabel,
    simulatedScore: seedResult3.simulatedScore,
    shortReason: 'Unfamiliar recipient after unexpected SMS contact',
    reviewStatus: 'Reviewed',
    isDemoSeed: true,
    paymentInput: seedPayment3,
    result: seedResult3,
  },
  {
    id: 'CHK-2038',
    createdAt: daysAgoIso(3, 18),
    dateLabel: '3 days ago',
    source: 'payment_check',
    amount: seedPayment4.amount,
    receiverId: seedPayment4.receiverId,
    tier: seedResult4.tier,
    statusLabel: seedResult4.statusLabel,
    simulatedScore: seedResult4.simulatedScore,
    shortReason: 'Routine amount to familiar demo merchant',
    reviewStatus: 'Reviewed',
    isDemoSeed: true,
    paymentInput: seedPayment4,
    result: seedResult4,
  },
];
