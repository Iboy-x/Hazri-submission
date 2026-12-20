import { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeScannerState } from "html5-qrcode";
import { CameraOff } from "lucide-react";
import { Spinner } from "@/components/Loaders";

interface QrScannerProps {
  active: boolean;
  onScan: (decodedText: string) => void;
  onCameraError?: (message: string) => void;
}

/**
 * Thin, lifecycle-safe wrapper around html5-qrcode. The parent toggles
 * `active`; while active the device camera streams and decoded QR text is
 * passed to `onScan`. Handles permission errors with a graceful message so the
 * manual-entry fallback can take over.
 */
export function QrScanner({ active, onScan, onCameraError }: QrScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const idRef = useRef(`qr-${Math.random().toString(36).slice(2)}`);
  const startingRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [status, setStatus] = useState<"idle" | "starting" | "running" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function start() {
      if (startingRef.current) return;
      startingRef.current = true;
      setStatus("starting");
      try {
        const scanner = new Html5Qrcode(idRef.current, { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (vw, vh) => {
              const size = Math.floor(Math.min(vw, vh) * 0.72);
              return { width: size, height: size };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            onScanRef.current(decodedText);
          },
          () => {
            /* per-frame decode failure — ignore */
          }
        );
        if (cancelled) {
          await stop();
          return;
        }
        setStatus("running");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Unable to access the camera.";
        setErrorMsg(msg);
        setStatus("error");
        onCameraError?.(msg);
      } finally {
        startingRef.current = false;
      }
    }

    async function stop() {
      const scanner = scannerRef.current;
      if (!scanner) return;
      try {
        if (scanner.getState() === Html5QrcodeScannerState.SCANNING) {
          await scanner.stop();
        }
        scanner.clear();
      } catch {
        /* ignore stop errors */
      }
      scannerRef.current = null;
    }

    if (active) {
      start();
    } else {
      stop();
      setStatus("idle");
    }

    return () => {
      cancelled = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-900">
      <div id={idRef.current} ref={containerRef} className="h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />

      {status === "starting" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 text-slate-300">
          <Spinner className="h-6 w-6 text-white" />
          <p className="text-sm">Starting camera…</p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 px-6 text-center text-slate-300">
          <CameraOff className="h-8 w-8 text-slate-500" />
          <p className="text-sm font-medium text-slate-200">
            Camera unavailable
          </p>
          <p className="text-xs text-slate-400">
            {errorMsg || "Grant camera permission, or use manual entry below."}
          </p>
        </div>
      )}

      {status === "running" && (
        <>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-[72%] w-[72%] rounded-2xl border-2 border-primary/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-3 text-center text-xs font-medium text-white/90">
            Point the camera at a ticket QR code
          </div>
        </>
      )}
    </div>
  );
}
