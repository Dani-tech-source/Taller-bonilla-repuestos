// Tests de los datos generales del sitio (SEO y enlaces para compartir)
import { test } from "node:test";
import assert from "node:assert/strict";
import { URL_SITIO, NOMBRE_SITIO, DESCRIPCION_SITIO } from "../lib/sitio.js";

test("URL_SITIO usa localhost cuando no está en Vercel", () => {
  // En la computadora local y en el CI no existe VERCEL_PROJECT_PRODUCTION_URL
  assert.equal(URL_SITIO, "http://localhost:3000");
});

test("URL_SITIO es una dirección válida", () => {
  assert.doesNotThrow(() => new URL(URL_SITIO));
});

test("NOMBRE_SITIO es el nombre del taller", () => {
  assert.equal(NOMBRE_SITIO, "Repuestos Taller Bonilla");
});

test("DESCRIPCION_SITIO tiene al menos 40 caracteres (requisito de SEO)", () => {
  assert.ok(DESCRIPCION_SITIO.length >= 40);
});