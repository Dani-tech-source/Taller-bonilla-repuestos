// Tests del repositorio de repuestos usando una base de datos FALSA.
// Gracias a la inyección de dependencias no hace falta conectarse a Supabase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { crearRepositorioRepuestos } from "../lib/repositorioRepuestos.js";

// Imita la forma de usar Supabase: db.from("tabla").insert(...).select(...)...
// "respuestas" dice qué devolver para cada "tabla.operación".
// "llamadas" guarda lo que el repositorio le pidió, para revisarlo en el test.
function crearDbFalsa(respuestas = {}) {
  const llamadas = [];

  return {
    llamadas,
    // Imita Supabase Storage: db.storage.from("bucket").upload(...) / remove(...) / getPublicUrl(...)
    storage: {
      from(bucket) {
        return {
          upload: async (ruta, archivo, opciones) => {
            llamadas.push({ tabla: `storage:${bucket}`, operacion: "upload", ruta, archivo, opciones });
            return respuestas["storage.upload"] ?? { data: { path: ruta }, error: null };
          },
          remove: async (rutas) => {
            llamadas.push({ tabla: `storage:${bucket}`, operacion: "remove", rutas });
            return respuestas["storage.remove"] ?? { data: [], error: null };
          },
          getPublicUrl: (ruta) => ({ data: { publicUrl: `https://fotos.test/${bucket}/${ruta}` } }),
        };
      },
    },
    from(tabla) {
      const consulta = { tabla, operacion: "select", datos: null, filtro: null };
      llamadas.push(consulta);

      const cadena = {
        select: () => cadena,
        order: () => cadena,
        single: () => cadena,
        eq: (_columna, valor) => {
          consulta.filtro = valor;
          return cadena;
        },
        insert: (datos) => {
          consulta.operacion = "insert";
          consulta.datos = datos;
          return cadena;
        },
        upsert: (datos) => {
          consulta.operacion = "upsert";
          consulta.datos = datos;
          return cadena;
        },
        update: (datos) => {
          consulta.operacion = "update";
          consulta.datos = datos;
          return cadena;
        },
        delete: () => {
          consulta.operacion = "delete";
          return cadena;
        },
        // .in("id", [1, 2]): guarda la lista de id
        in: (_columna, valores) => {
          consulta.filtroLista = valores;
          return cadena;
        },
        // .not("modelo_id", "in", "(5,6)"): guarda qué se excluye
        not: (_columna, _operador, valor) => {
          consulta.excluir = valor;
          return cadena;
        },
        // Permite usar "await" sobre la cadena, igual que con Supabase
        then: (resolver) =>
          resolver(respuestas[`${tabla}.${consulta.operacion}`] ?? { data: [], error: null }),
      };

      return cadena;
    },
  };
}

const datos = { nombre: "Bomba de agua", codigo: "P1511", precio: 4050, stock: 1, categoria_id: 3 };

test("crear guarda el repuesto, busca o crea sus modelos y los enlaza", async () => {
  const db = crearDbFalsa({
    "repuestos.insert": { data: { id: 99 }, error: null },
    "modelos.upsert": { data: [{ id: 5 }, { id: 6 }], error: null },
  });
  const repositorio = crearRepositorioRepuestos(db);

  const id = await repositorio.crear(datos, ["Mercedes-Benz C230", "Mercedes-Benz C280"]);

  assert.equal(id, 99);
  assert.deepEqual(db.llamadas[1].datos, [
    { nombre: "Mercedes-Benz C230" },
    { nombre: "Mercedes-Benz C280" },
  ]);
  assert.deepEqual(db.llamadas[2].datos, [
    { repuesto_id: 99, modelo_id: 5 },
    { repuesto_id: 99, modelo_id: 6 },
  ]);
});

