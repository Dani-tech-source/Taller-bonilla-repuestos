-- 09 · Normaliza el modelo de datos — FASE 1 (expandir)
--
-- Crea categorias, modelos y fotos_repuesto, y copia los datos existentes.
-- NO borra ninguna columna vieja: la página publicada sigue funcionando
-- hasta que se publique el código nuevo. Las columnas viejas se borran en la
-- fase 2 (10_limpiar_columnas_viejas.sql).
--
-- Todo va dentro de una transacción: si algo falla, no se aplica nada.

begin;

-- 1. CATEGORÍAS --------------------------------------------------------------
-- Antes: texto con un "check" fijo. Ahora: una tabla. Agregar una categoría
-- nueva es agregar una fila, sin cambiar la estructura (abierto/cerrado).
create table categorias (
  id smallint generated always as identity primary key,
  nombre text not null unique
);

insert into categorias (nombre) values
  ('Frenos'), ('Motor'), ('Enfriamiento'), ('Eléctrico'), ('Suspensión'),
  ('Filtros'), ('Transmisión'), ('Carrocería'), ('Climatización');

alter table repuestos add column categoria_id smallint references categorias (id);

update repuestos r
set categoria_id = c.id
from categorias c
where c.nombre = r.categoria;

-- Postgres no crea índices solo en las llaves foráneas
create index idx_repuestos_categoria_id on repuestos (categoria_id);

-- 2. MODELOS -----------------------------------------------------------------
-- Antes: el nombre del modelo repetido como texto en repuesto_modelos.
-- Ahora: cada modelo existe una sola vez y repuesto_modelos guarda su id
-- (tabla intermedia muchos a muchos).
create table modelos (
  id bigint generated always as identity primary key,
  nombre text not null unique
);

insert into modelos (nombre)
select distinct trim(modelo)
from repuesto_modelos
where modelo is not null;

alter table repuesto_modelos add column modelo_id bigint references modelos (id);

update repuesto_modelos rm
set modelo_id = m.id
from modelos m
where m.nombre = trim(rm.modelo);

-- El código nuevo ya no llenará la columna de texto "modelo"
alter table repuesto_modelos alter column modelo drop not null;

alter table repuesto_modelos
  add constraint repuesto_modelos_repuesto_modelo_unico unique (repuesto_id, modelo_id);

create index idx_repuesto_modelos_modelo_id on repuesto_modelos (modelo_id);

-- 3. FOTOS -------------------------------------------------------------------
-- Reemplaza a la columna foto_url (que permitía una sola foto y nunca se usó)
create table fotos_repuesto (
  id bigint generated always as identity primary key,
  repuesto_id bigint not null references repuestos (id) on delete cascade,
  url text not null,
  orden smallint not null default 0,
  created_at timestamptz not null default now()
);

create index idx_fotos_repuesto_repuesto_id on fotos_repuesto (repuesto_id);

-- 4. SEGURIDAD (RLS): todos leen, solo el administrador escribe --------------
alter table categorias enable row level security;
alter table modelos enable row level security;
alter table fotos_repuesto enable row level security;

grant select on categorias, modelos, fotos_repuesto to anon, authenticated;
grant insert, update, delete on categorias, modelos, fotos_repuesto to authenticated;

create policy "Lectura pública de categorías" on categorias
  for select using (true);
create policy "Admin gestiona categorías" on categorias
  for all to authenticated using (true) with check (true);

create policy "Lectura pública de modelos" on modelos
  for select using (true);
create policy "Admin gestiona modelos" on modelos
  for all to authenticated using (true) with check (true);

create policy "Lectura pública de fotos" on fotos_repuesto
  for select using (true);
create policy "Admin gestiona fotos" on fotos_repuesto
  for all to authenticated using (true) with check (true);

commit;
