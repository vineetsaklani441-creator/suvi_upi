import {
  NotificationParseResult,
  ParsingConfidence,
  PaymentAppSource,
  TransactionDirection,
  TransactionStatus,
} from '../types/upi';

export interface SampleNotification {
  id: string;
  app: PaymentAppSource;
  label: string;
  text: string;
}

export const SAMPLE_NOTIFICATIONS: SampleNotification[] = [
  {
    id: 'gpay_sent',
    app: 'GPay',
    label: 'GPay Paid Notification',
    text: 'Google Pay: You paid ₹1,450.00 to FreshMart Groceries (freshmart.groceries@okicici). UPI Ref: 432918475612. Status: Successful.',
  },
  {
    id: 'supermoney_received',
    app: 'SuperMoney',
    label: 'SuperMoney Cashback / Received',
    text: 'super.money: Received ₹850 from Anjali Sharma (anjali.sharma@oksbi) on SuperMoney. Ref No 432919002311.',
  },
  {
    id: 'phonepe_sent',
    app: 'PhonePe',
    label: 'PhonePe Transfer',
    text: 'PhonePe: Paid Rs. 3,200 to Metro Electricity BillDesk via UPI. UTR: 432811940284.',
  },
  {
    id: 'generic_bank_sms',
    app: 'BHIM / Generic UPI',
    label: 'Bank UPI Debit SMS',
    text: 'A/c XX4821 debited by INR 12,500.00 on 26-11-26 towards VPA refund.desk99@okaxis. UPI Ref 432988120934. If not done by you call bank.',
  },
];

export function buildDedupKey(
  amount: number,
  counterparty: string,
  direction: TransactionDirection,
  referenceId: string,
  timestampIso: string
): string {
  if (referenceId && referenceId !== 'Not captured') {
    return `ref:${referenceId.toLowerCase()}`;
  }
  const minuteBucket = timestampIso.slice(0, 16);
  return `heur:${direction}:${amount}:${counterparty.trim().toLowerCase()}:${minuteBucket}`;
}

export function detectPaymentApp(
  text: string,
  explicitApp?: PaymentAppSource
): PaymentAppSource {
  if (explicitApp && explicitApp !== 'Manual Entry') return explicitApp;
  const lower = text.toLowerCase();
  if (/google\s*pay|gpay|@okicici|@okaxis|@oksbi|@okhdfcbank/.test(lower)) {
    if (/google\s*pay|gpay/.test(lower)) return 'GPay';
  }
  if (/super\.?money|supermoney/.test(lower)) return 'SuperMoney';
  if (/phonepe|@ybl|@ibl|@axl/.test(lower) && /phonepe/.test(lower)) {
    return 'PhonePe';
  }
  if (/paytm|@paytm|@ptyes|@ptaxis/.test(lower)) return 'Paytm';
  if (/gpay|google\s*pay/.test(lower)) return 'GPay';
  return 'BHIM / Generic UPI';
}

