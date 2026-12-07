-- Exporta el esquema REAL de la base de datos a JSON (para docs/db-export.json).
-- Lee el catálogo de PostgreSQL: tablas, columnas, llaves primarias, índices,
-- llaves foráneas, políticas RLS y la cantidad de filas de cada tabla.
-- Se corre en el SQL Editor de Supabase y el resultado se copia al archivo.

with tablas as (
  select c.oid, c.relname as nombre
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
columnas as (
  select t.nombre,
         jsonb_agg(
           jsonb_build_object(
             'nombre', a.attname,
             'tipo', format_type(a.atttypid, a.atttypmod),
             'pk', exists (
               select 1 from pg_index i
               where i.indrelid = t.oid and i.indisprimary and a.attnum = any (i.indkey)
             ),
             'nulo', not a.attnotnull
           ) order by a.attnum
         ) as columnas
  from tablas t
  join pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
  group by t.nombre
),
indices as (
  select t.nombre, jsonb_agg(ic.relname order by ic.relname) as indices
  from tablas t
  join pg_index i on i.indrelid = t.oid
  join pg_class ic on ic.oid = i.indexrelid
  group by t.nombre
),
relaciones as (
  select t.nombre,
         jsonb_agg(
           jsonb_build_object('columna', a.attname, 'referencia', rt.relname || '.' || ra.attname)
           order by a.attname
         ) as relaciones
  from tablas t
  join pg_constraint con on con.conrelid = t.oid and con.contype = 'f'
  join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
  join pg_class rt on rt.oid = con.confrelid
  join pg_attribute ra on ra.attrelid = con.confrelid and ra.attnum = con.confkey[1]
  group by t.nombre
),
politicas as (
  select tablename as nombre, jsonb_agg(policyname order by policyname) as politicas_rls
  from pg_policies
  where schemaname = 'public'
  group by tablename
)
select jsonb_pretty(
  jsonb_build_object(
    'generado_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'motor', 'postgres',
    'tablas', (
      select jsonb_agg(
        jsonb_build_object(
          'nombre', t.nombre,
          -- cuenta exacta de filas de cada tabla
          'filas', (xpath('/row/c/text()',
                    query_to_xml(format('select count(*) as c from public.%I', t.nombre), false, true, '')
                   ))[1]::text::int,
          'columnas', coalesce(c.columnas, '[]'::jsonb),
          'indices', coalesce(i.indices, '[]'::jsonb),
          'relaciones', coalesce(r.relaciones, '[]'::jsonb),
          'politicas_rls', coalesce(p.politicas_rls, '[]'::jsonb)
        )
        order by t.nombre
      )
      from tablas t
      left join columnas c using (nombre)
      left join indices i using (nombre)
      left join relaciones r using (nombre)
      left join politicas p using (nombre)
    )
  )
) as export;
