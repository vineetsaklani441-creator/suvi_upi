import { SIMULATED_RECEIVER_REGISTRY } from '../data/receivers';
import {
  AnswerChoice,
  AssessmentResult,
  PaymentCheckInput,
  PersonalSafetyProfile,
  RiskDimensionSummary,
  RiskFactor,
  RiskTier,
  SafetyChecklistItem,
  ShieldSenseInput,
  WhatIfAssumptions,
} from '../types/upi';

/**
 * Centralized heuristic configuration for UPI Shield MVP.
 * Weights and thresholds are transparent rule-based simulation parameters
 * intended to be replaced or augmented when a calibrated ML backend is connected.
 */
export const RISK_CONFIG = {
  thresholds: {
    high: 60,
    moderate: 30,
  },
  defaultBaseline: {
    typicalMin: 200,
    typicalMax: 5000,
    usualStartHour: 7,
    usualEndHour: 22,
  },
  paymentWeights: {
    highAmountMultiplier: 5,
    elevatedAmountMultiplier: 3,
    highAmount: 18,
    elevatedAmount: 12,
    aboveTypicalAmount: 7,
    unusuallyLargeSelfReported: 8,
    newReceiver: 14,
    urgentRequest: 16,
    repeatedPayments: 9,
    unexpectedContact: 12,
    lateNightHour: 8,
    highRiskContext: 22,
    simulatedReceiverReports: 16,
    suspiciousHandlePattern: 10,
  },
  shieldSenseWeights: {
    refundOrCashback: 18,
    prizeOrLottery: 18,
    qrToReceive: 22,
    pinToReceive: 24,
    remoteAccess: 24,
    impersonation: 18,
    urgencyPressure: 14,
    unexpectedCollect: 16,
    investmentGuaranteed: 18,
    unverifiedLink: 14,
    unfamiliarReceiver: 10,
    notIndependentlyVerified: 8,
  },
} as const;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function classifyTier(score: number): {
  tier: RiskTier;
  statusLabel: AssessmentResult['statusLabel'];
} {
  if (score >= RISK_CONFIG.thresholds.high) {
    return { tier: 'high', statusLabel: 'High Risk Signals' };
  }
  if (score >= RISK_CONFIG.thresholds.moderate) {
    return { tier: 'moderate', statusLabel: 'Moderate Risk Signals' };
  }
  return { tier: 'low', statusLabel: 'Low Risk Signals' };
}

function getTierMessages(tier: RiskTier): {
  primaryMessage: string;
  secondaryMessage: string;
} {
  if (tier === 'high') {
    return {
      primaryMessage: 'Pause before sending this payment.',
      secondaryMessage:
        'Multiple high-risk warning signals were detected. Do not enter your UPI PIN or approve requests until you verify independently.',
    };
  }
  if (tier === 'moderate') {
    return {
      primaryMessage: 'Verify a few details before proceeding.',
      secondaryMessage:
        'Some caution indicators are present. Confirm the recipient and reason through an independent, trusted channel.',
    };
  }
  return {
    primaryMessage: 'No major warning signs were identified in this assessment.',
    secondaryMessage:
      'A low-risk simulated assessment does not guarantee safety. Always verify the recipient name and amount inside your payment app.',
  };
}

const STANDARD_DISCLAIMER =
  'Simulated heuristic assessment based on the details you entered. UPI Shield does not connect to live bank systems, NPCI networks, or a trained fraud detection model.';

function buildChecklist(
  tags: Set<string>,
  hasAmountOrReceiver: boolean
): SafetyChecklistItem[] {
  const items: SafetyChecklistItem[] = [
    {
      id: 'chk_independent_verify',
      label: 'I independently verified the recipient',
      detail:
        'Confirm via an established phone number or official app—never a number given in the same chat or SMS.',
      relevantTo: ['all'],
    },
    {
      id: 'chk_pin_rule',
      label: 'I understand a UPI PIN is only to send money, never to receive it',
      detail:
        'Refunds, cashbacks, and prizes never require entering your UPI PIN or paying a small "verification" rupee.',
      relevantTo: ['refund', 'pin', 'prize', 'all'],
    },
  ];

  if (tags.has('impersonation') || tags.has('urgency') || tags.has('kyc')) {
    items.push({
      id: 'chk_official_channel',
      label: 'I contacted the official organization through a trusted channel',
      detail:
        'Use the customer care number printed on your bank card or inside the official merchant app.',
      relevantTo: ['impersonation', 'urgency', 'kyc'],
    });
  }

  if (tags.has('remote_access')) {
    items.push({
      id: 'chk_no_remote_app',
      label: 'I did not install remote-access or screen-sharing software',
      detail:
        'Uninstall or close AnyDesk, TeamViewer, QuickSupport, or screen sharing before opening any payment app.',
      relevantTo: ['remote_access'],
    });
  }

  if (tags.has('collect')) {
    items.push({
      id: 'chk_collect_reviewed',
      label: 'I reviewed the collect request carefully and confirmed it is not an unexpected debit',
      detail:
        'Collect requests pull money from your account once approved—decline any request you did not expect.',
      relevantTo: ['collect'],
    });
  }

  if (tags.has('qr')) {
    items.push({
      id: 'chk_no_qr_receive',
      label: 'I did not scan a QR code sent to "receive" money',
      detail:
        'Scanning a QR code in a UPI app initiates an outgoing payment from your account.',
      relevantTo: ['qr'],
    });
  }

  items.push({
    id: 'chk_no_otp_pin',
    label: 'I did not share my OTP, UPI PIN, or card details with anyone',
    detail:
      'Keep confidential credentials strictly private regardless of urgency.',
    relevantTo: ['all'],
  });

  if (hasAmountOrReceiver && items.length < 5) {
    items.push({
      id: 'chk_calm_decision',
      label: 'I am not acting under artificial time pressure or threats',
      detail:
        'Take a few minutes to double-check before authorizing any irreversible UPI transfer.',
      relevantTo: ['all'],
    });
  }

  return items;
}

