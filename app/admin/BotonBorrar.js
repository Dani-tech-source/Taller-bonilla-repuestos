"use client";

import { useState } from "react";

// Botón "Borrar" de cada tarjeta en modo administrador.
// Pide confirmación antes de borrar, para evitar borrar por accidente.
export default function BotonBorrar({ repuesto, alBorrar }) {
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState("");

  async function borrar() {
    setBorrando(true);
    setError("");
    try {
      await alBorrar(repuesto); // si sale bien, la tarjeta desaparece
    } catch (e) {
      setError(e.message);
      setBorrando(false);
      setConfirmando(false);
    }
  }

  if (!confirmando) {
    return (
      <div className="text-sm">
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className="text-agotado underline underline-offset-4 decoration-1 cursor-pointer"
        >
          Borrar
        </button>
        {error && <p className="text-agotado mt-1">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full bg-[#f8eded] p-3 text-sm">
      <p className="text-agotado">¿Borrar este repuesto y sus fotos?</p>
      <div className="flex gap-2 mt-2">
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          disabled={borrando}
          className="border border-plata bg-white px-3 py-1.5 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={borrar}
          disabled={borrando}
          className="bg-agotado text-white px-3 py-1.5 cursor-pointer disabled:opacity-50"
        >
          {borrando ? "Borrando…" : "Sí, borrar"}
        </button>
      </div>
    </div>
  );
}
