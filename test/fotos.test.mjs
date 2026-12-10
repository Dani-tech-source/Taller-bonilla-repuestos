// Tests de las reglas de las fotos (escritos ANTES de la función: TDD)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calcularTamano,
  validarFotos,
  rutaFoto,
  moverFoto,
  planificarCambiosFotos,
  MAX_FOTOS,
  LADO_MAXIMO,
} from "../lib/fotos.js";

// Un "archivo" de prueba: solo importan el tipo y el tamaño
const foto = (tipo = "image/jpeg", bytes = 3_000_000) => ({ type: tipo, size: bytes });

// --- calcularTamano: reducir sin deformar ----------------------------------

test("calcularTamano reduce una foto horizontal grande a 1600 px de ancho", () => {
  assert.deepEqual(calcularTamano(4000, 3000), { ancho: 1600, alto: 1200 });
});

test("calcularTamano reduce una foto vertical grande a 1600 px de alto", () => {
  assert.deepEqual(calcularTamano(3000, 4000), { ancho: 1200, alto: 1600 });
});

test("calcularTamano no agranda una foto que ya es pequeña", () => {
  assert.deepEqual(calcularTamano(800, 600), { ancho: 800, alto: 600 });
});

test("calcularTamano deja igual una foto justo en el límite", () => {
  assert.deepEqual(calcularTamano(LADO_MAXIMO, 900), { ancho: LADO_MAXIMO, alto: 900 });
});

test("calcularTamano redondea a píxeles enteros", () => {
  assert.deepEqual(calcularTamano(4032, 3024), { ancho: 1600, alto: 1200 });
  assert.deepEqual(calcularTamano(3001, 1000), { ancho: 1600, alto: 533 });
});

test("calcularTamano rechaza medidas que no son números positivos", () => {
  assert.throws(() => calcularTamano(0, 600), /medidas/);
  assert.throws(() => calcularTamano(800, -1), /medidas/);
});

// --- validarFotos: qué fotos se aceptan -------------------------------------

test("validarFotos acepta imágenes JPG, PNG y WebP", () => {
  const archivos = [foto("image/jpeg"), foto("image/png"), foto("image/webp")];
  const { aceptadas, errores } = validarFotos(archivos);
  assert.equal(aceptadas.length, 3);
  assert.deepEqual(errores, []);
});

test("validarFotos rechaza archivos que no son imágenes", () => {
  const { aceptadas, errores } = validarFotos([foto("application/pdf")]);
  assert.equal(aceptadas.length, 0);
  assert.equal(errores.length, 1);
});

test("validarFotos rechaza una foto de más de 25 MB", () => {
  const { aceptadas, errores } = validarFotos([foto("image/jpeg", 30_000_000)]);
  assert.equal(aceptadas.length, 0);
  assert.match(errores[0], /25 MB/);
});

test("validarFotos no deja pasar del máximo de fotos por repuesto", () => {
  const archivos = Array.from({ length: MAX_FOTOS + 2 }, () => foto());
  const { aceptadas, errores } = validarFotos(archivos);
  assert.equal(aceptadas.length, MAX_FOTOS);
  assert.match(errores[0], new RegExp(`${MAX_FOTOS} fotos`));
});

test("validarFotos cuenta las fotos que ya estaban agregadas", () => {
  const { aceptadas } = validarFotos([foto(), foto(), foto()], MAX_FOTOS - 1);
  assert.equal(aceptadas.length, 1);
});

// --- rutaFoto: nombre único dentro del bucket --------------------------------

test("rutaFoto guarda cada foto en la carpeta de su repuesto", () => {
  assert.equal(rutaFoto(42, 0, 1700000000000), "42/1700000000000-0.jpg");
});

test("rutaFoto da nombres distintos a las fotos del mismo repuesto", () => {
  assert.notEqual(rutaFoto(42, 0, 1700000000000), rutaFoto(42, 1, 1700000000000));
});

// --- moverFoto: cambiar el orden con las flechas ----------------------------

test("moverFoto mueve una foto un lugar a la izquierda", () => {
  assert.deepEqual(moverFoto(["a", "b", "c"], 2, 1), ["a", "c", "b"]);
});

test("moverFoto mueve una foto un lugar a la derecha", () => {
  assert.deepEqual(moverFoto(["a", "b", "c"], 0, 1), ["b", "a", "c"]);
});