export function assessPaymentRisk(
  input: PaymentCheckInput,
  profile?: PersonalSafetyProfile
): AssessmentResult {
  const factors: RiskFactor[] = [];
  const detectedScamPatterns: string[] = [];
  const tags = new Set<string>();
  const dataQualityNotes: string[] = [];

  const typicalMax = profile?.typicalMax ?? RISK_CONFIG.defaultBaseline.typicalMax;
  const startHour = profile?.usualStartHour ?? RISK_CONFIG.defaultBaseline.usualStartHour;
  const endHour = profile?.usualEndHour ?? RISK_CONFIG.defaultBaseline.usualEndHour;
  const familiarSet = new Set(
    (profile?.familiarReceivers || []).map((r) => r.trim().toLowerCase())
  );

  let contextScore = 0;
  let behaviorScore = 0;
  let receiverScore = 0;
  let scamSignalScore = 0;

  // 1. Receiver evaluation (0-25)
  const trimmedReceiver = input.receiverId.trim().toLowerCase();
  const isUserFamiliar = Boolean(trimmedReceiver && familiarSet.has(trimmedReceiver));
  const registryMatch = SIMULATED_RECEIVER_REGISTRY.find(
    (r) => r.id.toLowerCase() === trimmedReceiver
  );
  let receiverNotice: string | null = null;

  if (!trimmedReceiver) {
    dataQualityNotes.push('Receiver UPI ID was not provided; receiver registry check skipped.');
  }

  if (isUserFamiliar) {
    receiverNotice = `Personal Safety Profile: "${input.receiverId}" is in your trusted familiar receivers list.`;
  } else if (registryMatch) {
    if (registryMatch.simulatedReports > 0) {
      receiverScore += Math.min(25, RISK_CONFIG.paymentWeights.simulatedReceiverReports + 6);
      receiverNotice = `Simulated demo registry note: "${registryMatch.id}" has ${registryMatch.simulatedReports} demo warning reports (${registryMatch.note}).`;
      factors.push({
        id: 'f_sim_registry',
        indicator: 'Simulated receiver warning record',
        explanation: `In the UPI Shield demo dataset, ${registryMatch.id} is associated with ${registryMatch.simulatedReports} simulated scam reports.`,
        importance: 'High',
        suggestedAction:
          'Do not pay this ID based on chat or phone instructions; verify through an official channel.',
      });
    } else if (registryMatch.isFamiliar) {
      receiverNotice = `Simulated demo registry note: "${registryMatch.id}" appears in your demo familiar contacts (${registryMatch.label}).`;
    }
  } else if (trimmedReceiver) {
    if (/refund|prize|cashback|kyc|support|help|claim|reward|verify|customs/.test(trimmedReceiver)) {
      receiverScore += RISK_CONFIG.paymentWeights.suspiciousHandlePattern;
      factors.push({
        id: 'f_handle_pattern',
        indicator: 'Receiver ID resembles support or reward wording',
        explanation:
          'The UPI ID contains words like refund, support, prize, or verify—a pattern frequently used in impersonation handles.',
        importance: 'Moderate',
        suggestedAction:
          'Official companies use verified merchant names, not ad-hoc refund or helpdesk handles.',
      });
    }
  }

  if (input.isNewReceiver && !isUserFamiliar) {
    receiverScore += RISK_CONFIG.paymentWeights.newReceiver;
    factors.push({
      id: 'f_new_receiver',
      indicator: 'Unfamiliar receiver',
      explanation:
        'You indicated you have not safely transacted with this recipient before.',
      importance: 'Moderate',
      suggestedAction:
        'Confirm the exact UPI ID and registered account holder name independently.',
    });
  }

  // 2. Behavioral deviation against Personal Safety Profile (0-25)
  const amount = Math.max(0, input.amount || 0);
  if (amount >= typicalMax * RISK_CONFIG.paymentWeights.highAmountMultiplier) {
    behaviorScore += RISK_CONFIG.paymentWeights.highAmount;
    factors.push({
      id: 'f_high_amount',
      indicator: `High payment amount (${formatINR(amount)})`,
      explanation: `This transfer is well above your typical upper threshold of ${formatINR(typicalMax)}, increasing financial exposure.`,
      importance: 'High',
      suggestedAction:
        'Double-check the recipient identity and purpose before sending a large sum.',
    });
  } else if (amount >= typicalMax * RISK_CONFIG.paymentWeights.elevatedAmountMultiplier) {
    behaviorScore += RISK_CONFIG.paymentWeights.elevatedAmount;
    factors.push({
      id: 'f_elevated_amount',
      indicator: `Elevated payment amount (${formatINR(amount)})`,
      explanation: `Exceeds your configured typical range ceiling (${formatINR(typicalMax)}).`,
      importance: 'Moderate',
      suggestedAction: 'Confirm the exact invoice or recipient before approving.',
    });
  } else if (amount > typicalMax || input.isUnusuallyLarge) {
    behaviorScore += input.isUnusuallyLarge
      ? RISK_CONFIG.paymentWeights.unusuallyLargeSelfReported
      : RISK_CONFIG.paymentWeights.aboveTypicalAmount;
    factors.push({
      id: 'f_unusual_amount',
      indicator: 'Unusually large amount for your profile',
      explanation: `Exceeds your typical range ceiling (${formatINR(typicalMax)}).`,
      importance: 'Moderate',
      suggestedAction: 'Take an extra moment to confirm why this amount is requested.',
    });
  }

  if (input.hasRepeatedPayments) {
    behaviorScore += RISK_CONFIG.paymentWeights.repeatedPayments;
    factors.push({
      id: 'f_repeated_payments',
      indicator: 'Repeated recent payments',
      explanation:
        'Making multiple payments in a short span can indicate panic, pressure, or repeated "fee/verification" requests.',
      importance: 'Moderate',
      suggestedAction:
        'Stop sending follow-up payments if someone claims an earlier transfer "failed" or needs "unlocking".',
    });
  }

  const hour = Number((input.timeOfDay || '12:00').split(':')[0]);
  if (Number.isFinite(hour) && (hour > endHour || hour < startHour)) {
    behaviorScore += RISK_CONFIG.paymentWeights.lateNightHour;
    factors.push({
      id: 'f_late_hour',
      indicator: `Outside usual hours (${input.timeOfDay})`,
      explanation: `Occurs outside your configured usual window (${String(startHour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00).`,
      importance: 'Low',
      suggestedAction: 'Wait until normal hours to verify with the person or official support.',
    });
  }

  // 3. Payment context & urgency (0-25)
  if (input.isUrgent) {
    contextScore += RISK_CONFIG.paymentWeights.urgentRequest;
    tags.add('urgency');
    detectedScamPatterns.push('Urgency manipulation');
    factors.push({
      id: 'f_urgency',
      indicator: 'Urgent payment request',
      explanation:
        'Being pressured to pay immediately—such as threats of account suspension, expiring offers, or emergencies—is a primary scam tactic.',
      importance: 'High',
      suggestedAction: 'Slow down. Legitimate organizations do not force instant UPI transfers.',
    });
  }

  if (input.unexpectedContact) {
    contextScore += RISK_CONFIG.paymentWeights.unexpectedContact;
    factors.push({
      id: 'f_unexpected_contact',
      indicator: 'Unexpected contact',
      explanation:
        'The request began with an unsolicited call, SMS, WhatsApp message, or social media link.',
      importance: 'High',
      suggestedAction:
        'Never trust links or payment IDs sent through unsolicited messages.',
    });
  }

  // 4. Contextual scam scenario (0-25)
  switch (input.contextCategory) {
    case 'refund_or_cashback':
      scamSignalScore += RISK_CONFIG.paymentWeights.highRiskContext;
      tags.add('refund');
      detectedScamPatterns.push('Refund scam');
      factors.push({
        id: 'f_ctx_refund',
        indicator: 'Suspicious refund or cashback scenario',
        explanation:
          'You should never have to send money, scan a QR code, or enter a UPI PIN to receive a refund or cashback.',
        importance: 'High',
        suggestedAction:
          'Check your refund status directly inside the official merchant app.',
      });
      break;
    case 'prize_or_lottery':
      scamSignalScore += RISK_CONFIG.paymentWeights.highRiskContext;
      tags.add('prize');
      detectedScamPatterns.push('Prize / lottery bait');
      factors.push({
        id: 'f_ctx_prize',
        indicator: 'Prize, reward, or lottery claim',
        explanation:
          'Asking for a processing fee, tax, or verification transfer before releasing a prize is a common fraud pattern.',
        importance: 'High',
        suggestedAction: 'Do not pay any upfront fee to claim rewards or lucky draws.',
      });
      break;
    case 'unexpected_collect':
      scamSignalScore += RISK_CONFIG.paymentWeights.highRiskContext;
      tags.add('collect');
      detectedScamPatterns.push('Collect-request scam');
      factors.push({
        id: 'f_ctx_collect',
        indicator: 'Unexpected UPI collect request',
        explanation:
          'Approving a collect request sends money out of your account, even if the message says "Credit" or "Refund".',
        importance: 'High',
        suggestedAction: 'Decline the collect request inside your UPI app immediately.',
      });
      break;
    case 'kyc_or_verification':
      scamSignalScore += RISK_CONFIG.paymentWeights.highRiskContext;
      tags.add('kyc');
      tags.add('impersonation');
      detectedScamPatterns.push('Payment verification scam');
      factors.push({
        id: 'f_ctx_kyc',
        indicator: 'Account KYC or payment verification demand',
        explanation:
          'Banks and payment apps never ask you to transfer money to verify KYC, unblock an account, or test a card.',
        importance: 'High',
        suggestedAction:
          'Contact your bank directly using the helpline on the back of your card.',
      });
      break;
    case 'investment_return':
      scamSignalScore += RISK_CONFIG.paymentWeights.highRiskContext;
      detectedScamPatterns.push('Investment scam');
      factors.push({
        id: 'f_ctx_invest',
        indicator: 'High-return investment or task scheme',
        explanation:
          'Requests promising guaranteed quick returns, doubled money, or prepaid task payouts are frequently fraudulent.',
        importance: 'High',
        suggestedAction:
          'Avoid sending funds to personal UPI IDs for investment or task platforms.',
      });
      break;
    case 'job_or_task':
      scamSignalScore += 18;
      detectedScamPatterns.push('Job / prepaid task scam');
      factors.push({
        id: 'f_ctx_job',
        indicator: 'Job offer or registration fee request',
        explanation:
          'Genuine employers do not ask applicants to pay deposits or complete prepaid UPI tasks to unlock salary.',
        importance: 'High',
        suggestedAction: 'Verify the company independently before paying any fee.',
      });
      break;
    case 'urgent_support':
      scamSignalScore += 16;
      tags.add('impersonation');
      detectedScamPatterns.push('Fake customer support scam');
      factors.push({
        id: 'f_ctx_support',
        indicator: 'Unverified customer support request',
        explanation:
          'Fraudsters often post fake helpline numbers on search engines and ask users to pay a token fee or share screens.',
        importance: 'High',
        suggestedAction:
          'Only use support channels inside the official app or website.',
      });
      break;
    case 'none':
      break;
  }

  const dContext = Math.min(25, contextScore);
  const dBehavior = Math.min(25, behaviorScore);
  const dReceiver = Math.min(25, receiverScore);
  const dScam = Math.min(25, scamSignalScore);

  const simulatedScore = Math.min(100, dContext + dBehavior + dReceiver + dScam);
  const { tier, statusLabel } = classifyTier(simulatedScore);
  const { primaryMessage, secondaryMessage } = getTierMessages(tier);

  // RSK-012 Assessment confidence & data quality
  if (!input.description.trim()) {
    dataQualityNotes.push('Payment description was omitted.');
  }
  const confidenceLevel: AssessmentResult['confidenceLevel'] =
    trimmedReceiver && input.description.trim()
      ? 'High'
      : trimmedReceiver || amount > 0
        ? 'Moderate'
        : 'Limited';

  if (dataQualityNotes.length === 0) {
    dataQualityNotes.push('All primary payment and context fields were provided.');
  }

  const dimensions: RiskDimensionSummary[] = [
    {
      key: 'scam_signals',
      label: 'Scam Context Signals',
      score: dScam,
      maxScore: 25,
      summary:
        dScam >= 15
          ? 'Matches known high-risk payment deception patterns.'
          : 'No high-risk scam scenario category selected.',
    },
    {
      key: 'context',
      label: 'Pressure & Contact Context',
      score: dContext,
      maxScore: 25,
      summary:
        dContext >= 12
          ? 'Unsolicited contact or artificial urgency detected.'
          : 'No urgency or unexpected contact pressure reported.',
    },
    {
      key: 'receiver',
      label: 'Receiver Familiarity',
      score: dReceiver,
      maxScore: 25,
      summary:
        dReceiver >= 12
          ? 'Unfamiliar recipient or simulated warning pattern.'
          : 'No adverse receiver familiarity flags noted.',
    },
    {
      key: 'behavior',
      label: 'Amount & Pattern Deviation',
      score: dBehavior,
      maxScore: 25,
      summary:
        dBehavior >= 12
          ? `Amount or timing deviates from your personal baseline (max ${formatINR(typicalMax)}).`
          : 'Amount and timing appear within your baseline.',
    },
  ];

  const recommendedActions: string[] = [];
  const thingsToAvoid: string[] = [];

  if (tier === 'high') {
    recommendedActions.push('Do not send the payment yet.');
  }
  if ((input.isNewReceiver && !isUserFamiliar) || input.unexpectedContact) {
    recommendedActions.push(
      'Verify the request using an independent official contact number or trusted person.'
    );
  }
  if (tags.has('impersonation') || tags.has('kyc')) {
    recommendedActions.push(
      'Contact the bank or organization directly using the official app or card helpline.'
    );
  }
  if (tags.has('collect')) {
    recommendedActions.push(
      'Decline any unexpected UPI collect request inside your payment app.'
    );
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push(
      'Double-check the registered recipient name and exact amount before confirming.'
    );
  }

  thingsToAvoid.push('Never share your UPI PIN, OTP, or banking password.');
  if (tags.has('refund') || tags.has('prize')) {
    thingsToAvoid.push(
      'Do not pay money or enter your UPI PIN to receive a refund, cashback, or prize.'
    );
  }
  thingsToAvoid.push('Avoid scanning QR codes sent by unknown contacts to receive funds.');
  thingsToAvoid.push('Do not install screen-sharing or remote-access apps for payment help.');

  const importanceRank = { High: 0, Moderate: 1, Low: 2 };
  factors.sort((a, b) => importanceRank[a.importance] - importanceRank[b.importance]);

  return {
    tier,
    statusLabel,
    primaryMessage,
    secondaryMessage,
    simulatedScore,
    source: 'payment_check',
    confidenceLevel,
    dataQualityNotes,
    detectedScamPatterns,
    factors,
    recommendedActions,
    thingsToAvoid,
    dimensions,
    checklistItems: buildChecklist(tags, true),
    receiverNotice,
    disclaimer: STANDARD_DISCLAIMER,
  };
}

