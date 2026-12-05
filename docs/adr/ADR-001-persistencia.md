# ADR-001: Usar Supabase (Postgres gestionado) como backend en vez de un servidor propio

- **Estado:** Aceptada (propuesta al inicio, evaluada y ratificada el 2026-12-05)
- **Fecha original:** 2026-10-30
- **Autor:** Dani Bonilla

## Contexto

El taller necesita una vitrina en línea para los repuestos de su bodega (ver
[arquitectura](../arquitectura.md)). Hacía falta:

- Una **base de datos relacional**: un repuesto encaja en varios modelos de Mercedes-Benz.
- **Inicio de sesión** para que solo el dueño del taller publique o borre repuestos.
- Más adelante, **guardar fotos**.

Restricciones: lo construye **un solo desarrollador**, el taller **no puede pagar** un servidor ni a
alguien que lo mantenga, y la página es un ingreso extra cuyo éxito todavía no se conoce.

**Cómo se tomó la decisión:** al empezar el proyecto, Supabase fue propuesto por el asistente de IA
con el que trabajo y lo acepté sin comparar alternativas. Con el proyecto avanzado y los atributos
de calidad claros, comparé las opciones de abajo y decidí mantenerlo.

## Alternativas consideradas

| Opción | A favor | En contra |
|---|---|---|
| **SQL Server** (la herramienta que ya conocía, con Management Studio) | Ya sé usarlo | Es local: la página pública no puede leerlo sin montar y pagar un servidor |
| **Servidor propio** (Node.js + PostgreSQL en un VPS) | Control total | Hay que programar la API, el login y la seguridad; pagar y mantener el servidor |
| **Firebase** | Gestionado, login incluido, plan gratis | Base de datos de documentos (NoSQL): la relación repuesto ↔ modelos es menos natural y no usa SQL |
| **Supabase** | PostgreSQL gestionado (SQL, como lo que ya conocía), login, archivos y RLS incluidos, plan gratis, se administra desde una página web | Dependencia de un proveedor y límites del plan gratis |

## Decisión

Usar **Supabase** como backend: **PostgreSQL** para los datos, **Supabase Auth** para el login del
administrador y, próximamente, **Supabase Storage** para las fotos. La aplicación Next.js se conecta
con `supabase-js`, sin un servidor intermedio propio, y en el **plan gratuito**.

## Consecuencias

**Positivas**
- Costo cero: el taller no paga hosting de base de datos.
- Sin servidor que programar ni mantener; me concentro en lo que ve el comprador.
- Base de datos **relacional real**: llaves foráneas, `check`, `unique` y borrado en cascada.
- Login y seguridad por fila incluidos (ver [ADR-002](ADR-002-auth.md)).

**Negativas (lo que se sacrifica)**
- **Pausa por inactividad:** el plan gratuito pausa el proyecto si tiene poca actividad durante una
  semana. Una vitrina con pocas visitas puede caer en eso y el catálogo dejaría de cargar.
- **Límites de espacio:** 500 MB de base de datos y 1 GB para archivos. Las fotos tendrán que
  comprimirse antes de subirlas.
- **Dependencia del proveedor** (*vendor lock-in*): si Supabase cambia sus condiciones, hay que migrar.
- La seguridad vive en SQL (políticas RLS), no en el código de la aplicación.

**Mitigación**
- Pausa: una tarea programada en GitHub Actions puede consultar la base cada pocos días. El plan
  Pro (25 USD/mes) evitaría la pausa, pero **no se justifica** hasta que la página genere ventas.
- Proveedor: todo el acceso a datos pasa por `lib/repositorioRepuestos.js`, que **recibe la base de
  datos inyectada** (inversión de dependencias). Cambiar de proveedor afecta a `lib/repositorio.js`
  y al repositorio, no a las páginas.
- El esquema está versionado en `supabase/*.sql` y se puede recrear en cualquier PostgreSQL.

**Por qué valió la pena para el cliente:** se acepta el riesgo de que la página se pause, en una
vitrina donde la disponibilidad es la prioridad más baja, a cambio de **costo cero** y de poder
publicar rápido. Para un taller que todavía no sabe si venderá en línea, gastar primero y validar
después sería la decisión equivocada.