export function parseUpiNotification(
  rawText: string,
  explicitApp?: PaymentAppSource
): NotificationParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      success: false,
      error: 'Paste a UPI payment notification or SMS message to parse.',
      extractedFieldsCount: 0,
      warnings: [],
    };
  }

  const lower = trimmed.toLowerCase();
  const warnings: string[] = [];

  // 1. Filter relevance: ensure it looks payment-related
  const hasPaymentKeywords =
    /rs\.?|inr|₹|upi|paid|sent|received|credited|debited|vpa|utr|ref|payment|gpay|super\.?money|phonepe|paytm/.test(
      lower
    );

  if (!hasPaymentKeywords) {
    return {
      success: false,
      error:
        'This text does not appear to contain UPI payment or transaction notification signals.',
      extractedFieldsCount: 0,
      warnings: ['Ignored non-payment notification content.'],
    };
  }

  // 2. Amount extraction (supports ₹1,450.00, Rs. 3,200, INR 12500)
  const amountMatch = trimmed.match(
    /(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i
  );
  const amount = amountMatch
    ? Number(amountMatch[1].replace(/,/g, ''))
    : NaN;

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      success: false,
      error:
        'Could not extract a valid transaction amount in INR. You can still log it manually.',
      extractedFieldsCount: 0,
      warnings: ['Amount pattern not detected cleanly.'],
    };
  }

  // 3. Direction detection (sent vs received)
  let direction: TransactionDirection = 'sent';
  if (
    /\b(received|credited|deposited|cashback received|got|added to)\b/i.test(
      lower
    ) &&
    !/\b(paid|debited|sent to|transferred to)\b/i.test(lower)
  ) {
    direction = 'received';
  } else if (/\b(received|credited)\b/i.test(lower)) {
    direction = 'received';
  }

  // 4. Status extraction
  let status: TransactionStatus = 'success';
  if (/\b(failed|declined|unsuccessful|rejected|reversed)\b/i.test(lower)) {
    status = 'failed';
  } else if (/\b(pending|processing|initiated|in progress)\b/i.test(lower)) {
    status = 'pending';
  }

  // 5. Reference / UTR extraction
  const refMatch =
    trimmed.match(
      /(?:utr|upi\s*ref(?:\s*no)?|ref(?:\s*no)?|reference(?:\s*id)?|txn\s*id)[:\s#-]*([A-Za-z0-9]{8,22})/i
    ) || trimmed.match(/\b(\d{12})\b/);
  const referenceId = refMatch ? refMatch[1] : 'Not captured';

  // 6. Counterparty (UPI VPA or name after to/from/towards)
  const vpaMatch = trimmed.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+)/);
  const nameAfterPrep = trimmed.match(
    /(?:\bto\b|\bfrom\b|\btowards\b|\bby\b)\s+([A-Za-z0-9 .&'-]{2,40}?)(?=\s*(?:\(|on\b|via\b|upi\b|utr\b|ref\b|status\b|\.|$))/i
  );

  let counterparty = 'Unknown counterparty';
  if (vpaMatch && nameAfterPrep) {
    const cleanName = nameAfterPrep[1].trim();
    counterparty =
      cleanName.toLowerCase() === vpaMatch[1].toLowerCase()
        ? vpaMatch[1]
        : `${cleanName} (${vpaMatch[1]})`;
  } else if (vpaMatch) {
    counterparty = vpaMatch[1];
  } else if (nameAfterPrep) {
    counterparty = nameAfterPrep[1].trim();
  } else {
    warnings.push('Counterparty name or UPI ID was not explicitly clear.');
  }

  // 7. App source identification
  const appSource = detectPaymentApp(trimmed, explicitApp);

  // 8. Confidence scoring
  let fieldsCount = 2; // amount + direction
  if (counterparty !== 'Unknown counterparty') fieldsCount += 1;
  if (referenceId !== 'Not captured') fieldsCount += 1;
  if (appSource !== 'BHIM / Generic UPI') fieldsCount += 1;

  let confidence: ParsingConfidence = 'medium';
  if (fieldsCount >= 4 && counterparty !== 'Unknown counterparty') {
    confidence = 'high';
  } else if (fieldsCount <= 2 || counterparty === 'Unknown counterparty') {
    confidence = 'low';
    warnings.push('Please review and confirm extracted counterparty details.');
  }

  const timestamp = new Date().toISOString();
  const dedupKey = buildDedupKey(
    amount,
    counterparty,
    direction,
    referenceId,
    timestamp
  );

  return {
    success: true,
    extractedFieldsCount: fieldsCount,
    warnings,
    transaction: {
      appSource,
      direction,
      amount,
      counterparty,
      status,
      timestamp,
      referenceId,
      rawNotificationText: trimmed,
      confidence,
      needsConfirmation: confidence !== 'high',
      userCorrected: false,
      category: direction === 'received' ? 'Incoming Transfer' : 'UPI Payment',
      dedupKey,
    },
  };
}
