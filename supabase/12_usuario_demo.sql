-- 12. USUARIO DEMO CON PERMISOS LIMITADOS (principio de mínimo privilegio)
--
-- Antes: cualquier usuario con sesión podía agregar, editar y borrar TODO.
-- Ahora:
--   * Administradores (tabla "administradores"): pueden todo, como antes.
--   * Cualquier otro usuario con sesión (por ejemplo, el usuario demo del profesor):
--     puede AGREGAR repuestos, y editar, cambiar stock, poner fotos y borrar
--     SOLO los repuestos que él mismo creó. Los demás quedan protegidos.
-- La regla vive en la base de datos (RLS): aunque alguien llame a la API sin
-- usar la página, Postgres rechaza el cambio.
--
-- IMPORTANTE: correr este archivo ANTES de crear el usuario demo. En el paso 1
-- se marcan como administradores todos los usuarios que existen en ese momento
-- (el del desarrollador y el del dueño del taller).
--
-- Todo va en una transacción: si algo falla, no se aplica nada.

begin;

-- 1. ADMINISTRADORES ---------------------------------------------------------
create table administradores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Nadie la puede leer ni cambiar desde la página: solo se usa dentro de las funciones
alter table administradores enable row level security;

insert into administradores (user_id)
select id from auth.users;

-- ¿El usuario con sesión es administrador?
-- "security definer": la función puede leer la tabla aunque el usuario no tenga permiso.
create function es_admin() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from administradores where user_id = auth.uid());
$$;

-- 2. QUIÉN CREÓ CADA REPUESTO ------------------------------------------------
-- Se llena sola con el usuario que lo agrega. Los repuestos que ya existían
-- quedan sin dueño (null): solo un administrador los puede cambiar.
alter table repuestos
  add column creado_por uuid default auth.uid() references auth.users (id) on delete set null;

-- ¿El usuario con sesión puede cambiar este repuesto (y sus modelos y fotos)?
create function puede_editar_repuesto(id_repuesto bigint) returns boolean
language sql stable security definer set search_path = public
as $$
  select es_admin()
      or exists (select 1 from repuestos where id = id_repuesto and creado_por = auth.uid());
$$;

grant execute on function es_admin() to authenticated;
grant execute on function puede_editar_repuesto(bigint) to authenticated;

-- 3. REPUESTOS ---------------------------------------------------------------
drop policy "Admin agrega repuestos" on repuestos;
drop policy "Admin edita repuestos" on repuestos;
drop policy "Admin borra repuestos" on repuestos;

create policy "Agregar repuestos propios" on repuestos
  for insert to authenticated
  with check (es_admin() or creado_por = auth.uid());

create policy "Editar repuestos propios o como admin" on repuestos
  for update to authenticated
  using (es_admin() or creado_por = auth.uid())
  with check (es_admin() or creado_por = auth.uid());

create policy "Borrar repuestos propios o como admin" on repuestos
  for delete to authenticated
  using (es_admin() or creado_por = auth.uid());

-- 4. MODELOS COMPATIBLES DE CADA REPUESTO ------------------------------------
drop policy "Admin agrega compatibilidad" on repuesto_modelos;
drop policy "Admin edita compatibilidad" on repuesto_modelos;
drop policy "Admin borra compatibilidad" on repuesto_modelos;

create policy "Agregar compatibilidad de repuestos propios" on repuesto_modelos
  for insert to authenticated
  with check (puede_editar_repuesto(repuesto_id));

create policy "Editar compatibilidad de repuestos propios" on repuesto_modelos
  for update to authenticated
  using (puede_editar_repuesto(repuesto_id))
  with check (puede_editar_repuesto(repuesto_id));

create policy "Borrar compatibilidad de repuestos propios" on repuesto_modelos
  for delete to authenticated
  using (puede_editar_repuesto(repuesto_id));

-- 5. FOTOS DE CADA REPUESTO --------------------------------------------------
drop policy "Admin gestiona fotos" on fotos_repuesto;

create policy "Gestionar fotos de repuestos propios" on fotos_repuesto
  for all to authenticated
  using (puede_editar_repuesto(repuesto_id))
  with check (puede_editar_repuesto(repuesto_id));

-- 6. LISTA DE MODELOS --------------------------------------------------------
-- Cualquier usuario con sesión puede agregar un modelo nuevo. La página usa
-- "upsert", que también hace un UPDATE cuando el modelo ya existe, por eso el
-- UPDATE se permite; un trigger impide que alguien que no es administrador
-- le cambie el nombre a un modelo. Borrar modelos: solo administradores.
drop policy "Admin gestiona modelos" on modelos;

create policy "Agregar modelos" on modelos
  for insert to authenticated with check (true);

create policy "Actualizar modelos" on modelos
  for update to authenticated using (true) with check (true);

create policy "Borrar modelos como admin" on modelos
  for delete to authenticated using (es_admin());

create function proteger_nombre_modelo() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.nombre is distinct from old.nombre and not es_admin() then
    raise exception 'Solo un administrador puede cambiar el nombre de un modelo';
  end if;
  return new;
end;
$$;

create trigger proteger_nombre_modelo
  before update on modelos
  for each row execute function proteger_nombre_modelo();

-- 7. CATEGORÍAS: solo administradores (la página no las cambia) ---------------
drop policy "Admin gestiona categorías" on categorias;

create policy "Gestionar categorías como admin" on categorias
  for all to authenticated
  using (es_admin()) with check (es_admin());

-- 8. ARCHIVOS DE FOTOS EN STORAGE --------------------------------------------
-- Las fotos se guardan como "<id del repuesto>/<nombre>.jpg".
-- Subir: solo en la carpeta de un repuesto que el usuario puede editar.
-- Cambiar o borrar: administradores, o quien subió el archivo.
drop policy "Admin sube fotos de repuestos" on storage.objects;
drop policy "Admin cambia fotos de repuestos" on storage.objects;
drop policy "Admin borra fotos de repuestos" on storage.objects;

create policy "Subir fotos de repuestos propios" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos-repuestos'
    and case
      when (storage.foldername(name))[1] ~ '^[0-9]+$'
        then puede_editar_repuesto(((storage.foldername(name))[1])::bigint)
      else es_admin()
    end
  );

create policy "Cambiar fotos de repuestos propios" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos-repuestos' and (es_admin() or owner_id = (auth.uid())::text))
  with check (bucket_id = 'fotos-repuestos' and (es_admin() or owner_id = (auth.uid())::text));

create policy "Borrar fotos de repuestos propios" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos-repuestos' and (es_admin() or owner_id = (auth.uid())::text));

commit;
