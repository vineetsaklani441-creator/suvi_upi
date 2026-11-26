import jsQR from 'jsqr';
import {
  AlertCircle,
  BookmarkCheck,
  Camera,
  CameraOff,
  Info,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { getRiskPalette, RiskIndicator } from '../../components/ui/RiskIndicator';
import {
  analyzeQrPayload,
  decodeQrFromImageFile,
  SAMPLE_QR_PAYLOADS,
} from '../../services/qrAnalyzer';
import { formatINR } from '../../services/riskEngine';
import { ActivityRecord, QrAnalysisResult } from '../../types/upi';

interface QrAnalyzerFlowProps {
  showNumericScore: boolean;
  onExit: () => void;
  onSaveRecord: (record: ActivityRecord) => void;
}

export function QrAnalyzerFlow({
  showNumericScore,
  onExit,
  onSaveRecord,
}: QrAnalyzerFlowProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const [rawPayload, setRawPayload] = useState('');
  const [decodingImage, setDecodingImage] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraSupported] = useState<boolean>(
    () =>
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<QrAnalysisResult | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const stopCamera = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleStartCamera = async () => {
    if (!cameraSupported) {
      setErrorMsg('Camera access is not supported in this browser.');
      return;
    }
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      scanTimerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        if (!video || !ctx || video.readyState < 2) return;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) return;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        const decoded = jsQR(frame.data, frame.width, frame.height);
        if (decoded && decoded.data) {
          stopCamera();
          const payload = decoded.data.trim();
          setRawPayload(payload);
          setAnalysis(analyzeQrPayload(payload));
          setIsSaved(false);
        }
      }, 300);
    } catch {
      stopCamera();
      setErrorMsg(
        'Camera permission was denied or no camera is available. You can upload a QR image or paste the QR payload below.'
      );
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setErrorMsg(null);
    setDecodingImage(true);
    const decoded = await decodeQrFromImageFile(file);
    setDecodingImage(false);
    if (!decoded.success || !decoded.payload) {
      setErrorMsg(decoded.error || 'Could not decode QR image.');
      return;
    }
    setRawPayload(decoded.payload);
    setAnalysis(analyzeQrPayload(decoded.payload));
    setIsSaved(false);
  };

  const handleInspectText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawPayload.trim()) {
      setErrorMsg('Upload a QR code image or paste decoded QR text to inspect.');
      return;
    }
    setErrorMsg(null);
    setAnalysis(analyzeQrPayload(rawPayload));
    setIsSaved(false);
  };

  const handleSave = () => {
    if (!analysis || isSaved) return;
    const now = new Date();
    const receiverLabel =
      analysis.upiDetails?.payeeAddress ||
      analysis.urlAssessment?.url ||
      'Decoded QR payload';

    const record: ActivityRecord = {
      id: `QR-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: now.toISOString(),
      dateLabel: `Today, ${now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
      source: 'qr_check',
      amount: analysis.upiDetails?.amount ?? null,
      receiverId: receiverLabel,
      tier: analysis.tier,
      statusLabel: analysis.statusLabel,
      simulatedScore: analysis.simulatedScore,
      shortReason: analysis.summary,
      reviewStatus: analysis.tier === 'low' ? 'Reviewed' : 'Needs Review',
      qrPayload: analysis.rawPayload,
      result: {
        tier: analysis.tier,
        statusLabel: analysis.statusLabel,
        primaryMessage: analysis.summary,
        secondaryMessage: analysis.warnings[0] || analysis.disclaimer,
        simulatedScore: analysis.simulatedScore,
        source: 'qr_check',
        confidenceLevel: 'High',
        dataQualityNotes: ['Decoded full QR payload locally in browser.'],
        detectedScamPatterns: analysis.warnings.slice(0, 2),
        factors: analysis.warnings.map((w, idx) => ({
          id: `qr_w_${idx}`,
          indicator: w,
          explanation: w,
          importance: analysis.tier === 'high' ? 'High' : 'Moderate',
          suggestedAction:
            analysis.recommendations[0] || 'Verify payee details carefully.',
        })),
        recommendedActions: analysis.recommendations,
        thingsToAvoid: ['Never scan a QR code sent to receive money.'],
        dimensions: [],
        checklistItems: [],
        receiverNotice: null,
        disclaimer: analysis.disclaimer,
      },
    };
    onSaveRecord(record);
    setIsSaved(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="QR Safety Analyzer"
        subtitle="Upload a QR image, use your camera (where permitted), or paste a UPI URI to reveal encoded payment fields before opening any payment app."
        backLabel="Back to Safety"
        onBack={() => {
          stopCamera();
          onExit();
        }}
      />

      {/* Upload, Optional Camera & Payload Input */}
      <form
        onSubmit={handleInspectText}
        className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={decodingImage}
              className="w-full py-5 px-4 rounded-xl border-2 border-dashed border-[#D6D3CD] dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-500 bg-[#FAF9F6] dark:bg-slate-950 transition-colors flex flex-col items-center justify-center gap-1.5 text-center min-h-[112px]"
            >
              <Upload className="w-5 h-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <div className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-slate-100">
                {decodingImage ? 'Decoding QR image...' : 'Upload QR Image (PNG, JPG)'}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                Processed locally in browser
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={cameraActive ? stopCamera : handleStartCamera}
            disabled={!cameraSupported}
            className="w-full py-5 px-4 rounded-xl border border-[#E7E5E0] dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 bg-[#FAF9F6] dark:bg-slate-950 transition-colors flex flex-col items-center justify-center gap-1.5 text-center min-h-[112px] disabled:opacity-50"
          >
            {cameraActive ? (
              <CameraOff className="w-5 h-5 text-red-600 dark:text-red-400" aria-hidden="true" />
            ) : (
              <Camera className="w-5 h-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            )}
            <div className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-slate-100">
              {cameraActive
                ? 'Stop Camera Scanner'
                : cameraSupported
                  ? 'Scan via Camera (Permission Required)'
                  : 'Camera Unavailable in This Browser'}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-slate-400">
              {cameraActive ? 'Point camera at QR code' : 'Only activates when tapped'}
            </div>
          </button>
        </div>

        {cameraActive && (
          <div className="rounded-xl overflow-hidden border border-[#E7E5E0] dark:border-slate-800 bg-black relative max-h-64 flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full max-h-64 object-cover"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="qr-payload-input"
            className="block text-xs font-semibold text-zinc-700 dark:text-slate-300 mb-1.5"
          >
            Or paste decoded QR content / UPI URI
          </label>
          <textarea
            id="qr-payload-input"
            rows={2}
            value={rawPayload}
            onChange={(e) => {
              setRawPayload(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="e.g., upi://pay?pa=name@okaxis&pn=Merchant&am=1500"
            className="w-full p-3 text-xs font-mono bg-[#FAF9F6] dark:bg-slate-950 border border-[#D6D3CD] dark:border-slate-700 rounded-lg text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 focus:outline-none focus:border-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500 dark:text-slate-400 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Try simulated sample QR:</span>
          </span>
          {SAMPLE_QR_PAYLOADS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setRawPayload(sample.payload);
                setErrorMsg(null);
                setAnalysis(analyzeQrPayload(sample.payload));
                setIsSaved(false);
              }}
              className="px-2.5 py-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-zinc-700 dark:text-slate-300 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg px-3.5 py-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EFECE6] dark:border-slate-800">
          <div className="flex items-start gap-2 text-[11px] text-zinc-500 dark:text-slate-400 max-w-lg">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>
              Decoding a QR code shows what is encoded inside it, but never establishes the legitimacy of the recipient.
            </span>
          </div>
          <Button type="submit" size="lg">
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Inspect QR Payload</span>
          </Button>
        </div>
      </form>

      {/* Results */}
      {analysis && (
        <div className="space-y-5" aria-live="polite">
          <div className={`rounded-xl border p-5 ${getRiskPalette(analysis.tier).surface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RiskIndicator
                tier={analysis.tier}
                label={analysis.statusLabel}
                simulatedScore={analysis.simulatedScore}
                showScore={showNumericScore}
                size="md"
              />
              <span className="text-xs text-zinc-600 dark:text-slate-400">
                {analysis.kind === 'upi_payment'
                  ? 'UPI Payment URI'
                  : analysis.kind === 'web_url'
                    ? 'External Web URL'
                    : 'Plain Text QR'}{' '}
                · Simulated rule assessment
              </span>
            </div>
            <p className="text-sm font-medium text-zinc-900 dark:text-slate-100 mt-3 leading-relaxed">
              {analysis.summary}
            </p>
          </div>

          {analysis.upiDetails && (
            <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100">
                Encoded UPI Payment Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FAF9F6] dark:bg-slate-950 border border-[#E7E5E0] dark:border-slate-800 rounded-lg p-4">
                <div>
                  <div className="text-zinc-500 dark:text-slate-400">Payee UPI ID (pa)</div>
                  <div className="font-mono font-semibold text-zinc-900 dark:text-slate-100 mt-0.5 break-all">
                    {analysis.upiDetails.payeeAddress || 'Not specified'}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 dark:text-slate-400">Payee Name (pn)</div>
                  <div className="font-semibold text-zinc-900 dark:text-slate-100 mt-0.5">
                    {analysis.upiDetails.payeeName || 'Not specified'}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 dark:text-slate-400">Pre-filled Amount (am)</div>
                  <div className="font-mono font-bold text-zinc-900 dark:text-slate-100 tabular-nums mt-0.5">
                    {analysis.upiDetails.amount
                      ? formatINR(analysis.upiDetails.amount)
                      : 'Open amount (you enter)'}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 dark:text-slate-400">Transaction Note (tn)</div>
                  <div className="text-zinc-900 dark:text-slate-100 mt-0.5">
                    {analysis.upiDetails.transactionNote || 'None'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-[#131822] border border-[#E7E5E0] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-slate-100">
              QR Safety Explanation &amp; Guidance
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-zinc-700 dark:text-slate-300">
              {analysis.warnings.map((w, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    0{i + 1}.
                  </span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-[#EFECE6] dark:border-slate-800 space-y-1.5">
              {analysis.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs text-teal-800 dark:text-teal-300"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-zinc-500 dark:text-slate-400 leading-relaxed">
            {analysis.disclaimer}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setRawPayload('');
                setAnalysis(null);
                setIsSaved(false);
              }}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Scan Another QR</span>
            </Button>

            <Button
              variant={isSaved ? 'secondary' : 'primary'}
              onClick={handleSave}
              disabled={isSaved}
            >
              <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
              <span>{isSaved ? 'Saved to Activity' : 'Save to Activity'}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
