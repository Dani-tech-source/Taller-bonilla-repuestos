-- Comprobaciones después de correr 12_usuario_demo.sql
-- Correr cada consulta por separado (seleccionarla y Run).

-- 1. Administradores (esperado: tu correo y el del dueño del taller; NO el demo)
select u.email, a.created_at
from administradores a
join auth.users u on u.id = a.user_id
order by u.email;

-- 2. Columna nueva en repuestos (esperado: creado_por, uuid, YES)
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'repuestos' and column_name = 'creado_por';

-- 3. Los repuestos que ya existían quedan sin dueño (esperado: total = sin_dueno)
select count(*) as total, count(*) filter (where creado_por is null) as sin_dueno
from repuestos;

-- 4. Políticas de escritura (esperado: 3 de repuestos, 3 de repuesto_modelos,
--    1 de fotos_repuesto, 3 de modelos, 1 de categorias)
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public' and cmd <> 'SELECT'
order by tablename, cmd;

-- 5. Políticas de los archivos (esperado: 4 filas: lectura pública + subir, cambiar, borrar)
select policyname, cmd
from pg_policies
where schemaname = 'storage' and tablename = 'objects' and policyname ilike '%fotos de repuestos%'
order by cmd;

-- 6. DESPUÉS de crear el usuario demo: confirmar que NO es administrador
--    (esperado: demo@... con es_administrador = false)
select u.email, exists (select 1 from administradores a where a.user_id = u.id) as es_administrador
from auth.users u
order by u.email;
