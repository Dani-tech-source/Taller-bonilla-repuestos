"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import FormularioRepuesto from "./FormularioRepuesto";
import ListaRepuestosAdmin from "./ListaRepuestosAdmin";

// Panel de administración. Solo se muestra con sesión iniciada;
// sin sesión, se redirige a /login sin mostrar nada privado.
export default function Admin() {
  const router = useRouter();
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Revisar si ya hay una sesión iniciada y escuchar cambios (login / logout)
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSesion(data.session))
      .catch(() => setSesion(null))
      .finally(() => setCargando(false));

    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  // Sin sesión (o al cerrarla), ir al inicio de sesión
  useEffect(() => {
    if (!cargando && !sesion) router.replace("/login");
  }, [cargando, sesion, router]);

  if (cargando || !sesion) {
    return <p className="p-6 text-gray-500">Cargando…</p>;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white px-6 py-6 text-center">
        <h1 className="text-2xl font-bold">Administración</h1>
        <p className="text-gray-300 text-sm mt-1">Repuestos Taller Bonilla</p>
      </header>

      <section className="max-w-md mx-auto px-4 py-8">
        <PanelAdmin correo={sesion.user.email} />
      </section>
    </main>
  );
}

function PanelAdmin({ correo }) {
  // Sube de 1 en 1 cada vez que se guarda un repuesto, para recargar la lista
  const [version, setVersion] = useState(0);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2 text-sm">
        <p className="text-gray-700">
          Sesión: <strong>{correo}</strong>
        </p>
        <button
          onClick={() => supabase.auth.signOut()}
          className="border border-gray-300 rounded px-3 py-1"
        >
          Cerrar sesión
        </button>
      </div>

      <FormularioRepuesto alGuardar={() => setVersion(version + 1)} />

      <hr className="border-gray-200" />

      <ListaRepuestosAdmin version={version} />
    </div>
  );
}