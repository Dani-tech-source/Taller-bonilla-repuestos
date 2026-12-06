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

const datos = { nombre: "Bomba de agua", codigo: "P1511", precio: 4050, stock: 1, categoria: "Enfriamiento" };

test("crear guarda el repuesto y enlaza sus modelos con el id nuevo", async () => {
  const db = crearDbFalsa({ "repuestos.insert": { data: { id: 99 }, error: null } });
  const repositorio = crearRepositorioRepuestos(db);

  const id = await repositorio.crear(datos, ["Mercedes-Benz C230", "Mercedes-Benz C280"]);

  assert.equal(id, 99);
  assert.deepEqual(db.llamadas[1].datos, [
    { repuesto_id: 99, modelo: "Mercedes-Benz C230" },
    { repuesto_id: 99, modelo: "Mercedes-Benz C280" },
  ]);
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

  assert.equal(db.llamadas[0].operacion, "delete");
  assert.equal(db.llamadas[0].filtro, 7);
});

test("borrar avisa cuando no se borró nada (sin sesión)", async () => {
  const db = crearDbFalsa({ "repuestos.delete": { data: [], error: null } });

  await assert.rejects(crearRepositorioRepuestos(db).borrar(7), /sesión iniciada/);
});

test("listarCatalogo devuelve los repuestos de la base de datos", async () => {
  const filas = [{ id: 1, nombre: "Bomba de agua" }];
  const db = crearDbFalsa({ "repuestos.select": { data: filas, error: null } });

  assert.deepEqual(await crearRepositorioRepuestos(db).listarCatalogo(), filas);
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