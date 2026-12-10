"use client";

import { useEffect, useState } from "react";
import { repositorio } from "../../lib/repositorio";
import { camposDeRepuesto, limpiarModelos, validarRepuesto } from "../../lib/repuestos";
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

// Formulario para AGREGAR un repuesto con sus fotos, o para EDITAR uno que ya existe
// (si recibe "repuesto"). Las reglas de validación son las mismas en los dos casos.
// Avisa con alGuardar({ nombre, completo }) — "completo" es falso si alguna foto no se subió.
// alCambiarGuardando avisa mientras se guarda, para que la ventana no se pueda cerrar.
export default function FormularioRepuesto({ repuesto, alGuardar, alCambiarGuardando }) {
  const editando = Boolean(repuesto);
  const [campos, setCampos] = useState(() => (editando ? camposDeRepuesto(repuesto, []) : VACIO));
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [categorias, setCategorias] = useState([]);
  const [fotos, setFotos] = useState([]);
  const [progreso, setProgreso] = useState("");

  // Las categorías vienen de la base de datos: agregar una nueva no requiere cambiar el código
  useEffect(() => {
    repositorio
      .listarCategorias()
      .then((lista) => {
        setCategorias(lista);
        // Al editar, escoger la categoría del repuesto cuando ya se conocen sus id
        if (repuesto) {
          setCampos((actuales) => ({ ...actuales, categoriaId: camposDeRepuesto(repuesto, lista).categoriaId }));
        }
      })
      .catch((error) => setErrores([error.message]));
  }, [repuesto]);

  // Actualiza un campo del formulario por su nombre
  function cambiar(evento) {
    setCampos({ ...campos, [evento.target.name]: evento.target.value });
  }

  async function guardar(evento) {
    evento.preventDefault();

    const { errores, datos } = validarRepuesto(campos);
    setErrores(errores);
    if (errores.length > 0) return;

    setGuardando(true);
    alCambiarGuardando?.(true);

    if (editando) {
      try {
        await repositorio.actualizar(repuesto.id, datos, limpiarModelos(campos.modelos));
      } catch (error) {
        setErrores([error.message]);
        setGuardando(false);
        alCambiarGuardando?.(false);
        return;
      }
      setGuardando(false);
      alCambiarGuardando?.(false);
      alGuardar?.({ nombre: datos.nombre, completo: true });
      return;
    }

    let repuestoId;
    try {
      repuestoId = await repositorio.crear(datos, limpiarModelos(campos.modelos));
    } catch (error) {
      setErrores([error.message]);
      setGuardando(false);
      alCambiarGuardando?.(false);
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
    }

    fotos.forEach((foto) => URL.revokeObjectURL(foto.vista));
    setFotos([]);
    setCampos(VACIO);
    setGuardando(false);
    alCambiarGuardando?.(false);
    alGuardar?.({ nombre: datos.nombre, completo: fallidas.length === 0 });
  }

  const estiloCampo =
    "border border-plata bg-white px-3 py-2.5 text-base text-tinta outline-none focus:border-negro";
  const estiloEtiqueta = "flex flex-col gap-1.5 text-sm text-suave";

  return (
    <form onSubmit={guardar} className="flex flex-col gap-5">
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
            placeholder="Opcional"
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

      {editando ? (
        <FotosActuales fotos={repuesto.fotos} />
      ) : (
        <SelectorFotos fotos={fotos} alCambiar={setFotos} deshabilitado={guardando} />
      )}

      {errores.length > 0 && (
        <ul className="text-sm text-agotado list-disc list-inside">
          {errores.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}

      <button
        type="submit"
        disabled={guardando}
        className="bg-negro text-white px-4 py-3 font-medium cursor-pointer disabled:opacity-50"
      >
        {guardando ? progreso || "Guardando…" : editando ? "Guardar cambios" : "Guardar repuesto"}
      </button>
    </form>
  );
}

// Al editar, las fotos se muestran pero todavía no se pueden cambiar (siguiente versión)
function FotosActuales({ fotos }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm text-suave">
      Fotos
      {fotos.length > 0 ? (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {fotos.map((url, indice) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt={`Foto ${indice + 1}`} className="w-full aspect-square object-cover bg-niebla" />
          ))}
        </div>
      ) : (
        <p>Este repuesto no tiene fotos.</p>
      )}
      <p className="text-xs">Las fotos todavía no se pueden cambiar desde aquí.</p>
    </div>
  );
}