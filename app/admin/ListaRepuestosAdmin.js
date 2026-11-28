"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { formatearPrecio } from "../../lib/formato";

// Lista de repuestos publicados con opción de borrarlos.
// "version" cambia cada vez que se guarda un repuesto nuevo, para recargar la lista.
export default function ListaRepuestosAdmin({ version }) {
  const [repuestos, setRepuestos] = useState([]);
  const [error, setError] = useState("");
  const [confirmando, setConfirmando] = useState(null); // id del repuesto a borrar
  const [borrando, setBorrando] = useState(false);

  useEffect(() => {
    supabase
      .from("repuestos")
      .select("id, codigo, nombre, precio, stock")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setError(`No se pudo cargar la lista: ${error.message}`);
        } else {
          setRepuestos(data);
        }
      });
  }, [version]);

  async function borrar(repuesto) {
    setBorrando(true);
    setError("");

    // Sus modelos compatibles se borran solos (on delete cascade en la base de datos)
    const { data, error } = await supabase
      .from("repuestos")
      .delete()
      .eq("id", repuesto.id)
      .select("id");

    if (error) {
      setError(`No se pudo borrar: ${error.message}`);
    } else if (data.length === 0) {
      // Si RLS no lo permite, Supabase no da error: simplemente no borra nada
      setError("No se borró. Revisá que tengás la sesión iniciada.");
    } else {
      setRepuestos(repuestos.filter((r) => r.id !== repuesto.id));
    }

    setConfirmando(null);
    setBorrando(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-semibold text-gray-900">
        Repuestos publicados ({repuestos.length})
      </h2>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="flex flex-col divide-y divide-gray-200 border border-gray-200 rounded">
        {repuestos.map((r) => (
          <li key={r.id} className="p-3 flex flex-col gap-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-gray-900">{r.nombre}</p>
                <p className="text-gray-500">
                  {r.codigo} · {formatearPrecio(r.precio)} · Stock: {r.stock}
                </p>
              </div>

              {confirmando !== r.id && (
                <button
                  onClick={() => setConfirmando(r.id)}
                  className="shrink-0 text-red-700 border border-red-200 rounded px-3 py-1"
                >
                  Borrar
                </button>
              )}
            </div>

            {/* Confirmación antes de borrar, para evitar borrar por accidente */}
            {confirmando === r.id && (
              <div className="flex items-center justify-between gap-2 bg-red-50 rounded p-2">
                <span className="text-red-700">¿Borrar este repuesto?</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmando(null)}
                    disabled={borrando}
                    className="border border-gray-300 bg-white rounded px-3 py-1"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => borrar(r)}
                    disabled={borrando}
                    className="bg-red-600 text-white rounded px-3 py-1 disabled:opacity-50"
                  >
                    {borrando ? "Borrando…" : "Sí, borrar"}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}