export interface ShieldSenseQuestionDef {
  id: string;
  stepGroup: 'intent' | 'mechanics' | 'social' | 'verification';
  question: string;
  helperText: string;
  concernChoice: 'yes' | 'no';
  patternLabel: string;
  tag: string;
  weight: number;
  explanation: string;
  action: string;
  condition?: (answers: Record<string, AnswerChoice>) => boolean;
}

export const SHIELDSENSE_QUESTIONS: ShieldSenseQuestionDef[] = [
  {
    id: 'ss_refund_prize',
    stepGroup: 'intent',
    question:
      'Are you paying, scanning, or approving anything to receive a refund, cashback, or prize?',
    helperText: 'Scammers often promise money coming in while tricking you into sending money out.',
    concernChoice: 'yes',
    patternLabel: 'Refund / cashback scam',
    tag: 'refund',
    weight: RISK_CONFIG.shieldSenseWeights.refundOrCashback,
    explanation:
      'Genuine refunds and cashbacks are credited automatically—you never send a payment to receive one.',
    action: 'Stop the transaction and check your order or cashback status inside the official app.',
  },
  {
    id: 'ss_pin_receive',
    stepGroup: 'mechanics',
    question:
      'Did anyone ask you to enter your UPI PIN to "receive" money or complete verification?',
    helperText: 'Entering your UPI PIN authorizes money leaving your bank account.',
    concernChoice: 'yes',
    patternLabel: 'UPI PIN misconception trap',
    tag: 'pin',
    weight: RISK_CONFIG.shieldSenseWeights.pinToReceive,
    explanation:
      'A UPI PIN is strictly for debiting money from your account, never for receiving incoming funds.',
    action: 'Cancel immediately and never enter your UPI PIN when expecting money.',
  },
  {
    id: 'ss_qr_receive',
    stepGroup: 'mechanics',
    question: 'Did someone send you a QR code and ask you to scan it to receive a payment?',
    helperText: 'For example, a buyer on a classifieds site or a delivery caller sending a QR image.',
    concernChoice: 'yes',
    patternLabel: 'QR-code scam',
    tag: 'qr',
    weight: RISK_CONFIG.shieldSenseWeights.qrToReceive,
    explanation:
      'Scanning a QR code initiates an outgoing transfer from your account, not an incoming credit.',
    action: 'Do not scan QR codes sent over WhatsApp, SMS, or email to receive money.',
  },
  {
    id: 'ss_unexpected_collect',
    stepGroup: 'mechanics',
    question: 'Is this an unexpected UPI collect request asking you to tap "Pay" or "Approve"?',
    helperText: 'Collect requests sometimes carry misleading notes like "Claim ₹5,000".',
    concernChoice: 'yes',
    patternLabel: 'Collect-request scam',
    tag: 'collect',
    weight: RISK_CONFIG.shieldSenseWeights.unexpectedCollect,
    explanation:
      'Approving a collect request deducts funds from your account regardless of the text description.',
    action: 'Decline the collect request inside your UPI app.',
  },
  {
    id: 'ss_impersonation',
    stepGroup: 'social',
    question:
      'Is someone claiming to be a bank, police officer, government official, employer, or customer support agent?',
    helperText: 'Includes callers warning about KYC expiry, parcel seizures, or "digital arrest".',
    concernChoice: 'yes',
    patternLabel: 'Impersonation scam',
    tag: 'impersonation',
    weight: RISK_CONFIG.shieldSenseWeights.impersonation,
    explanation:
      'Caller IDs and official-sounding scripts are easily faked. Authorities and banks never demand UPI transfers over phone or video calls.',
    action: 'Hang up and verify directly through the official website or printed helpline.',
  },
  {
    id: 'ss_remote_access',
    stepGroup: 'social',
    question:
      'Did someone ask you to install a screen-sharing or remote-access app (like AnyDesk or TeamViewer)?',
    helperText: 'Often framed as "helping you fix a failed payment" or "completing KYC".',
    concernChoice: 'yes',
    patternLabel: 'Remote-access scam',
    tag: 'remote_access',
    weight: RISK_CONFIG.shieldSenseWeights.remoteAccess,
    explanation:
      'Remote-access tools let strangers view your screen, capture OTPs, and guide unauthorized transfers.',
    action:
      'Do not install remote-access software; uninstall any app already installed on their instruction.',
  },
  {
    id: 'ss_urgency',
    stepGroup: 'social',
    question: 'Are you being pressured to pay immediately with threats, countdowns, or secrecy?',
    helperText: 'For example: "Act within 10 minutes or your account will be blocked."',
    concernChoice: 'yes',
    patternLabel: 'Urgency manipulation',
    tag: 'urgency',
    weight: RISK_CONFIG.shieldSenseWeights.urgencyPressure,
    explanation:
      'Artificial urgency is engineered to stop you from verifying details calmly with family or your bank.',
    action: 'Step away from the call or chat and take time to verify independently.',
  },
  {
    id: 'ss_investment_link',
    stepGroup: 'intent',
    question:
      'Is the payment tied to guaranteed investment returns, prepaid tasks, or an unexpected payment link?',
    helperText: 'Such as Telegram task groups, crypto doubling, or unsolicited SMS payment links.',
    concernChoice: 'yes',
    patternLabel: 'Investment / payment link scam',
    tag: 'investment',
    weight: RISK_CONFIG.shieldSenseWeights.investmentGuaranteed,
    explanation:
      'Guaranteed quick-return offers and unsolicited payment links are hallmarks of organized advance-fee fraud.',
    action: 'Do not send money to personal UPI IDs for investment returns or task rewards.',
  },
  {
    id: 'ss_unfamiliar',
    stepGroup: 'verification',
    question: 'Is the recipient someone unfamiliar to you?',
    helperText: 'Someone you have never met or successfully transacted with before.',
    concernChoice: 'yes',
    patternLabel: 'Unfamiliar recipient',
    tag: 'unfamiliar',
    weight: RISK_CONFIG.shieldSenseWeights.unfamiliarReceiver,
    explanation:
      'Unfamiliar recipients carry higher uncertainty when combined with unsolicited requests.',
    action: 'Confirm the recipient’s identity before sending funds.',
  },
  {
    id: 'ss_independent_verify',
    stepGroup: 'verification',
    question: 'Have you independently verified the recipient through a trusted channel?',
    helperText: 'For example, calling an official number from a bank card or speaking in person.',
    concernChoice: 'no',
    patternLabel: 'Unverified recipient',
    tag: 'unverified',
    weight: RISK_CONFIG.shieldSenseWeights.notIndependentlyVerified,
    explanation:
      'Without independent verification, you are relying solely on details provided by the requester.',
    action: 'Verify through a separate trusted channel before authorizing any payment.',
    condition: (answers) => answers.ss_unfamiliar !== 'no',
  },
];