test("moverFoto puede llevar una foto al primer lugar (principal)", () => {
  assert.deepEqual(moverFoto(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
});

test("moverFoto no saca la primera foto por la izquierda", () => {
  assert.deepEqual(moverFoto(["a", "b", "c"], 0, -1), ["a", "b", "c"]);
});

test("moverFoto no saca la última foto por la derecha", () => {
  assert.deepEqual(moverFoto(["a", "b", "c"], 2, 3), ["a", "b", "c"]);
});

test("moverFoto no modifica la lista original", () => {
  const original = ["a", "b", "c"];
  moverFoto(original, 0, 1);
  assert.deepEqual(original, ["a", "b", "c"]);
});

// --- planificarCambiosFotos: qué hacer al guardar las fotos editadas --------
// "antes": las fotos guardadas cuando se abrió la ventana ({ id, ruta, orden }).
// "despues": cómo quedó la lista al tocar Guardar: fotos guardadas ({ id }) y nuevas ({ archivo }).

const guardadas = [
  { id: 10, ruta: "7/a.jpg", orden: 0 },
  { id: 11, ruta: "7/b.jpg", orden: 1 },
  { id: 12, ruta: "7/c.jpg", orden: 2 },
];
const archivoNuevo = { name: "nueva.jpg" };

test("planificarCambiosFotos no hace nada si no se cambió ninguna foto", () => {
  const plan = planificarCambiosFotos(guardadas, [{ id: 10 }, { id: 11 }, { id: 12 }]);

  assert.deepEqual(plan, { subir: [], reordenar: [], borrar: [] });
});

test("planificarCambiosFotos borra la foto quitada y sube de lugar las siguientes", () => {
  const plan = planificarCambiosFotos(guardadas, [{ id: 10 }, { id: 12 }]);

  assert.deepEqual(plan.borrar, [{ id: 11, ruta: "7/b.jpg" }]);
  assert.deepEqual(plan.reordenar, [{ id: 12, orden: 1 }]);
  assert.deepEqual(plan.subir, []);
});

test("planificarCambiosFotos: si se quita la principal, la segunda pasa a ser la principal", () => {
  const plan = planificarCambiosFotos(guardadas, [{ id: 11 }, { id: 12 }]);

  assert.deepEqual(plan.borrar, [{ id: 10, ruta: "7/a.jpg" }]);
  assert.deepEqual(plan.reordenar, [
    { id: 11, orden: 0 },
    { id: 12, orden: 1 },
  ]);
});

test("planificarCambiosFotos sube la foto nueva en la posición donde quedó", () => {
  const plan = planificarCambiosFotos(guardadas, [{ id: 10 }, { id: 11 }, { id: 12 }, { archivo: archivoNuevo }]);

  assert.deepEqual(plan.subir, [{ archivo: archivoNuevo, orden: 3 }]);
  assert.deepEqual(plan.reordenar, []);
  assert.deepEqual(plan.borrar, []);
});

test("planificarCambiosFotos: una foto nueva como principal corre a las demás un lugar", () => {
  const plan = planificarCambiosFotos(guardadas, [{ archivo: archivoNuevo }, { id: 10 }, { id: 11 }, { id: 12 }]);

  assert.deepEqual(plan.subir, [{ archivo: archivoNuevo, orden: 0 }]);
  assert.deepEqual(plan.reordenar, [
    { id: 10, orden: 1 },
    { id: 11, orden: 2 },
    { id: 12, orden: 3 },
  ]);
});

test("planificarCambiosFotos borra todas si se quitaron todas", () => {
  const plan = planificarCambiosFotos(guardadas, []);

  assert.equal(plan.borrar.length, 3);
  assert.deepEqual(plan.subir, []);
  assert.deepEqual(plan.reordenar, []);
});

test("planificarCambiosFotos ordena de nuevo si en la base había huecos (0, 2, 5)", () => {
  const conHuecos = [
    { id: 10, ruta: "7/a.jpg", orden: 0 },
    { id: 11, ruta: "7/b.jpg", orden: 2 },
    { id: 12, ruta: "7/c.jpg", orden: 5 },
  ];

  const plan = planificarCambiosFotos(conHuecos, [{ id: 10 }, { id: 11 }, { id: 12 }]);

  assert.deepEqual(plan.reordenar, [
    { id: 11, orden: 1 },
    { id: 12, orden: 2 },
  ]);
});

test("planificarCambiosFotos funciona con un repuesto que no tenía fotos", () => {
  const plan = planificarCambiosFotos([], [{ archivo: archivoNuevo }]);

  assert.deepEqual(plan, { subir: [{ archivo: archivoNuevo, orden: 0 }], reordenar: [], borrar: [] });
});
