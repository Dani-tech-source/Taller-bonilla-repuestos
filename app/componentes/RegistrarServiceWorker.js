"use client";

import { useEffect } from "react";

// Registra el service worker (public/sw.js) para que la página funcione como PWA.
// Solo en producción: en desarrollo guardaría versiones viejas y confundiría al programar.
export default function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Si no se puede registrar, la página sigue funcionando normal (solo sin modo sin conexión)
    });
  }, []);

  return null;
}