export function inferAnswersFromSituation(text: string): Record<string, AnswerChoice> {
  const lower = text.toLowerCase();
  const inferred: Record<string, AnswerChoice> = {};

  if (/refund|cashback|prize|lottery|reward|won|winner/.test(lower)) {
    inferred.ss_refund_prize = 'yes';
  }
  if (/pin|upi pin|mpin/.test(lower)) {
    inferred.ss_pin_receive = 'yes';
  }
  if (/qr|scan|barcode/.test(lower)) {
    inferred.ss_qr_receive = 'yes';
  }
  if (/collect|approve|request/.test(lower)) {
    inferred.ss_unexpected_collect = 'yes';
  }
  if (/bank|police|cbi|customs|trai|kyc|support|customer care|officer|arrest|employer/.test(lower)) {
    inferred.ss_impersonation = 'yes';
  }
  if (/anydesk|teamviewer|quicksupport|rustdesk|screen|remote/.test(lower)) {
    inferred.ss_remote_access = 'yes';
  }
  if (/urgent|immediately|block|suspend|expire|minutes|fast|hurry/.test(lower)) {
    inferred.ss_urgency = 'yes';
  }
  if (/invest|profit|double|telegram|task|crypto|link|bit\.ly/.test(lower)) {
    inferred.ss_investment_link = 'yes';
  }
  if (/stranger|unknown|olx|facebook|whatsapp|new/.test(lower)) {
    inferred.ss_unfamiliar = 'yes';
    inferred.ss_independent_verify = 'no';
  }

  return inferred;
}

