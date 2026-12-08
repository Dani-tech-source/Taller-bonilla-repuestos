// Tests del enlace de contacto por WhatsApp
import { test } from "node:test";
import assert from "node:assert/strict";
import { enlaceWhatsApp } from "../lib/contacto.js";

const repuesto = { nombre: "Bomba de agua", codigo: "P1511" };

test("enlaceWhatsApp devuelve null si el taller no tiene número", () => {
  assert.equal(enlaceWhatsApp(repuesto, ""), null);
});

test("enlaceWhatsApp usa el número del taller", () => {
  assert.ok(enlaceWhatsApp(repuesto, "50499998888").startsWith("https://wa.me/50499998888?text="));
});

test("enlaceWhatsApp incluye el nombre y el código del repuesto en el mensaje", () => {
  const mensaje = decodeURIComponent(enlaceWhatsApp(repuesto, "50499998888").split("text=")[1]);
  assert.match(mensaje, /Bomba de agua/);
  assert.match(mensaje, /P1511/);
});

test("enlaceWhatsApp pregunta si el repuesto está disponible", () => {
  const mensaje = decodeURIComponent(enlaceWhatsApp(repuesto, "50499998888").split("text=")[1]);
  assert.equal(mensaje, 'Hola, vi en la página el repuesto "Bomba de agua" (código P1511). ¿Está disponible?');
});