test("crear avisa si no se pudieron guardar los modelos", async () => {
  const db = crearDbFalsa({
    "repuestos.insert": { data: { id: 99 }, error: null },
    "modelos.upsert": { data: null, error: { message: "sin permiso" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).crear(datos, ["Mercedes-Benz C230"]),
    /los modelos no: sin permiso/
  );
});

test("crear avisa si no se pudieron enlazar los modelos", async () => {
  const db = crearDbFalsa({
    "repuestos.insert": { data: { id: 99 }, error: null },
    "modelos.upsert": { data: [{ id: 5 }], error: null },
    "repuesto_modelos.insert": { error: { message: "enlace duplicado" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).crear(datos, ["Mercedes-Benz C230"]),
    /los modelos no: enlace duplicado/
  );
});

test("crear sin modelos no toca la tabla repuesto_modelos", async () => {
  const db = crearDbFalsa({ "repuestos.insert": { data: { id: 5 }, error: null } });
  await crearRepositorioRepuestos(db).crear(datos, []);

  assert.equal(db.llamadas.length, 1);
  assert.equal(db.llamadas[0].tabla, "repuestos");
});

test("crear avisa cuando el código ya existe", async () => {
  const db = crearDbFalsa({
    "repuestos.insert": { data: null, error: { code: "23505", message: "duplicate key" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).crear(datos, []),
    /Ya existe un repuesto con el código P1511/
  );
});

test("borrar usa el id del repuesto", async () => {
  const db = crearDbFalsa({ "repuestos.delete": { data: [{ id: 7 }], error: null } });
  await crearRepositorioRepuestos(db).borrar(7);

  const borrado = db.llamadas.find((llamada) => llamada.operacion === "delete");
  assert.equal(borrado.tabla, "repuestos");
  assert.equal(borrado.filtro, 7);
});

test("borrar avisa cuando no se borró nada (sin sesión)", async () => {
  const db = crearDbFalsa({ "repuestos.delete": { data: [], error: null } });

  await assert.rejects(crearRepositorioRepuestos(db).borrar(7), /sesión iniciada/);
});

test("listarCatalogo traduce las tablas unidas a un repuesto simple", async () => {
  const filas = [
    {
      id: 1,
      nombre: "Bomba de agua",
      categorias: { nombre: "Enfriamiento" },
      repuesto_modelos: [{ modelos: { nombre: "Mercedes-Benz C280" } }, { modelos: { nombre: "Mercedes-Benz C230" } }],
      fotos_repuesto: [{ url: "b.jpg", orden: 1 }, { url: "a.jpg", orden: 0 }],
    },
    { id: 2, nombre: "Regulador", categorias: null, repuesto_modelos: [] },
  ];
  const db = crearDbFalsa({ "repuestos.select": { data: filas, error: null } });

  assert.deepEqual(await crearRepositorioRepuestos(db).listarCatalogo(), [
    {
      id: 1,
      nombre: "Bomba de agua",
      categoria: "Enfriamiento",
      modelos: ["Mercedes-Benz C230", "Mercedes-Benz C280"],
      fotos: ["a.jpg", "b.jpg"],
    },
    { id: 2, nombre: "Regulador", categoria: null, modelos: [], fotos: [] },
  ]);
});

test("listarCatalogo avisa si la base de datos falla", async () => {
  const db = crearDbFalsa({ "repuestos.select": { data: null, error: { message: "sin conexión" } } });

  await assert.rejects(crearRepositorioRepuestos(db).listarCatalogo(), /sin conexión/);
});


test("comprobarConexion devuelve cuántos repuestos hay", async () => {
  const db = crearDbFalsa({ "repuestos.select": { count: 23, error: null } });

  assert.deepEqual(await crearRepositorioRepuestos(db).comprobarConexion(), { repuestos: 23 });
});

test("comprobarConexion avisa si la base de datos no responde", async () => {
  const db = crearDbFalsa({ "repuestos.select": { count: null, error: { message: "proyecto pausado" } } });

  await assert.rejects(crearRepositorioRepuestos(db).comprobarConexion(), /proyecto pausado/);
});
test("listarCategorias devuelve las categorías de la base de datos", async () => {
  const filas = [{ id: 1, nombre: "Frenos" }];
  const db = crearDbFalsa({ "categorias.select": { data: filas, error: null } });

  assert.deepEqual(await crearRepositorioRepuestos(db).listarCategorias(), filas);
});

test("listarCategorias avisa si la base de datos falla", async () => {
  const db = crearDbFalsa({ "categorias.select": { data: null, error: { message: "sin conexión" } } });

  await assert.rejects(crearRepositorioRepuestos(db).listarCategorias(), /sin conexión/);
});

// --- Fotos ------------------------------------------------------------------

test("subirFoto sube el archivo y guarda su dirección y ruta", async () => {
  const db = crearDbFalsa();
  const archivo = { type: "image/jpeg" };

  const url = await crearRepositorioRepuestos(db).subirFoto(42, archivo, 0, 1700000000000);

  const subida = db.llamadas[0];
  assert.equal(subida.operacion, "upload");
  assert.equal(subida.ruta, "42/1700000000000-0.jpg");
  assert.equal(subida.archivo, archivo);
  assert.equal(subida.opciones.contentType, "image/jpeg");

  assert.deepEqual(db.llamadas[1].datos, {
    repuesto_id: 42,
    url: "https://fotos.test/fotos-repuestos/42/1700000000000-0.jpg",
    ruta: "42/1700000000000-0.jpg",
    orden: 0,
  });
  assert.equal(url, "https://fotos.test/fotos-repuestos/42/1700000000000-0.jpg");
});

test("subirFoto avisa si no se pudo subir el archivo", async () => {
  const db = crearDbFalsa({ "storage.upload": { data: null, error: { message: "archivo muy grande" } } });

  await assert.rejects(
    crearRepositorioRepuestos(db).subirFoto(42, {}, 0),
    /No se pudo subir la foto: archivo muy grande/
  );
});

test("subirFoto borra el archivo subido si no se pudo guardar en la tabla", async () => {
  const db = crearDbFalsa({ "fotos_repuesto.insert": { error: { message: "sin permiso" } } });

  await assert.rejects(crearRepositorioRepuestos(db).subirFoto(42, {}, 0, 1), /sin permiso/);

  const limpieza = db.llamadas.find((llamada) => llamada.operacion === "remove");
  assert.deepEqual(limpieza.rutas, ["42/1-0.jpg"]);
});

test("borrar también borra los archivos de las fotos del repuesto", async () => {
  const db = crearDbFalsa({
    "fotos_repuesto.select": { data: [{ ruta: "7/1-0.jpg" }, { ruta: "7/1-1.jpg" }], error: null },
    "repuestos.delete": { data: [{ id: 7 }], error: null },
  });

  await crearRepositorioRepuestos(db).borrar(7);

  const limpieza = db.llamadas.find((llamada) => llamada.operacion === "remove");
  assert.deepEqual(limpieza.rutas, ["7/1-0.jpg", "7/1-1.jpg"]);
});

test("borrar no toca Storage si el repuesto no tiene fotos", async () => {
  const db = crearDbFalsa({ "repuestos.delete": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).borrar(7);

  assert.equal(db.llamadas.some((llamada) => llamada.operacion === "remove"), false);
});

test("borrar avisa si el repuesto se borró pero sus fotos no", async () => {
  const db = crearDbFalsa({
    "fotos_repuesto.select": { data: [{ ruta: "7/1-0.jpg" }], error: null },
    "repuestos.delete": { data: [{ id: 7 }], error: null },
    "storage.remove": { data: null, error: { message: "sin conexión" } },
  });

  await assert.rejects(crearRepositorioRepuestos(db).borrar(7), /las fotos no: sin conexión/);
});

// --- Editar repuesto ---

test("actualizar guarda los datos nuevos del repuesto indicado", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).actualizar(7, datos, []);

  const actualizacion = db.llamadas[0];
  assert.equal(actualizacion.tabla, "repuestos");
  assert.equal(actualizacion.operacion, "update");
  assert.deepEqual(actualizacion.datos, datos);
  assert.equal(actualizacion.filtro, 7);
});

test("actualizar avisa cuando el código ya lo tiene otro repuesto", async () => {
  const db = crearDbFalsa({
    "repuestos.update": { data: null, error: { code: "23505", message: "duplicate key" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).actualizar(7, datos, []),
    /Ya existe un repuesto con el código P1511/
  );
});

test("actualizar avisa cuando no se cambió nada (sin sesión)", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [], error: null } });

  await assert.rejects(crearRepositorioRepuestos(db).actualizar(7, datos, []), /sesión iniciada/);
});

test("actualizar agrega los modelos nuevos ANTES de quitar los que sobran", async () => {
  const db = crearDbFalsa({
    "repuestos.update": { data: [{ id: 7 }], error: null },
    "modelos.upsert": { data: [{ id: 5 }, { id: 6 }], error: null },
  });

  await crearRepositorioRepuestos(db).actualizar(7, datos, ["Mercedes-Benz C230", "Mercedes-Benz C280"]);

  const operaciones = db.llamadas.map((llamada) => `${llamada.tabla}.${llamada.operacion}`);
  assert.deepEqual(operaciones, [
    "repuestos.update",
    "modelos.upsert",
    "repuesto_modelos.upsert",
    "repuesto_modelos.delete",
  ]);
  assert.deepEqual(db.llamadas[2].datos, [
    { repuesto_id: 7, modelo_id: 5 },
    { repuesto_id: 7, modelo_id: 6 },
  ]);
  // Se quitan solo los enlaces de este repuesto que NO están en la lista nueva
  assert.equal(db.llamadas[3].filtro, 7);
  assert.equal(db.llamadas[3].excluir, "(5,6)");
});

test("actualizar sin modelos quita todos los modelos del repuesto", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).actualizar(7, datos, []);

  const quitar = db.llamadas.find((llamada) => llamada.tabla === "repuesto_modelos");
  assert.equal(quitar.operacion, "delete");
  assert.equal(quitar.filtro, 7);
  assert.equal(quitar.excluir, undefined);
  assert.equal(db.llamadas.some((llamada) => llamada.tabla === "modelos"), false);
});

test("actualizar avisa si los datos se guardaron pero los modelos no", async () => {
  const db = crearDbFalsa({
    "repuestos.update": { data: [{ id: 7 }], error: null },
    "modelos.upsert": { data: null, error: { message: "sin conexión" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).actualizar(7, datos, ["Mercedes-Benz C230"]),
    /los modelos no: sin conexión/
  );
});

test("actualizar avisa si no se pudieron quitar los modelos que sobran", async () => {
  const db = crearDbFalsa({
    "repuestos.update": { data: [{ id: 7 }], error: null },
    "repuesto_modelos.delete": { data: null, error: { message: "sin permiso" } },
  });

  await assert.rejects(crearRepositorioRepuestos(db).actualizar(7, datos, []), /los modelos no: sin permiso/);
});

// --- Cambiar el stock desde la tarjeta ---

test("cambiarStock guarda solo el stock del repuesto indicado", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).cambiarStock(7, 3);

  assert.equal(db.llamadas.length, 1);
  assert.equal(db.llamadas[0].operacion, "update");
  assert.deepEqual(db.llamadas[0].datos, { stock: 3 });
  assert.equal(db.llamadas[0].filtro, 7);
});

test("cambiarStock acepta 0 (agotado)", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).cambiarStock(7, 0);

  assert.deepEqual(db.llamadas[0].datos, { stock: 0 });
});

