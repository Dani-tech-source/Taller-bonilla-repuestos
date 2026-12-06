// Acceso a los datos de los repuestos (patrón repositorio).
//
// Este archivo NO importa Supabase: recibe la base de datos como parámetro
// (inyección de dependencias). Así la lógica no queda "soldada" a Supabase
// y en los tests se puede usar una base de datos falsa.

export function crearRepositorioRepuestos(db) {
  return {
    // Todos los repuestos con sus modelos, para el catálogo público
    async listarCatalogo() {
      const { data, error } = await db
        .from("repuestos")
        .select("id, codigo, nombre, precio, stock, categoria, repuesto_modelos(modelo)")
        .order("nombre");

      if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
      return data;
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

    // Guarda el repuesto y después sus modelos compatibles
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
        const { error: errorModelos } = await db
          .from("repuesto_modelos")
          .insert(modelos.map((modelo) => ({ repuesto_id: nuevo.id, modelo })));

        if (errorModelos) {
          throw new Error(`El repuesto se guardó, pero los modelos no: ${errorModelos.message}`);
        }
      }

      return nuevo.id;
    },

    // Borra un repuesto (sus modelos se borran solos por "on delete cascade")
    async borrar(id) {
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