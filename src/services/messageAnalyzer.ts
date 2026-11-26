import {
  MessageAnalysisResult,
  MessageIndicator,
  MessageSource,
} from '../types/upi';
import { classifyTier } from './riskEngine';

export const SAMPLE_SCAM_MESSAGES: {
  id: string;
  source: MessageSource;
  label: string;
  text: string;
}[] = [
  {
    id: 'msg_kyc_sms',
    source: 'SMS',
    label: 'Urgent Bank KYC SMS',
    text: 'URGENT: Your SBI YONO KYC expires today! Your account will be blocked within 2 hours. Update immediately via http://bit.ly/sbi-kyc-update-now or call 9811002233.',
  },
  {
    id: 'msg_refund_wa',
    source: 'WhatsApp',
    label: 'WhatsApp Fake Refund',
    text: 'Hello sir, your courier refund of ₹2,400 is approved. Please scan the QR code and enter your UPI PIN or install AnyDesk so our executive can credit the money immediately.',
  },
  {
    id: 'msg_legit_order',
    source: 'SMS',
    label: 'Normal Delivery Update',
    text: 'Your grocery order #4921 from FreshMart has been delivered. Thank you for shopping with us.',
  },
];

const SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'tiny.cc',
];

export function analyzeSuspiciousMessage(
  text: string,
  source: MessageSource
): MessageAnalysisResult {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const indicators: MessageIndicator[] = [];
  let score = 0;

  // 1. Extract URLs and inspect suspicious patterns
  const urlMatches = trimmed.match(/https?:\/\/[^\s]+|www\.[^\s]+/gi) || [];
  const detectedUrls = urlMatches.map((url) => {
    const uLower = url.toLowerCase();
    const isShortener = SHORTENER_DOMAINS.some((d) => uLower.includes(d));
    const isHttp = uLower.startsWith('http://');
    const hasIpHost = /https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/.test(uLower);
    const hasBankLureKeyword =
      /kyc|verify|refund|claim|reward|pan|aadhaar|sbi|hdfc|icici|upi|block|suspend/.test(
        uLower
      );

    const reasons: string[] = [];
    if (isShortener) reasons.push('shortened link hides real destination');
    if (isHttp) reasons.push('unencrypted HTTP link');
    if (hasIpHost) reasons.push('raw IP address URL');
    if (hasBankLureKeyword) reasons.push('contains banking/KYC lure keywords');

    const suspicious = reasons.length > 0;
    if (suspicious) {
      score += 20;
      indicators.push({
        id: `url_${url}`,
        category: 'url',
        title: 'Suspicious URL detected',
        matchedText: url,
        explanation: `Link flagged because: ${reasons.join(', ')}.`,
        importance: 'High',
      });
    }

    return {
      url,
      suspicious,
      reason: suspicious
        ? reasons.join(' · ')
        : 'Standard web URL (still verify sender before clicking)',
    };
  });

  // 2. Urgency & pressure
  const urgencyMatch = trimmed.match(
    /\b(urgent|immediately|expires?\s+today|within\s+\d+\s*(?:hour|hr|min)|blocked|suspended|disconnected|last\s+warning|act\s+now)\b/i
  );
  if (urgencyMatch) {
    score += 18;
    indicators.push({
      id: 'ind_urgency',
      category: 'urgency',
      title: 'Artificial urgency or threat',
      matchedText: urgencyMatch[0],
      explanation:
        'Creates fear of account freeze or deadline pressure so you act before verifying.',
      importance: 'High',
    });
  }

  // 3. Authority / Bank / Support Impersonation
  const impMatch = trimmed.match(
    /\b(sbi|hdfc|icici|axis|rbi|kyc|police|cbi|customs|trai|electricity|courier|customer\s*care|support\s*executive)\b/i
  );
  if (impMatch && (urgencyMatch || urlMatches.length > 0 || /call|scan|pin|otp|anydesk/i.test(lower))) {
    score += 18;
    indicators.push({
      id: 'ind_impersonation',
      category: 'impersonation',
      title: 'Possible official impersonation',
      matchedText: impMatch[0],
      explanation:
        'Mentions a bank, utility, or authority alongside a link, urgency, or payment action.',
      importance: 'High',
    });
  }

  // 4. Credential / QR / Remote-access traps
  const trapMatch = trimmed.match(
    /\b(upi\s*pin|enter\s*pin|otp|cvv|scan\s*(?:the\s*)?qr|anydesk|teamviewer|quicksupport|screen\s*shar)/i
  );
  if (trapMatch) {
    score += 28;
    indicators.push({
      id: 'ind_trap',
      category: 'credential_trap',
      title: 'PIN, OTP, QR, or remote-access request',
      matchedText: trapMatch[0],
      explanation:
        'No legitimate bank or merchant asks for your UPI PIN, OTP, QR scan to receive money, or remote screen control.',
      importance: 'High',
    });
  }

  // 5. Financial lure (refund / lottery / job / investment)
  const lureMatch = trimmed.match(
    /\b(refund|cashback|lottery|prize|won\s+₹|guaranteed\s+return|prepaid\s+task|claim\s+now)\b/i
  );
  if (lureMatch) {
    score += 16;
    indicators.push({
      id: 'ind_lure',
      category: 'financial_lure',
      title: 'Refund, prize, or guaranteed-return lure',
      matchedText: lureMatch[0],
      explanation:
        'Unsolicited refund, prize, or quick-income messages are a common entry point for UPI scams.',
      importance: 'Moderate',
    });
  }

  const simulatedScore = Math.min(100, score);
  const { tier, statusLabel } = classifyTier(simulatedScore);

  const summary =
    tier === 'high'
      ? `This ${source} message shows strong scam indicators. Do not click links, call numbers inside the message, or share any PIN/OTP.`
      : tier === 'moderate'
        ? `This ${source} message contains caution signals. Verify directly in the official app before responding.`
        : `No obvious scam patterns were detected in this ${source} text, though caution is always advised with unexpected messages.`;

  const recommendations: string[] = [];
  if (detectedUrls.some((u) => u.suspicious)) {
    recommendations.push('Do not tap shortened or unfamiliar links inside the message.');
  }
  if (indicators.some((i) => i.category === 'credential_trap')) {
    recommendations.push(
      'Never share OTPs/UPI PINs, scan QR codes to receive money, or install remote-access apps.'
    );
  }
  if (indicators.some((i) => i.category === 'impersonation' || i.category === 'urgency')) {
    recommendations.push(
      'Check your account directly inside the official bank or merchant app rather than replying.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'If unexpected, confirm the sender independently through an official contact.'
    );
  }

  return {
    source,
    tier,
    statusLabel,
    simulatedScore,
    summary,
    detectedUrls,
    indicators,
    recommendations,
    disclaimer:
      'Simulated rule-based text analysis performed locally in your browser. Never forward or share messages containing private banking OTPs.',
  };
}