test("cambiarStock rechaza números negativos o con decimales sin tocar la base", async () => {
  const db = crearDbFalsa();
  const repositorio = crearRepositorioRepuestos(db);

  await assert.rejects(repositorio.cambiarStock(7, -1), /entero de 0 en adelante/);
  await assert.rejects(repositorio.cambiarStock(7, 1.5), /entero de 0 en adelante/);
  assert.equal(db.llamadas.length, 0);
});

test("cambiarStock avisa cuando no se cambió nada (sin sesión)", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: [], error: null } });

  await assert.rejects(crearRepositorioRepuestos(db).cambiarStock(7, 2), /sesión iniciada/);
});

test("cambiarStock avisa si la base de datos falla", async () => {
  const db = crearDbFalsa({ "repuestos.update": { data: null, error: { message: "sin conexión" } } });

  await assert.rejects(crearRepositorioRepuestos(db).cambiarStock(7, 2), /No se pudo cambiar el stock: sin conexión/);
});

// --- Editar fotos ---

test("listarFotos devuelve las fotos del repuesto con su id y ruta", async () => {
  const filas = [{ id: 10, url: "https://x/a.jpg", ruta: "7/a.jpg", orden: 0 }];
  const db = crearDbFalsa({ "fotos_repuesto.select": { data: filas, error: null } });

  const fotos = await crearRepositorioRepuestos(db).listarFotos(7);

  assert.deepEqual(fotos, filas);
  assert.equal(db.llamadas[0].filtro, 7);
});

