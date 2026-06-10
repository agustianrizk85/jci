import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

/**
 * Chrome's beforeinstallprompt event — non-standard, only on Chromium browsers.
 * iOS Safari doesn't fire this; we surface a lightweight hint instead.
 */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Permanen — sekali install, tidak pernah tampil lagi.
const INSTALLED_KEY = "jci-tracker-pwa-installed";
const DISMISS_KEY = "jci-tracker-pwa-prompt-dismissed-at";
const DISMISS_COOLDOWN_DAYS = 7;

function markInstalled() {
  try {
    localStorage.setItem(INSTALLED_KEY, "1");
  } catch {
    // ignore
  }
}

function isAlreadyInstalled(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  if ((window.navigator as Navigator & { standalone?: boolean }).standalone) return true;
  try {
    return localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
}

export default function PwaInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(() => {
    const yes = isAlreadyInstalled();
    if (yes) {
      try { markInstalled(); } catch { /* ignore */ }
    }
    return yes;
  });

  useEffect(() => {
    if (installed) return;
    if (wasRecentlyDismissed()) return;

    // Chrome desktop/Android: detect installed via getInstalledRelatedApps
    const nav = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<unknown[]>;
    };
    if (typeof nav.getInstalledRelatedApps === "function") {
      nav.getInstalledRelatedApps()
        .then((apps) => {
          if (apps.length > 0) {
            markInstalled();
            setInstalled(true);
          }
        })
        .catch(() => {});
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      // Double-check: kalau sebenarnya sudah installed (mis. buka via bookmark
      // setelah install), jangan tampilkan banner.
      if (isAlreadyInstalled()) {
        markInstalled();
        setInstalled(true);
        return;
      }
      setDeferred(event as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => {
      markInstalled();
      setInstalled(true);
      setVisible(false);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    // Pantau perubahan display-mode (mis. user buka via icon home screen)
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        markInstalled();
        setInstalled(true);
        setVisible(false);
      }
    };
    mq?.addEventListener?.("change", onDisplayChange);

    // iOS Safari fallback — no prompt event, just show install hint.
    let iosTimer: number | undefined;
    if (isIosSafari()) {
      iosTimer = window.setTimeout(() => {
        if (!isAlreadyInstalled()) {
          setShowIosHint(true);
          setVisible(true);
        }
      }, 1500);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      mq?.removeEventListener?.("change", onDisplayChange);
      if (iosTimer) window.clearTimeout(iosTimer);
    };
  }, [installed]);

  const handleInstall = async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      const result = await deferred.userChoice;
      if (result.outcome === "accepted") {
        markInstalled();
        setInstalled(true);
        setVisible(false);
      } else {
        markDismissed();
        setVisible(false);
      }
    } finally {
      setDeferred(null);
    }
  };

  const handleClose = () => {
    markDismissed();
    setVisible(false);
  };

  if (installed || !visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pointer-events-none">
      <div
        role="dialog"
        aria-label="Install JCI Tracker"
        className="pointer-events-auto w-full max-w-md rounded-2xl bg-neutral-900 text-white shadow-2xl ring-1 ring-white/10 animate-in fade-in slide-in-from-bottom-4 duration-300"
      >
        <div className="flex items-start gap-3 p-4">
          <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-400/15 flex items-center justify-center ring-1 ring-amber-300/30">
            <Smartphone className="w-5 h-5 text-amber-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">Install JCI Tracker</p>
            <p className="text-xs text-neutral-300 mt-0.5">
              {showIosHint
                ? "Buka menu Share lalu pilih \"Add to Home Screen\""
                : "Akses lebih cepat langsung dari layar utama"}
            </p>
          </div>
          <button
            onClick={handleClose}
            aria-label="Tutup"
            className="shrink-0 -mr-1 -mt-1 p-1 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {!showIosHint && (
          <div className="px-4 pb-4">
            <button
              onClick={handleInstall}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 transition-colors text-neutral-900 font-semibold text-sm py-2.5"
            >
              <Download className="w-4 h-4" />
              Install Aplikasi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  // Exclude in-app browsers (Chrome on iOS uses CriOS) — those can't install.
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

function wasRecentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    const ageMs = Date.now() - ts;
    return ageMs < DISMISS_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // ignore (private mode etc.)
  }
}
