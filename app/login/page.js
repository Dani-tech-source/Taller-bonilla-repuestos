"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import Encabezado from "../componentes/Encabezado";

// Página de inicio de sesión del administrador.
// El formulario se muestra de inmediato; si ya hay sesión, se va directo al panel.
export default function Login() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Si ya hay una sesión iniciada, no tiene sentido mostrar el login
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session) router.replace("/admin");
      })
      .catch(() => {});
  }, [router]);

  async function iniciarSesion(evento) {
    evento.preventDefault();
    setError("");
    setEnviando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: correo,
      password: contrasena,
    });

    if (error) {
      setError("Correo o contraseña incorrectos.");
      setEnviando(false);
      return;
    }

    router.replace("/admin");
  }

  const estiloEtiqueta = "flex flex-col gap-1.5 text-sm text-suave";
  const estiloCampo =
    "border border-plata bg-white px-3 py-2.5 text-base text-tinta outline-none focus:border-negro";

  return (
    <div className="min-h-screen flex flex-col bg-niebla">
      <Encabezado />

      <main className="flex-1 w-full max-w-sm mx-auto px-5 py-12">
        <form onSubmit={iniciarSesion} className="bg-white p-6 sm:p-8 flex flex-col gap-5">
          <div>
            <h2 className="font-serif font-semibold text-3xl">Acceso del taller</h2>
            <p className="text-sm text-suave mt-1">Para publicar y administrar repuestos.</p>
          </div>

          <label className={estiloEtiqueta}>
            Correo
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className={estiloCampo}
            />
          </label>

          <label className={estiloEtiqueta}>
            Contraseña
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              className={estiloCampo}
            />
          </label>

          {error && <p className="text-sm text-agotado">{error}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="bg-negro text-white px-4 py-3 font-medium cursor-pointer disabled:opacity-50"
          >
            {enviando ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </main>
    </div>
  );
}
