// Acceso a los datos de los repuestos (patrón repositorio).
//
// Este archivo NO importa Supabase: recibe la base de datos como parámetro
// (inyección de dependencias). Así la lógica no queda "soldada" a Supabase
// y en los tests se puede usar una base de datos falsa.
//
// También "traduce" la forma de la base de datos (tablas normalizadas) a la
// forma simple que usan las páginas: { ..., categoria: "Frenos", modelos: [...], fotos: [...] }.

import { rutaFoto, TIPO_FOTO } from "./fotos.js";

// Carpeta de Supabase Storage donde se guardan las fotos
const BUCKET_FOTOS = "fotos-repuestos";

// Convierte una fila de la base (con sus tablas unidas) en un repuesto simple
function aRepuesto({ categorias, repuesto_modelos, fotos_repuesto, ...resto }) {
  return {
    ...resto,
    categoria: categorias?.nombre ?? null,
    modelos: (repuesto_modelos ?? [])
      .map((enlace) => enlace.modelos?.nombre)
      .filter(Boolean)
      .sort(),
    fotos: [...(fotos_repuesto ?? [])]
      .sort((a, b) => a.orden - b.orden)
      .map((foto) => foto.url),
  };
}

export function crearRepositorioRepuestos(db) {
  return {
    // Todos los repuestos con su categoría y modelos, para el catálogo público
    async listarCatalogo() {
      const { data, error } = await db
        .from("repuestos")
        .select(
          "id, codigo, nombre, precio, stock, categorias(nombre), repuesto_modelos(modelos(nombre)), fotos_repuesto(url, orden)"
        )
        .order("nombre");

      if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
      return data.map(aRepuesto);
    },

    // Los más nuevos primero, para la lista del administrador
    async listarRecientes() {
      const { data, error } = await db
        .from("repuestos")
        .select("id, codigo, nombre, precio, stock")
        .order("created_at", { ascending: false });

      if (error) throw new Error(`No se pudo cargar la lista: ${error.message}`);
      return data;
    },

    // Categorías para el formulario (vienen de la base, no del código)
    async listarCategorias() {
      const { data, error } = await db.from("categorias").select("id, nombre").order("nombre");

      if (error) throw new Error(`No se pudieron cargar las categorías: ${error.message}`);
      return data;
    },

    // Guarda el repuesto, busca o crea sus modelos y los enlaza
    async crear(datos, modelos) {
      const { data: nuevo, error } = await db
        .from("repuestos")
        .insert(datos)
        .select("id")
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error(`Ya existe un repuesto con el código ${datos.codigo}.`);
        }
        throw new Error(`No se pudo guardar: ${error.message}`);
      }

      if (modelos.length > 0) {
        // "upsert": si el modelo ya existe lo reutiliza, si no lo crea. Devuelve sus id.
        const { data: filasModelos, error: errorModelos } = await db
          .from("modelos")
          .upsert(modelos.map((nombre) => ({ nombre })), { onConflict: "nombre" })
          .select("id");

        if (errorModelos) {
          throw new Error(`El repuesto se guardó, pero los modelos no: ${errorModelos.message}`);
        }

        const { error: errorEnlaces } = await db
          .from("repuesto_modelos")
          .insert(filasModelos.map((modelo) => ({ repuesto_id: nuevo.id, modelo_id: modelo.id })));

        if (errorEnlaces) {
          throw new Error(`El repuesto se guardó, pero los modelos no: ${errorEnlaces.message}`);
        }
      }

      return nuevo.id;
    },

    // Sube una foto ya comprimida y la enlaza al repuesto. Devuelve su dirección pública.
    async subirFoto(repuestoId, archivo, orden, ahora = Date.now()) {
      const ruta = rutaFoto(repuestoId, orden, ahora);
      const archivos = db.storage.from(BUCKET_FOTOS);

      const { error: errorSubida } = await archivos.upload(ruta, archivo, { contentType: TIPO_FOTO });
      if (errorSubida) throw new Error(`No se pudo subir la foto: ${errorSubida.message}`);

      const url = archivos.getPublicUrl(ruta).data.publicUrl;

      const { error } = await db
        .from("fotos_repuesto")
        .insert({ repuesto_id: repuestoId, url, ruta, orden });

      if (error) {
        // Sin fila en la tabla, el archivo quedaría huérfano: se borra
        await archivos.remove([ruta]);
        throw new Error(`No se pudo guardar la foto: ${error.message}`);
      }

      return url;
    },

    // Borra un repuesto. Sus modelos enlazados y filas de fotos se borran solos
    // ("on delete cascade"), pero los ARCHIVOS de las fotos hay que borrarlos aparte.
    async borrar(id) {
      // Primero se anotan las rutas, porque al borrar el repuesto desaparecen las filas
      const { data: fotos } = await db.from("fotos_repuesto").select("ruta").eq("repuesto_id", id);

      const { data, error } = await db
        .from("repuestos")
        .delete()
        .eq("id", id)
        .select("id");

      if (error) throw new Error(`No se pudo borrar: ${error.message}`);

      // Si RLS no lo permite, Supabase no da error: simplemente no borra nada
      if (data.length === 0) {
        throw new Error("No se borró. Revisá que tengás la sesión iniciada.");
      }

      const rutas = (fotos ?? []).map((foto) => foto.ruta);
      if (rutas.length > 0) {
        const { error: errorArchivos } = await db.storage.from(BUCKET_FOTOS).remove(rutas);
        if (errorArchivos) {
          throw new Error(`El repuesto se borró, pero las fotos no: ${errorArchivos.message}`);
        }
      }
    },

    // Comprueba que la base de datos responde (para el healthcheck).
    // "head: true" solo cuenta las filas, sin descargar datos.
    async comprobarConexion() {
      const { count, error } = await db
        .from("repuestos")
        .select("id", { count: "exact", head: true });

      if (error) throw new Error(`La base de datos no responde: ${error.message}`);
      return { repuestos: count };
    },
  };
}
