// Tests del filtro del catálogo (escritos ANTES de las funciones: TDD)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizarTexto,
  coincideBusqueda,
  filtrarRepuestos,
  categoriasDelCatalogo,
  modelosDelCatalogo,
} from "../lib/filtros.js";

// Repuestos de prueba con la forma que entrega el repositorio
const bomba = {
  nombre: "Bomba de agua",
  codigo: "P1511",
  categoria: "Enfriamiento",
  stock: 1,
  modelos: ["Mercedes-Benz C230", "Mercedes-Benz C280"],
};
const pastillas = {
  nombre: "Pastillas de freno cerámicas",
  codigo: "003 420 51 20",
  categoria: "Frenos",
  stock: 0,
  modelos: ["Mercedes-Benz E320", "Mercedes-Benz CLK230"],
};
const bobina = {
  nombre: "Bobina de encendido",
  codigo: "098622A201",
  categoria: "Eléctrico",
  stock: 4,
  modelos: [],
};
const catalogo = [bomba, pastillas, bobina];

// --- normalizarTexto ----------------------------------------------------------

test("normalizarTexto ignora mayúsculas y tildes", () => {
  assert.equal(normalizarTexto("Eléctrico"), "electrico");
});

test("normalizarTexto quita espacios, guiones y barras", () => {
  assert.equal(normalizarTexto("003 420-51/20"), "0034205120");
});

test("normalizarTexto acepta texto vacío o sin definir", () => {
  assert.equal(normalizarTexto(""), "");
  assert.equal(normalizarTexto(undefined), "");
});

// --- coincideBusqueda ---------------------------------------------------------

test("coincideBusqueda encuentra por nombre sin importar mayúsculas", () => {
  assert.equal(coincideBusqueda(bomba, "BOMBA"), true);
});

test("coincideBusqueda encuentra por código escrito sin espacios", () => {
  assert.equal(coincideBusqueda(pastillas, "0034205120"), true);
});

test("coincideBusqueda encuentra por modelo compatible", () => {
  assert.equal(coincideBusqueda(bomba, "c230"), true);
});

test("coincideBusqueda encuentra el modelo aunque se escriba sin guion", () => {
  assert.equal(coincideBusqueda(bomba, "mercedes benz c280"), true);
});

test("coincideBusqueda pide que TODAS las palabras coincidan", () => {
  assert.equal(coincideBusqueda(bomba, "bomba c230"), true);
  assert.equal(coincideBusqueda(bomba, "bomba e320"), false);
});

test("coincideBusqueda con búsqueda vacía acepta cualquier repuesto", () => {
  assert.equal(coincideBusqueda(bobina, "   "), true);
});

test("coincideBusqueda no encuentra lo que no está", () => {
  assert.equal(coincideBusqueda(bobina, "radiador"), false);
});

// --- filtrarRepuestos ---------------------------------------------------------

test("filtrarRepuestos sin filtros devuelve todo el catálogo", () => {
  assert.deepEqual(filtrarRepuestos(catalogo, {}), catalogo);
});

test("filtrarRepuestos filtra por categoría", () => {
  assert.deepEqual(filtrarRepuestos(catalogo, { categoria: "Frenos" }), [pastillas]);
});

test("filtrarRepuestos puede mostrar solo los disponibles", () => {
  assert.deepEqual(filtrarRepuestos(catalogo, { soloDisponibles: true }), [bomba, bobina]);
});

test("filtrarRepuestos combina búsqueda, categoría y disponibilidad", () => {
  const resultado = filtrarRepuestos(catalogo, {
    texto: "mercedes",
    categoria: "Enfriamiento",
    soloDisponibles: true,
  });
  assert.deepEqual(resultado, [bomba]);
});

test("filtrarRepuestos no modifica el catálogo original", () => {
  const copia = [...catalogo];
  filtrarRepuestos(catalogo, { categoria: "Frenos" });
  assert.deepEqual(catalogo, copia);
});

// --- categoriasDelCatalogo ----------------------------------------------------

test("categoriasDelCatalogo lista las categorías que tienen repuestos, sin repetir y en orden", () => {
  const conRepetida = [...catalogo, { ...bomba, categoria: "Frenos" }, { ...bomba, categoria: null }];
  assert.deepEqual(categoriasDelCatalogo(conRepetida), ["Eléctrico", "Enfriamiento", "Frenos"]);
});

// --- Filtro por modelo --------------------------------------------------------

test("filtrarRepuestos filtra por modelo compatible", () => {
  assert.deepEqual(filtrarRepuestos(catalogo, { modelo: "Mercedes-Benz C230" }), [bomba]);
});

test("filtrarRepuestos por modelo es exacto: C230 no trae los de CLK230", () => {
  const resultado = filtrarRepuestos(catalogo, { modelo: "Mercedes-Benz C230" });
  assert.equal(resultado.includes(pastillas), false);
});

test("filtrarRepuestos combina modelo y categoría", () => {
  assert.deepEqual(filtrarRepuestos(catalogo, { modelo: "Mercedes-Benz E320", categoria: "Frenos" }), [pastillas]);
  assert.deepEqual(filtrarRepuestos(catalogo, { modelo: "Mercedes-Benz E320", categoria: "Motor" }), []);
});

test("filtrarRepuestos deja fuera los repuestos sin modelos cuando se escoge un modelo", () => {
  const resultado = filtrarRepuestos(catalogo, { modelo: "Mercedes-Benz C230" });
  assert.equal(resultado.includes(bobina), false);
});

test("modelosDelCatalogo lista los modelos de todos los repuestos, sin repetir y en orden", () => {
  const conRepetido = [...catalogo, { ...bobina, modelos: ["Mercedes-Benz C230"] }];
  assert.deepEqual(modelosDelCatalogo(conRepetido), [
    "Mercedes-Benz C230",
    "Mercedes-Benz C280",
    "Mercedes-Benz CLK230",
    "Mercedes-Benz E320",
  ]);
});
