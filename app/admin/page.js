"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { repositorio } from "../../lib/repositorio";
import Encabezado from "../componentes/Encabezado";
import Catalogo from "../componentes/Catalogo";
import PiePagina from "../componentes/PiePagina";
import Ventana from "../componentes/Ventana";
import BarraAdmin from "./BarraAdmin";
import BotonBorrar from "./BotonBorrar";
import FormularioRepuesto from "./FormularioRepuesto";

// Modo administrador: el mismo catálogo que ve el cliente, con controles extra.
// Solo se muestra con sesión iniciada; sin sesión, se redirige a /login.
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

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Encabezado />
      {cargando || !sesion ? (
        <p className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-6 py-10 text-suave">Cargando…</p>
      ) : (
        <PanelAdmin correo={sesion.user.email} />
      )}
      <PiePagina />
    </div>
  );
}

function PanelAdmin({ correo }) {
  const [repuestos, setRepuestos] = useState(null);
  const [error, setError] = useState("");
  const [agregando, setAgregando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");

  const recargar = useCallback(() => {
    repositorio
      .listarCatalogo()
      .then(setRepuestos)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  // Al guardar: recargar el catálogo; si todo salió bien, cerrar la ventana.
  // Si alguna foto falló, la ventana queda abierta mostrando el aviso.
  function alGuardar({ nombre, completo }) {
    recargar();
    if (completo) {
      setAgregando(false);
      setAviso(`"${nombre}" se guardó en el catálogo.`);
    }
  }

  async function borrar(repuesto) {
    await repositorio.borrar(repuesto.id);
    setRepuestos((actuales) => actuales.filter((r) => r.id !== repuesto.id));
    setAviso(`"${repuesto.nombre}" se borró del catálogo.`);
  }

  return (
    <>
      <BarraAdmin
        correo={correo}
        alAgregar={() => {
          setAviso("");
          setAgregando(true);
        }}
        alSalir={() => supabase.auth.signOut()}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-10">
        {aviso && (
          <div className="mb-6 bg-niebla px-4 py-3 text-sm flex justify-between gap-4" role="status">
            <span>{aviso}</span>
            <button type="button" onClick={() => setAviso("")} aria-label="Cerrar aviso" className="cursor-pointer">
              ×
            </button>
          </div>
        )}

        {error && <p className="text-agotado">No se pudo cargar el catálogo: {error}</p>}
        {!error && !repuestos && <p className="text-suave">Cargando repuestos…</p>}
        {repuestos && (
          <Catalogo
            repuestos={repuestos}
            accionesDe={(repuesto) => <BotonBorrar repuesto={repuesto} alBorrar={borrar} />}
          />
        )}
      </main>

      <Ventana
        abierta={agregando}
        alCerrar={() => setAgregando(false)}
        titulo="Agregar repuesto"
        ancha
        cerrarAfuera={false}
        bloqueada={guardando}
      >
        <FormularioRepuesto alGuardar={alGuardar} alCambiarGuardando={setGuardando} />
      </Ventana>
    </>
  );
}