test("listarFotos avisa si la base de datos falla", async () => {
  const db = crearDbFalsa({ "fotos_repuesto.select": { data: null, error: { message: "sin conexión" } } });

  await assert.rejects(crearRepositorioRepuestos(db).listarFotos(7), /No se pudieron cargar las fotos: sin conexión/);
});

test("ordenarFotos cambia la posición de cada foto indicada", async () => {
  const db = crearDbFalsa();

  await crearRepositorioRepuestos(db).ordenarFotos([
    { id: 11, orden: 0 },
    { id: 12, orden: 1 },
  ]);

  assert.deepEqual(
    db.llamadas.map((llamada) => [llamada.operacion, llamada.filtro, llamada.datos]),
    [
      ["update", 11, { orden: 0 }],
      ["update", 12, { orden: 1 }],
    ]
  );
});

test("ordenarFotos sin cambios no toca la base", async () => {
  const db = crearDbFalsa();

  await crearRepositorioRepuestos(db).ordenarFotos([]);

  assert.equal(db.llamadas.length, 0);
});

test("ordenarFotos avisa si no se pudo cambiar el orden", async () => {
  const db = crearDbFalsa({ "fotos_repuesto.update": { data: null, error: { message: "sin permiso" } } });

  await assert.rejects(
    crearRepositorioRepuestos(db).ordenarFotos([{ id: 11, orden: 0 }]),
    /No se pudo cambiar el orden de las fotos: sin permiso/
  );
});

