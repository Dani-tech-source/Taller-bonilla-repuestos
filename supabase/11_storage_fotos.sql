-- 11 · Fotos de los repuestos: almacenamiento (Supabase Storage)
--
-- 1. Crea el "bucket" fotos-repuestos: la carpeta en la nube donde se guardan
--    los archivos. Es público para LEER (el catálogo muestra las fotos a todos).
-- 2. Políticas: solo el administrador (sesión iniciada) puede subir, cambiar o
--    borrar archivos — la misma regla que en las tablas (ADR-002).
-- 3. Agrega fotos_repuesto.ruta: dónde está el archivo dentro del bucket.
--    Hace falta para borrar el archivo cuando se borra el repuesto (el
--    "on delete cascade" borra la fila, pero no el archivo).
--
-- Todo va dentro de una transacción: si algo falla, no se aplica nada.

begin;

-- 1. BUCKET -------------------------------------------------------------------
-- Límite de 5 MB por archivo como red de seguridad (las fotos se comprimen en el
-- navegador a ~200 KB antes de subirse) y solo formatos de imagen.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fotos-repuestos',
  'fotos-repuestos',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- 2. POLÍTICAS DE LOS ARCHIVOS -----------------------------------------------
create policy "Lectura pública de fotos de repuestos" on storage.objects
  for select using (bucket_id = 'fotos-repuestos');

create policy "Admin sube fotos de repuestos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos-repuestos');

create policy "Admin cambia fotos de repuestos" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos-repuestos')
  with check (bucket_id = 'fotos-repuestos');

create policy "Admin borra fotos de repuestos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos-repuestos');

-- 3. RUTA DEL ARCHIVO EN fotos_repuesto --------------------------------------
-- La tabla está vacía, así que la columna puede ser obligatoria desde ya.
alter table fotos_repuesto add column ruta text not null;
alter table fotos_repuesto add constraint fotos_repuesto_ruta_unica unique (ruta);

commit;
