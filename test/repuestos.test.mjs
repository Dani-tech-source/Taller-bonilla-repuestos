// Tests unitarios de las reglas del negocio de los repuestos
import { test } from "node:test";
import assert from "node:assert/strict";
import { limpiarModelos, validarRepuesto } from "../lib/repuestos.js";

// Un repuesto con todos los datos correctos, para modificar en cada test
const valido = {
  nombre: "Bomba de agua",
  codigo: "P1511",
  precio: "4050",
  stock: "1",
  categoriaId: "3",
};

test("limpiarModelos separa un modelo por línea", () => {
  assert.deepEqual(limpiarModelos("Mercedes-Benz C230\nMercedes-Benz C300"), [
    "Mercedes-Benz C230",
    "Mercedes-Benz C300",
  ]);
});

test("limpiarModelos quita espacios, líneas vacías y repetidos", () => {
  assert.deepEqual(
    limpiarModelos("  Mercedes-Benz   C230 \n\n Mercedes-Benz C230\n"),
    ["Mercedes-Benz C230"]
  );
});

test("limpiarModelos devuelve lista vacía si no hay texto", () => {
  assert.deepEqual(limpiarModelos(""), []);
  assert.deepEqual(limpiarModelos(undefined), []);
});

test("validarRepuesto acepta un repuesto correcto y convierte los números", () => {
  const { errores, datos } = validarRepuesto(valido);
  assert.deepEqual(errores, []);
  assert.equal(datos.precio, 4050);
  assert.equal(datos.stock, 1);
});

test("validarRepuesto quita espacios del nombre y del código", () => {
  const { datos } = validarRepuesto({ ...valido, nombre: "  Bomba de agua ", codigo: " P1511 " });
  assert.equal(datos.nombre, "Bomba de agua");
  assert.equal(datos.codigo, "P1511");
});

test("validarRepuesto permite precio vacío (Consultar precio)", () => {
  const { errores, datos } = validarRepuesto({ ...valido, precio: "" });
  assert.deepEqual(errores, []);
  assert.equal(datos.precio, null);
});

test("validarRepuesto rechaza nombre y código vacíos", () => {
  const { errores } = validarRepuesto({ ...valido, nombre: " ", codigo: "" });
  assert.equal(errores.length, 2);
});

test("validarRepuesto rechaza precio negativo o que no es número", () => {
  assert.equal(validarRepuesto({ ...valido, precio: "-5" }).errores.length, 1);
  assert.equal(validarRepuesto({ ...valido, precio: "abc" }).errores.length, 1);
});

test("validarRepuesto rechaza stock vacío, negativo o con decimales", () => {
  assert.equal(validarRepuesto({ ...valido, stock: "" }).errores.length, 1);
  assert.equal(validarRepuesto({ ...valido, stock: "-1" }).errores.length, 1);
  assert.equal(validarRepuesto({ ...valido, stock: "1.5" }).errores.length, 1);
});

test("validarRepuesto acepta stock 0 (repuesto agotado)", () => {
  assert.deepEqual(validarRepuesto({ ...valido, stock: "0" }).errores, []);
});

test("validarRepuesto convierte la categoría escogida en número", () => {
  assert.equal(validarRepuesto(valido).datos.categoria_id, 3);
});

test("validarRepuesto rechaza cuando no se escogió categoría", () => {
  assert.equal(validarRepuesto({ ...valido, categoriaId: "" }).errores.length, 1);
  assert.equal(validarRepuesto({ ...valido, categoriaId: "abc" }).errores.length, 1);
});