export function assessShieldSenseRisk(
  input: ShieldSenseInput,
  profile?: PersonalSafetyProfile
): AssessmentResult {
  const factors: RiskFactor[] = [];
  const detectedScamPatterns: string[] = [];
  const tags = new Set<string>();
  const dataQualityNotes: string[] = [];

  let rawScore = 0;
  let answeredCount = 0;

  for (const q of SHIELDSENSE_QUESTIONS) {
    const answer = input.answers[q.id];
    if (!answer) continue;
    answeredCount += 1;

    if (answer === q.concernChoice) {
      rawScore += q.weight;
      tags.add(q.tag);
      detectedScamPatterns.push(q.patternLabel);
      factors.push({
        id: q.id,
        indicator: q.patternLabel,
        explanation: q.explanation,
        importance: q.weight >= 18 ? 'High' : q.weight >= 12 ? 'Moderate' : 'Low',
        suggestedAction: q.action,
      });
    } else if (answer === 'unsure') {
      rawScore += Math.round(q.weight * 0.35);
      factors.push({
        id: `${q.id}_unsure`,
        indicator: `Uncertain: ${q.patternLabel}`,
        explanation: `You marked "Not sure" on whether ${q.patternLabel.toLowerCase()} applies. Treat unverified payment contexts cautiously.`,
        importance: 'Low',
        suggestedAction: q.action,
      });
    }
  }

  let receiverNotice: string | null = null;
  const trimmedReceiver = input.receiverId.trim().toLowerCase();
  const isUserFamiliar = Boolean(
    trimmedReceiver &&
      profile?.familiarReceivers.some((r) => r.trim().toLowerCase() === trimmedReceiver)
  );

  if (isUserFamiliar) {
    receiverNotice = `Personal Safety Profile: "${input.receiverId}" is in your trusted familiar receivers list.`;
  } else if (trimmedReceiver) {
    const match = SIMULATED_RECEIVER_REGISTRY.find(
      (r) => r.id.toLowerCase() === trimmedReceiver
    );
    if (match && match.simulatedReports > 0) {
      rawScore += 14;
      receiverNotice = `Simulated demo registry note: "${match.id}" has ${match.simulatedReports} demo reports (${match.note}).`;
      factors.push({
        id: 'ss_sim_receiver',
        indicator: 'Simulated receiver warning record',
        explanation: `Demo dataset lists ${match.simulatedReports} simulated reports for ${match.id}.`,
        importance: 'High',
        suggestedAction: 'Do not transfer funds to unverified handles flagged in demo checks.',
      });
    }
  }

  const typicalMax = profile?.typicalMax ?? RISK_CONFIG.defaultBaseline.typicalMax;
  if (input.amount && input.amount >= typicalMax * 3) {
    rawScore += 10;
    factors.push({
      id: 'ss_large_amount',
      indicator: `High transfer amount (${formatINR(input.amount)})`,
      explanation: `Exceeds your typical baseline (${formatINR(typicalMax)}), increasing exposure if a scam cue is active.`,
      importance: 'Moderate',
      suggestedAction: 'Pause and confirm all details before transferring a large sum.',
    });
  }

  const simulatedScore = Math.min(100, rawScore);
  const { tier, statusLabel } = classifyTier(simulatedScore);
  const { primaryMessage, secondaryMessage } = getTierMessages(tier);

  const confidenceLevel: AssessmentResult['confidenceLevel'] =
    answeredCount >= 7 ? 'High' : answeredCount >= 4 ? 'Moderate' : 'Limited';

  if (answeredCount < 6) {
    dataQualityNotes.push(`Answered ${answeredCount} contextual questions—more context improves assessment precision.`);
  } else {
    dataQualityNotes.push(`Based on ${answeredCount} guided ShieldSense contextual responses.`);
  }

  const recommendedActions: string[] = [];
  const thingsToAvoid: string[] = [
    'Never share your UPI PIN, OTP, or banking password.',
    'Never enter a UPI PIN or scan a QR code to receive money.',
  ];

  if (tier === 'high') {
    recommendedActions.push('Stop immediately and do not complete this payment.');
  }
  if (tags.has('remote_access')) {
    recommendedActions.push(
      'Close or uninstall any screen-sharing or remote-access application immediately.'
    );
    thingsToAvoid.push('Do not grant remote phone access to anyone claiming to be support.');
  }
  if (tags.has('impersonation')) {
    recommendedActions.push(
      'Disconnect the call and verify via the organization’s official website or card helpline.'
    );
  }
  if (tags.has('collect')) {
    recommendedActions.push('Decline the unexpected collect request in your UPI app.');
  }
  if (tags.has('unverified') || tags.has('unfamiliar')) {
    recommendedActions.push(
      'Verify the recipient through an independent, trusted channel before sending money.'
    );
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push(
      'Proceed only if you personally initiated the payment and verified the recipient.'
    );
  }

  const importanceRank = { High: 0, Moderate: 1, Low: 2 };
  factors.sort((a, b) => importanceRank[a.importance] - importanceRank[b.importance]);

  const dimensions: RiskDimensionSummary[] = [
    {
      key: 'scam_signals',
      label: 'Scam Mechanics & Lures',
      score: Math.min(
        40,
        (tags.has('pin') ? 15 : 0) +
          (tags.has('qr') ? 15 : 0) +
          (tags.has('refund') ? 12 : 0) +
          (tags.has('collect') ? 12 : 0)
      ),
      maxScore: 40,
      summary: 'Evaluates refund bait, QR-to-receive tricks, PIN traps, and collect requests.',
    },
    {
      key: 'context',
      label: 'Social Engineering Pressure',
      score: Math.min(
        30,
        (tags.has('impersonation') ? 14 : 0) +
          (tags.has('remote_access') ? 16 : 0) +
          (tags.has('urgency') ? 10 : 0)
      ),
      maxScore: 30,
      summary: 'Evaluates authority impersonation, remote access demands, and urgency.',
    },
    {
      key: 'receiver',
      label: 'Recipient Verification',
      score: Math.min(
        20,
        (tags.has('unfamiliar') ? 10 : 0) + (tags.has('unverified') ? 10 : 0)
      ),
      maxScore: 20,
      summary: 'Evaluates recipient familiarity and independent channel verification.',
    },
    {
      key: 'behavior',
      label: 'Payment Size Exposure',
      score: input.amount && input.amount >= typicalMax * 3 ? 10 : 0,
      maxScore: 10,
      summary: 'Evaluates financial exposure when an amount is provided.',
    },
  ];

  return {
    tier,
    statusLabel,
    primaryMessage,
    secondaryMessage,
    simulatedScore,
    source: 'shieldsense',
    confidenceLevel,
    dataQualityNotes,
    detectedScamPatterns,
    factors,
    recommendedActions,
    thingsToAvoid,
    dimensions,
    checklistItems: buildChecklist(tags, Boolean(input.amount || input.receiverId)),
    receiverNotice,
    disclaimer: STANDARD_DISCLAIMER,
  };
}

