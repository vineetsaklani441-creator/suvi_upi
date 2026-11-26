import jsQR from 'jsqr';
import { QrAnalysisResult, QrParsedUpiDetails } from '../types/upi';
import { classifyTier, formatINR } from './riskEngine';

export const SAMPLE_QR_PAYLOADS: {
  id: string;
  label: string;
  payload: string;
}[] = [
  {
    id: 'qr_upi_suspicious',
    label: 'Suspicious Refund Collect QR',
    payload:
      'upi://pay?pa=refund.desk99@okaxis&pn=Refund%20Support%20Desk&am=12500&cu=INR&tn=Verify%20Account%20For%20Refund',
  },
  {
    id: 'qr_upi_merchant',
    label: 'Normal Store Merchant QR',
    payload:
      'upi://pay?pa=freshmart.groceries@okicici&pn=FreshMart%20Daily%20Needs&mc=5411&cu=INR',
  },
  {
    id: 'qr_phishing_url',
    label: 'Suspicious Shortened URL QR',
    payload: 'http://bit.ly/sbi-kyc-verify-now',
  },
];

export async function decodeQrFromImageFile(file: File): Promise<{
  success: boolean;
  payload?: string;
  error?: string;
}> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () =>
      resolve({ success: false, error: 'Could not read the selected image file.' });

    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        resolve({
          success: false,
          error: 'Unsupported image format. Upload a clear PNG or JPG QR code.',
        });

      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            success: false,
            error: 'Browser canvas context is unavailable for decoding.',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded || !decoded.data) {
          resolve({
            success: false,
            error:
              'No readable QR code was found in that image. Try a sharper crop or paste the QR text directly.',
          });
          return;
        }
        resolve({ success: true, payload: decoded.data.trim() });
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

export function analyzeQrPayload(rawPayload: string): QrAnalysisResult {
  const payload = rawPayload.trim();
  const lower = payload.toLowerCase();
  const warnings: string[] = [];
  const recommendations: string[] = [];
  let score = 0;

  // Case 1: UPI Payment URI (upi://pay?...)
  if (lower.startsWith('upi://pay')) {
    const queryIndex = payload.indexOf('?');
    const params = new URLSearchParams(
      queryIndex >= 0 ? payload.slice(queryIndex + 1) : ''
    );
    const pa = params.get('pa') || undefined;
    const pn = params.get('pn') || undefined;
    const amStr = params.get('am');
    const am = amStr && Number.isFinite(Number(amStr)) ? Number(amStr) : undefined;
    const cu = params.get('cu') || 'INR';
    const tn = params.get('tn') || undefined;
    const mc = params.get('mc') || undefined;
    const tr = params.get('tr') || undefined;

    const upiDetails: QrParsedUpiDetails = {
      isUpiUri: true,
      payeeAddress: pa,
      payeeName: pn,
      amount: am,
      currency: cu,
      transactionNote: tn,
      merchantCode: mc,
      transactionRef: tr,
    };

    warnings.push(
      'This is a UPI payment QR code—scanning it initiates an outgoing payment FROM your account, never an incoming receipt.'
    );

    if (am && am > 0) {
      score += am >= 10000 ? 25 : 12;
      warnings.push(
        `Pre-filled outgoing amount detected: ${formatINR(am)}. Verify you intend to send this exact amount.`
      );
    }

    if (pa && /refund|prize|cashback|kyc|support|claim|verify/i.test(pa)) {
      score += 35;
      warnings.push(
        `Payee handle "${pa}" contains wording commonly used in refund or support impersonation scams.`
      );
    }

    if (tn && /refund|cashback|prize|verify|claim|unlock/i.test(tn)) {
      score += 28;
      warnings.push(
        `Transaction note ("${tn}") claims a refund, prize, or verification—a frequent social-engineering trick.`
      );
    }

    if (!mc) {
      score += 10;
      warnings.push(
        'No verified merchant category code (mc) is present—this routes to a personal or uncategorized UPI ID.'
      );
    }

    const simulatedScore = Math.min(100, score);
    const { tier, statusLabel } = classifyTier(simulatedScore);

    recommendations.push(
      'Never scan a UPI QR code or enter your UPI PIN if someone told you it is to receive money.'
    );
    if (pa) {
      recommendations.push(
        `Confirm that "${pn || pa}" is the exact person or business you intend to pay.`
      );
    }

    return {
      rawPayload: payload,
      kind: 'upi_payment',
      tier,
      statusLabel,
      simulatedScore,
      summary:
        tier === 'high'
          ? 'High-risk UPI payment QR detected. It asks to send money with refund/verification cues.'
          : tier === 'moderate'
            ? 'UPI payment QR decoded with pre-filled details. Confirm the recipient before paying.'
            : 'Standard UPI payment QR decoded. Confirm payee name and amount before entering your PIN.',
      upiDetails,
      warnings,
      recommendations,
      disclaimer:
        'Decoded locally in your browser. UPI Shield does not verify live merchant registrations with banks.',
    };
  }

  // Case 2: Web URL inside QR code
  if (/^https?:\/\//i.test(payload) || /^www\./i.test(payload)) {
    const isHttpOnly = lower.startsWith('http://');
    const isShortener = /bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy/.test(lower);
    const suspiciousPatterns: string[] = [];

    if (isHttpOnly) {
      score += 24;
      suspiciousPatterns.push('Unencrypted HTTP website');
    }
    if (isShortener) {
      score += 28;
      suspiciousPatterns.push('Shortened URL hides final destination');
    }
    if (/kyc|verify|refund|apk|download|login|upi|sbi|hdfc/i.test(lower)) {
      score += 30;
      suspiciousPatterns.push('Contains phishing, KYC, or APK download keywords');
    }

    const simulatedScore = Math.min(100, Math.max(18, score));
    const { tier, statusLabel } = classifyTier(simulatedScore);

    warnings.push(
      'This QR code opens an external website URL, not a standard UPI payment.'
    );
    suspiciousPatterns.forEach((p) => warnings.push(p));

    recommendations.push(
      'Avoid opening unknown QR links or downloading apps/APKs from QR codes.'
    );

    return {
      rawPayload: payload,
      kind: 'web_url',
      tier,
      statusLabel,
      simulatedScore,
      summary:
        tier === 'high'
          ? 'Suspicious non-UPI web link embedded in QR code. Do not open or enter credentials.'
          : 'Non-UPI web link decoded from QR code. Verify the domain before opening.',
      urlAssessment: {
        url: payload,
        isHttpOnly,
        isShortener,
        suspiciousPatterns,
      },
      warnings,
      recommendations,
      disclaimer:
        'Decoded locally in your browser. UPI Shield does not fetch or execute external URLs.',
    };
  }

  // Case 3: Plain text / unknown QR
  return {
    rawPayload: payload,
    kind: 'other_text',
    tier: 'low',
    statusLabel: 'Low Risk Signals',
    simulatedScore: 10,
    summary: 'Plain text QR payload decoded (not a UPI payment link or web URL).',
    warnings: ['Review the raw text below carefully before acting on any instructions.'],
    recommendations: ['Do not follow instructions inside unknown QR text without verifying.'],
    disclaimer: 'Decoded locally in your browser.',
  };
}
