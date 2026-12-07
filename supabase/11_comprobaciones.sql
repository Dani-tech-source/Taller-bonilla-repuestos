-- Comprobaciones después de correr 11_storage_fotos.sql

-- 1. El bucket existe y es público (esperado: 1 fila, public = true, 5242880)
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'fotos-repuestos';

-- 2. Las 4 políticas de los archivos (esperado: 4 filas)
select policyname, cmd
from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname ilike '%fotos de repuestos%'
order by cmd;


-- 3. Columnas de fotos_repuesto (esperado: id, repuesto_id, url, orden, created_at, ruta)
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'fotos_repuesto'
order by ordinal_position;