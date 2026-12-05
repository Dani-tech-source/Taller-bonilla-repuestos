# ADR-002: Proteger los datos con políticas RLS en la base de datos y un único administrador

- **Estado:** Aceptada
- **Fecha:** 2026-11-26
- **Autor:** Dani Bonilla

## Contexto

La aplicación web se conecta a Supabase **desde el navegador** con una llave pública
(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), que cualquiera puede ver con las herramientas del
navegador. Si los permisos solo se revisaran en la página (por ejemplo, escondiendo el botón
"Borrar"), cualquiera podría usar la llave directamente y cambiar precios o borrar los repuestos
del taller.

El catálogo debe ser **público para leer** (es una vitrina), pero solo el **dueño del taller** debe
poder publicar, editar o borrar.

## Alternativas consideradas

1. **Revisar permisos solo en la interfaz:** simple, pero inseguro con una llave pública.
2. **Servidor intermedio con una llave secreta:** seguro, pero agrega un servidor que mantener
   (contradice [ADR-001](ADR-001-persistencia.md)).
3. **Row Level Security (RLS) en PostgreSQL + Supabase Auth:** la base de datos misma decide qué
   puede hacer cada petición según si trae una sesión iniciada.

## Decisión

- Activar **RLS** en todas las tablas.
- Política de **lectura pública** (`select` para `anon` y `authenticated`).
- Políticas de **insert, update y delete solo para `authenticated`** (`supabase/08_permisos_admin.sql`).
- **Apagar el registro público** en Supabase Auth y crear a mano un único usuario administrador.
  Así, "tener sesión iniciada" equivale a "ser el administrador".

## Consecuencias

**Positivas**
- Aunque alguien use la llave pública fuera de la página, **no puede modificar nada** sin sesión.
- **Mínimo privilegio:** el visitante solo puede leer.
- La seguridad no depende de un servidor propio.

**Negativas (lo que se sacrifica)**
- Las reglas viven en SQL y es fácil olvidarlas al crear una tabla nueva.
- Cuando RLS bloquea un borrado, Supabase **no devuelve error**: simplemente no borra nada. Por eso
  `repositorio.borrar()` revisa cuántas filas se borraron y avisa al usuario.
- Un solo rol: si el taller llega a tener empleados con permisos distintos, habrá que agregar roles
  (por ejemplo, una tabla de administradores usada en las políticas).
