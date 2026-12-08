"use client";

import { useEffect, useState } from "react";
import { repositorio } from "../../lib/repositorio";
import { limpiarModelos, validarRepuesto } from "../../lib/repuestos";
import { comprimirImagen } from "./comprimirImagen";
import SelectorFotos from "./SelectorFotos";

const VACIO = {
  nombre: "",
  codigo: "",
  precio: "",
  stock: "1",
  categoriaId: "",
  modelos: "",
};

export default function FormularioRepuesto({ alGuardar }) {
  const [campos, setCampos] = useState(VACIO);
  const [errores, setErrores] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [categorias, setCategorias] = useState([]);
  const [fotos, setFotos] = useState([]);
  const [progreso, setProgreso] = useState("");

  // Las categorías vienen de la base de datos: agregar una nueva no requiere cambiar el código
  useEffect(() => {
    repositorio
      .listarCategorias()
      .then(setCategorias)
      .catch((error) => setErrores([error.message]));
  }, []);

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

    let repuestoId;
    try {
      repuestoId = await repositorio.crear(datos, limpiarModelos(campos.modelos));
    } catch (error) {
      setErrores([error.message]);
      setGuardando(false);
      return;
    }

    // Comprimir y subir cada foto. Si una falla, el repuesto igual queda guardado.
    const fallidas = [];
    for (const [indice, foto] of fotos.entries()) {
      setProgreso(`Subiendo foto ${indice + 1} de ${fotos.length}…`);
      try {
        const comprimida = await comprimirImagen(foto.archivo);
        await repositorio.subirFoto(repuestoId, comprimida, indice);
      } catch {
        fallidas.push(indice + 1);
      }
    }
    setProgreso("");

    if (fallidas.length > 0) {
      setErrores([
        `"${datos.nombre}" se guardó, pero no se pudo subir la foto ${fallidas.join(", ")}.`,
      ]);
    } else {
      setMensaje(`"${datos.nombre}" se guardó en el catálogo.`);
    }

    fotos.forEach((foto) => URL.revokeObjectURL(foto.vista));
    setFotos([]);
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
        <select name="categoriaId" value={campos.categoriaId} onChange={cambiar} className={estiloCampo}>
          <option value="">Escogé una…</option>
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>
              {categoria.nombre}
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

      <SelectorFotos fotos={fotos} alCambiar={setFotos} deshabilitado={guardando} />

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
        {guardando ? progreso || "Guardando…" : "Guardar repuesto"}
      </button>
    </form>
  );
}