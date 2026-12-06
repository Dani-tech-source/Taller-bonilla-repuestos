-- Comprobaciones después de correr 09_normalizar_modelo_datos.sql

-- 1. Filas por tabla (esperado: categorias 9, repuestos 23, repuesto_modelos 219)
select 'categorias' as tabla, count(*) as filas from categorias
union all select 'modelos', count(*) from modelos
union all select 'repuestos', count(*) from repuestos
union all select 'repuesto_modelos', count(*) from repuesto_modelos
union all select 'fotos_repuesto', count(*) from fotos_repuesto;

-- 2. Repuestos sin categoría (esperado: 0 filas)
select codigo, nombre, categoria from repuestos where categoria_id is null;

-- 3. Compatibilidades sin modelo enlazado (esperado: 0)
select count(*) as sin_modelo from repuesto_modelos where modelo_id is null;

-- 4. Para revisar antes de la fase 2: repuestos que tienen texto en la columna
--    vieja "modelo_compatible" pero NINGÚN modelo en las tablas nuevas.
--    Si sale alguno, ese dato se perdería al borrar la columna.
select codigo, nombre, modelo_compatible
from repuestos r
where modelo_compatible is not null
  and not exists (select 1 from repuesto_modelos rm where rm.repuesto_id = r.id);