test("borrarFotos borra las filas y después los archivos", async () => {
  const db = crearDbFalsa({ "fotos_repuesto.delete": { data: [{ id: 10 }, { id: 11 }], error: null } });

  await crearRepositorioRepuestos(db).borrarFotos([
    { id: 10, ruta: "7/a.jpg" },
    { id: 11, ruta: "7/b.jpg" },
  ]);

  assert.equal(db.llamadas[0].operacion, "delete");
  assert.deepEqual(db.llamadas[0].filtroLista, [10, 11]);
  assert.equal(db.llamadas[1].operacion, "remove");
  assert.deepEqual(db.llamadas[1].rutas, ["7/a.jpg", "7/b.jpg"]);
});

test("borrarFotos sin fotos no toca la base ni Storage", async () => {
  const db = crearDbFalsa();

  await crearRepositorioRepuestos(db).borrarFotos([]);

  assert.equal(db.llamadas.length, 0);
});

test("borrarFotos avisa y no toca Storage si no se pudieron quitar las filas", async () => {
  const db = crearDbFalsa({ "fotos_repuesto.delete": { data: null, error: { message: "sin permiso" } } });

  await assert.rejects(
    crearRepositorioRepuestos(db).borrarFotos([{ id: 10, ruta: "7/a.jpg" }]),
    /No se pudieron quitar las fotos: sin permiso/
  );
  assert.equal(db.llamadas.some((llamada) => llamada.operacion === "remove"), false);
});

test("borrarFotos avisa si se quitaron las fotos pero sus archivos no", async () => {
  const db = crearDbFalsa({
    "fotos_repuesto.delete": { data: [{ id: 10 }], error: null },
    "storage.remove": { data: null, error: { message: "sin conexión" } },
  });

  await assert.rejects(
    crearRepositorioRepuestos(db).borrarFotos([{ id: 10, ruta: "7/a.jpg" }]),
    /sus archivos no: sin conexión/
  );
});
