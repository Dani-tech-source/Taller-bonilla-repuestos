"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { CATEGORIAS, limpiarModelos, validarRepuesto } from "../../lib/repuestos";

const VACIO = {
  nombre: "",
  codigo: "",
  precio: "",
  stock: "1",
  categoria: "",
  modelos: "",
};

export default function FormularioRepuesto({ alGuardar }) {
  const [campos, setCampos] = useState(VACIO);
  const [errores, setErrores] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Actualiza un campo del formulario por su nombre
  function cambiar(evento) {
    setCampos({ ...campos, [evento.target.name]: evento.target.value });
  }

  async function guardar(evento) {
    evento.preventDefault();
    setMensaje("");

    const { errores, datos } = validarRepuesto(campos);
    setErrores(errores);
    if (errores.length > 0) return;

    setGuardando(true);

    // 1. Guardar el repuesto y obtener su id
    const { data: nuevo, error } = await supabase
      .from("repuestos")
      .insert(datos)
      .select("id")
      .single();

    if (error) {
      setErrores([
        error.code === "23505"
          ? `Ya existe un repuesto con el código ${datos.codigo}.`
          : `No se pudo guardar: ${error.message}`,
      ]);
      setGuardando(false);
      return;
    }

    // 2. Guardar los modelos compatibles enlazados a ese id
    const modelos = limpiarModelos(campos.modelos);
    if (modelos.length > 0) {
      const { error: errorModelos } = await supabase
        .from("repuesto_modelos")
        .insert(modelos.map((modelo) => ({ repuesto_id: nuevo.id, modelo })));

      if (errorModelos) {
        setErrores([
          `El repuesto se guardó, pero los modelos no: ${errorModelos.message}`,
        ]);
        setGuardando(false);
        return;
      }
    }

    setMensaje(`"${datos.nombre}" se guardó en el catálogo.`);
        alGuardar?.();
    setCampos(VACIO);
    setGuardando(false);
  }

  const estiloCampo = "border border-gray-300 rounded px-3 py-2";
  const estiloEtiqueta = "flex flex-col gap-1 text-sm text-gray-700";

  return (
    <form onSubmit={guardar} className="flex flex-col gap-4">
      <h2 className="font-semibold text-gray-900">Agregar repuesto</h2>

      <label className={estiloEtiqueta}>
        Nombre *
        <input name="nombre" value={campos.nombre} onChange={cambiar} className={estiloCampo} />
      </label>

      <label className={estiloEtiqueta}>
        Código *
        <input name="codigo" value={campos.codigo} onChange={cambiar} className={estiloCampo} />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className={estiloEtiqueta}>
          Precio (L)
          <input
            name="precio"
            type="number"
            min="0"
            step="0.01"
            placeholder="Vacío = consultar"
            value={campos.precio}
            onChange={cambiar}
            className={estiloCampo}
          />
        </label>

        <label className={estiloEtiqueta}>
          Stock *
          <input
            name="stock"
            type="number"
            min="0"
            step="1"
            value={campos.stock}
            onChange={cambiar}
            className={estiloCampo}
          />
        </label>
      </div>

      <label className={estiloEtiqueta}>
        Categoría *
        <select name="categoria" value={campos.categoria} onChange={cambiar} className={estiloCampo}>
          <option value="">Escogé una…</option>
          {CATEGORIAS.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </select>
      </label>

      <label className={estiloEtiqueta}>
        Modelos compatibles (uno por línea)
        <textarea
          name="modelos"
          rows={4}
          placeholder={"Mercedes-Benz C230\nMercedes-Benz C300"}
          value={campos.modelos}
          onChange={cambiar}
          className={estiloCampo}
        />
      </label>

      {errores.length > 0 && (
        <ul className="text-sm text-red-600 list-disc list-inside">
          {errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      {mensaje && <p className="text-sm text-green-700">{mensaje}</p>}

      <button
        type="submit"
        disabled={guardando}
        className="bg-gray-900 text-white rounded px-4 py-2 font-medium disabled:opacity-50"
      >
        {guardando ? "Guardando…" : "Guardar repuesto"}
      </button>
    </form>
  );
}