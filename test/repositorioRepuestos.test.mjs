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
        delete: () => {
          consulta.operacion = "delete";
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
      fotos_repuesto: [{ url: "b.webp", orden: 1 }, { url: "a.webp", orden: 0 }],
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
      fotos: ["a.webp", "b.webp"],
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
test("listarRecientes devuelve los repuestos de la base de datos", async () => {
  const filas = [{ id: 9, nombre: "Filtro de aceite" }];
  const db = crearDbFalsa({ "repuestos.select": { data: filas, error: null } });

  assert.deepEqual(await crearRepositorioRepuestos(db).listarRecientes(), filas);
});

test("listarRecientes avisa si la base de datos falla", async () => {
  const db = crearDbFalsa({ "repuestos.select": { data: null, error: { message: "sin conexión" } } });

  await assert.rejects(crearRepositorioRepuestos(db).listarRecientes(), /sin conexión/);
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
  const archivo = { type: "image/webp" };

  const url = await crearRepositorioRepuestos(db).subirFoto(42, archivo, 0, 1700000000000);

  const subida = db.llamadas[0];
  assert.equal(subida.operacion, "upload");
  assert.equal(subida.ruta, "42/1700000000000-0.webp");
  assert.equal(subida.archivo, archivo);
  assert.equal(subida.opciones.contentType, "image/webp");

  assert.deepEqual(db.llamadas[1].datos, {
    repuesto_id: 42,
    url: "https://fotos.test/fotos-repuestos/42/1700000000000-0.webp",
    ruta: "42/1700000000000-0.webp",
    orden: 0,
  });
  assert.equal(url, "https://fotos.test/fotos-repuestos/42/1700000000000-0.webp");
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
  assert.deepEqual(limpieza.rutas, ["42/1-0.webp"]);
});

test("borrar también borra los archivos de las fotos del repuesto", async () => {
  const db = crearDbFalsa({
    "fotos_repuesto.select": { data: [{ ruta: "7/1-0.webp" }, { ruta: "7/1-1.webp" }], error: null },
    "repuestos.delete": { data: [{ id: 7 }], error: null },
  });

  await crearRepositorioRepuestos(db).borrar(7);

  const limpieza = db.llamadas.find((llamada) => llamada.operacion === "remove");
  assert.deepEqual(limpieza.rutas, ["7/1-0.webp", "7/1-1.webp"]);
});

test("borrar no toca Storage si el repuesto no tiene fotos", async () => {
  const db = crearDbFalsa({ "repuestos.delete": { data: [{ id: 7 }], error: null } });

  await crearRepositorioRepuestos(db).borrar(7);

  assert.equal(db.llamadas.some((llamada) => llamada.operacion === "remove"), false);
});

test("borrar avisa si el repuesto se borró pero sus fotos no", async () => {
  const db = crearDbFalsa({
    "fotos_repuesto.select": { data: [{ ruta: "7/1-0.webp" }], error: null },
    "repuestos.delete": { data: [{ id: 7 }], error: null },
    "storage.remove": { data: null, error: { message: "sin conexión" } },
  });

  await assert.rejects(crearRepositorioRepuestos(db).borrar(7), /las fotos no: sin conexión/);
});
