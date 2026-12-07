-- 10 · Normaliza el modelo de datos — FASE 2 (contraer)
--
-- Se corre DESPUÉS de publicar el código que usa las tablas nuevas
-- (categorias, modelos, repuesto_modelos.modelo_id). Borra las columnas
-- viejas que ya nadie usa y vuelve obligatorias las llaves nuevas.
--
-- Antes de correrlo se comprobó (09_comprobaciones.sql, consulta 4) que ningún
-- dato de modelo_compatible quedaba sin copiar a las tablas nuevas.
--
-- Todo va dentro de una transacción: si algo falla, no se aplica nada.

begin;

-- repuestos: la categoría ahora es categoria_id (tabla categorias),
-- las fotos van en fotos_repuesto y los modelos en repuesto_modelos
alter table repuestos drop column categoria;
alter table repuestos drop column foto_url;
alter table repuestos drop column modelo_compatible;

-- Todo repuesto debe tener categoría
alter table repuestos alter column categoria_id set not null;

-- repuesto_modelos: el nombre del modelo ahora vive en la tabla modelos
alter table repuesto_modelos drop column modelo;
alter table repuesto_modelos alter column modelo_id set not null;

commit;
