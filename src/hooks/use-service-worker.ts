import { useEffect, useRef } from "react";

/**
 * Register service worker with aggressive update detection:
 * - Skip in dev mode (Vite serves SW that would conflict)
 * - When new SW installs → trigger SKIP_WAITING automatically
 * - Auto-reload when new SW takes over (controllerchange)
 * - Check for updates every 1 hour
 */
export function useServiceWorker() {
  const refreshing = useRef(false);
  const updateTriggered = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (import.meta.env.DEV) return;

    const triggerSkipWaiting = (reg: ServiceWorkerRegistration) => {
      if (updateTriggered.current) return;
      updateTriggered.current = true;
      reg.waiting?.postMessage("SKIP_WAITING");
    };

    const onLoad = () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          if (registration.waiting && navigator.serviceWorker.controller) {
            triggerSkipWaiting(registration);
          }
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (!newWorker) return;
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                triggerSkipWaiting(registration);
              }
            });
          });
          // Cek update tiap 1 jam (kalau tab terbuka lama)
          setInterval(
            () => registration.update().catch(() => {}),
            60 * 60 * 1000,
          );
        })
        .catch((error) => {
          console.warn("Service worker registration failed:", error);
        });
    };

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing.current) return;
      refreshing.current = true;
      window.location.reload();
    });

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad);
      return () => window.removeEventListener("load", onLoad);
    }
  }, []);
}
