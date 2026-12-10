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
import ControlStock from "./ControlStock";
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
  const [editando, setEditando] = useState(null); // el repuesto que se está editando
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

  // Si alguna foto falló, la ventana queda abierta mostrando el aviso
  function alActualizar({ nombre, completo }) {
    recargar();
    if (completo) {
      setEditando(null);
      setAviso(`"${nombre}" se actualizó.`);
    }
  }

  // El control de stock cambia el número en pantalla al instante;
  // el guardado en la base lo hace él mismo un momento después.
  const cambiarStockEnPantalla = useCallback((id, stock) => {
    setRepuestos((actuales) => actuales.map((r) => (r.id === id ? { ...r, stock } : r)));
  }, []);

  const guardarStock = useCallback((id, stock) => repositorio.cambiarStock(id, stock), []);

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
            accionesDe={(repuesto) => (
              <div className="flex flex-col gap-3">
                <ControlStock repuesto={repuesto} alCambiar={cambiarStockEnPantalla} guardar={guardarStock} />
                <div className="flex flex-wrap items-start gap-x-5 gap-y-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setAviso("");
                      setEditando(repuesto);
                    }}
                    className="underline underline-offset-4 decoration-1 cursor-pointer"
                  >
                    Editar
                  </button>
                  <BotonBorrar repuesto={repuesto} alBorrar={borrar} />
                </div>
              </div>
            )}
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

      <Ventana
        abierta={Boolean(editando)}
        alCerrar={() => setEditando(null)}
        titulo="Editar repuesto"
        subtitulo={editando?.codigo}
        ancha
        cerrarAfuera={false}
        bloqueada={guardando}
      >
        {/* "key": al editar otro repuesto, el formulario empieza de cero con sus datos */}
        {editando && (
          <FormularioRepuesto
            key={editando.id}
            repuesto={editando}
            alGuardar={alActualizar}
            alCambiarGuardando={setGuardando}
          />
        )}
      </Ventana>
    </>
  );
}
