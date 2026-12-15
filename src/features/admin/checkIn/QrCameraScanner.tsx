import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, RefreshCw } from "lucide-react";

interface QrCameraScannerProps {
  active: boolean;
  onScan: (rawText: string) => void;
  onToggle: () => void;
}

type BarcodeDetectorLike = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

export function QrCameraScanner({
  active,
  onScan,
  onToggle,
}: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({
    value: "",
    at: 0,
  });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment",
  );

  useEffect(() => {
    if (!active) {
      setCameraError(null);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;
    const detector = BarcodeDetectorCtor
      ? new BarcodeDetectorCtor({ formats: ["qr_code"] })
      : null;

    async function startCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Camera access is not supported on this browser or requires HTTPS.",
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const scanFrame = async () => {
          if (cancelled) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            let decoded: string | null = null;

            if (detector) {
              try {
                const results = await detector.detect(v);
                if (results?.[0]?.rawValue) {
                  decoded = results[0].rawValue;
                }
              } catch {
                // Fall back to jsQR below
              }
            }

            if (!decoded) {
              const canvas = canvasRef.current;
              if (canvas) {
                const maxDim = 640;
                const scale = Math.min(
                  1,
                  maxDim / Math.max(v.videoWidth, v.videoHeight),
                );
                const w = Math.round(v.videoWidth * scale);
                const h = Math.round(v.videoHeight * scale);
                if (canvas.width !== w) canvas.width = w;
                if (canvas.height !== h) canvas.height = h;
                const ctx = canvas.getContext("2d", {
                  willReadFrequently: true,
                });
                if (ctx) {
                  ctx.drawImage(v, 0, 0, w, h);
                  const imageData = ctx.getImageData(0, 0, w, h);
                  const qr = jsQR(imageData.data, w, h, {
                    inversionAttempts: "dontInvert",
                  });
                  if (qr?.data) {
                    decoded = qr.data;
                  }
                }
              }
            }

            if (decoded) {
              const now = Date.now();
              const prev = lastScannedRef.current;
              if (prev.value !== decoded || now - prev.at > 2200) {
                lastScannedRef.current = { value: decoded, at: now };
                onScanRef.current(decoded);
              }
            }
          }

          if (!cancelled) {
            timerId = window.setTimeout(scanFrame, 140);
          }
        };

        timerId = window.setTimeout(scanFrame, 180);
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : "Could not access camera";
          setCameraError(
            msg.includes("Permission") || msg.includes("NotAllowed")
              ? "Camera permission was denied. Allow camera access or use Ticket ID check-in."
              : "Could not start camera. You can still check in using Ticket ID.",
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [active, facingMode]);

  return (
    <div className="rounded-3xl border border-black/5 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-primary-main">
            Method A: QR Code Scanner
          </h2>
          <p className="font-grotesk text-xs text-muted-foreground">
            Point the camera at the attendee&apos;s QR code for instant
            verification &amp; auto check-in.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {active && (
            <button
              type="button"
              onClick={() =>
                setFacingMode((m) =>
                  m === "environment" ? "user" : "environment",
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-primary-main hover:bg-black/5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Flip
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-red-50 text-reddish hover:bg-red-100"
                : "bg-primary text-white hover:bg-primary/90"
            }`}
          >
            {active ? (
              <>
                <CameraOff className="h-3.5 w-3.5" />
                Stop Camera
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" />
                Open Scanner
              </>
            )}
          </button>
        </div>
      </div>

      {active ? (
        <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#091e54] aspect-[4/3] max-h-[320px] w-full flex items-center justify-center">
          {cameraError ? (
            <div className="p-6 text-center text-sm text-white/85">
              <CameraOff className="mx-auto mb-2 h-7 w-7 text-white/60" />
              <p>{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {/* Scanning frame overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(9,30,84,0.38)] sm:h-52 sm:w-52" />
              </div>
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 font-grotesk text-[11px] text-white">
                Align QR code inside the frame
              </div>
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-primary-main/15 bg-[#f4f6f9]/60 px-4 py-8 text-center">
          <Camera className="h-7 w-7 text-primary/60" />
          <p className="mt-2 text-sm font-medium text-primary-main">
            Camera scanner is paused
          </p>
          <p className="mt-0.5 font-grotesk text-xs text-muted-foreground">
            Tap &ldquo;Open Scanner&rdquo; to scan attendee QR codes with your
            phone.
          </p>
        </div>
      )}
    </div>
  );
}