export function simulateWhatIfRisk(
  baseInput: PaymentCheckInput,
  assumptions: WhatIfAssumptions,
  profile?: PersonalSafetyProfile
): {
  simulatedResult: AssessmentResult;
  changedFactors: { label: string; before: string; after: string }[];
} {
  const modified: PaymentCheckInput = { ...baseInput };
  const changedFactors: { label: string; before: string; after: string }[] = [];
  const typicalMax = profile?.typicalMax ?? RISK_CONFIG.defaultBaseline.typicalMax;

  if (assumptions.receiverVerified && baseInput.isNewReceiver) {
    modified.isNewReceiver = false;
    modified.receiverId = 'freshmart.groceries@okicici';
    changedFactors.push({
      label: 'Receiver familiarity',
      before: 'Unfamiliar recipient',
      after: 'Independently verified familiar recipient',
    });
  }

  if (
    assumptions.typicalAmount &&
    (baseInput.amount > typicalMax || baseInput.isUnusuallyLarge)
  ) {
    modified.amount = Math.min(1500, typicalMax);
    modified.isUnusuallyLarge = false;
    changedFactors.push({
      label: 'Payment amount',
      before: formatINR(baseInput.amount),
      after: `${formatINR(modified.amount)} (within typical range)`,
    });
  }

  if (assumptions.urgencyRemoved && baseInput.isUrgent) {
    modified.isUrgent = false;
    modified.timeOfDay = '14:30';
    changedFactors.push({
      label: 'Urgency & timing',
      before: `Urgent (${baseInput.timeOfDay})`,
      after: 'No urgency · Daytime hours',
    });
  }

  if (
    assumptions.noScamContext &&
    (baseInput.contextCategory !== 'none' || baseInput.unexpectedContact)
  ) {
    modified.contextCategory = 'none';
    modified.unexpectedContact = false;
    changedFactors.push({
      label: 'Payment context',
      before: 'Unexpected contact / suspicious scenario',
      after: 'Normal planned payment',
    });
  }

  if (assumptions.normalFrequency && baseInput.hasRepeatedPayments) {
    modified.hasRepeatedPayments = false;
    changedFactors.push({
      label: 'Payment frequency',
      before: 'Repeated recent payments',
      after: 'Single isolated transfer',
    });
  }

  return {
    simulatedResult: assessPaymentRisk(modified, profile),
    changedFactors,
  };
}
