# Arquitectura — Repuestos Taller Bonilla

Catálogo web de repuestos Mercedes-Benz del taller de mi papá en San Pedro Sula, Honduras.
Este documento describe el sistema con el **modelo C4** (niveles 1 y 2) y explica las decisiones
que lo formaron. Las decisiones más importantes están registradas en [`docs/adr/`](adr/).

> Arquitectura = decisiones difíciles de cambiar después, elegidas por los atributos de calidad
> que importan en **este** contexto, no por moda.

---

## 1. El problema del negocio

Mi papá tiene un taller mecánico especializado en Mercedes-Benz. No se dedica a vender repuestos,
pero tiene un **apartado de repuestos en la bodega** que vende cuando alguien los necesita.

- **No hay un registro formal** de esos repuestos. Hace unos años empecé una lista en Excel:
  revisaba cada pieza, buscaba su precio de referencia en tiendas de repuestos europeas y mi papá
  le agregaba un margen. Llegué a **23 repuestos**, pero en la bodega hay más.
- Intentó venderlos en **Facebook Marketplace**, sin resultados.
- En Honduras **hay pocos talleres enfocados en Mercedes-Benz**, así que estas piezas son difíciles
  de conseguir: hay compradores, pero **no saben que los repuestos existen**.

**El problema no es organizar un inventario: es la falta de visibilidad.** El sistema es una
**vitrina en línea** que mi papá puede compartir con clientes y con cualquier persona que busque
repuestos de Mercedes, y que él mismo puede mantener al día.

---

## 2. Atributos de calidad (en orden de prioridad)

| # | Atributo | Qué significa aquí | Cómo se refleja |
|---|---|---|---|
| 1 | **Visibilidad y facilidad para el comprador** | Que la página cargue en el celular, se vea clara y se pueda compartir | Catálogo público sin login, diseño para celular, enlace fácil de compartir |
| 2 | **Facilidad de uso para el administrador** | Si publicar un repuesto le cuesta a mi papá, el catálogo se queda en 23 | Panel `/admin` con un formulario simple y validación de datos |
| 3 | **Seguridad** | Nadie fuera del taller puede cambiar precios ni borrar repuestos | RLS + un único administrador → [ADR-002](adr/ADR-002-auth.md) |
| 4 | **Costo bajo** | Es un ingreso extra del taller; la página no puede costar más de lo que vende | Planes gratuitos de Vercel y Supabase → [ADR-001](adr/ADR-001-persistencia.md) |
| 5 | **Mantenibilidad** | La mantiene una sola persona | Capas separadas, repositorio con inyección de dependencias, tests y CI |
| — | **Disponibilidad** (baja prioridad) | Si la página se cae un rato, el comprador llama al taller: el costo es casi cero | No se paga redundancia ni un plan con alta disponibilidad |

---

## 3. Nivel 1 — Contexto

```mermaid
flowchart TB
    comprador["👤 Comprador<br/><i>Dueño de un Mercedes-Benz o mecánico<br/>que busca una pieza difícil de conseguir</i>"]
    admin["👤 Administrador<br/><i>Dueño del taller: publica y<br/>retira los repuestos de la bodega</i>"]

    sistema["🖥️ Catálogo Repuestos Taller Bonilla<br/><i>Vitrina en línea con precio, stock,<br/>categoría y modelos compatibles</i>"]

    canales["💬 WhatsApp / Facebook<br/><i>Donde se comparte el enlace<br/>del catálogo</i>"]
    excel["📄 Lista inicial en Excel<br/><i>23 repuestos registrados a mano<br/>(incompleta, migrada una sola vez)</i>"]

    canales -->|"El comprador llega por un enlace compartido"| comprador
    comprador -->|"Consulta el catálogo desde el celular"| sistema
    admin -->|"Inicia sesión y publica o borra repuestos"| sistema
    admin -->|"Comparte el enlace con clientes"| canales
    excel -.->|"Datos limpiados y cargados"| sistema

    classDef persona fill:#08427b,color:#fff,stroke:#052e56
    classDef sistemaPropio fill:#1168bd,color:#fff,stroke:#0b4884
    classDef externo fill:#999999,color:#fff,stroke:#6b6b6b
    class comprador,admin persona
    class sistema sistemaPropio
    class canales,excel externo
```

---

## 4. Estilo arquitectónico

**Monolito modular apoyado en servicios gestionados.**

- Una **sola aplicación Next.js** con capas (presentación, reglas del negocio, acceso a datos).
- **Vercel** como *Platform as a Service*: publica la aplicación en cada merge a `main`.
- **Supabase** como *Backend as a Service*: base de datos, autenticación y (próximamente) archivos.

**¿Por qué no microservicios?** Separar el catálogo, el login y el inventario en servicios
independientes agregaría despliegues, bases de datos y comunicación entre servicios que un solo
desarrollador tendría que mantener, sin ningún beneficio para un catálogo pequeño. Es el mismo
aprendizaje del caso de Prime Video: pasaron a microservicios, se volvió insostenible y regresaron
a un monolito.

---

## 5. Nivel 2 — Contenedores

```mermaid
flowchart TB
    comprador["👤 Comprador"]
    admin["👤 Administrador"]

    subgraph vercel["☁️ Vercel (PaaS)"]
        web["Aplicación web<br/><b>Next.js + React + Tailwind</b><br/><i>Catálogo público (/) y<br/>panel de administración (/admin)</i>"]
    end

    subgraph supabase["☁️ Supabase (BaaS)"]
        db[("Base de datos<br/><b>PostgreSQL</b><br/><i>Políticas RLS: todos leen,<br/>solo el administrador escribe</i>")]
        auth["Autenticación<br/><b>Supabase Auth</b><br/><i>Correo y contraseña,<br/>registro público apagado</i>"]
    end

    subgraph entrega["🔧 Entrega y calidad"]
        github["Repositorio<br/><b>GitHub</b>"]
        actions["Integración continua<br/><b>GitHub Actions</b><br/><i>Tests + cobertura</i>"]
        sonar["Calidad de código<br/><b>SonarCloud</b>"]
    end

    comprador -->|"HTTPS"| web
    admin -->|"HTTPS"| web
    web -->|"Lee y escribe datos<br/>(supabase-js, llave pública)"| db
    web -->|"Inicia y cierra sesión"| auth
    auth -.->|"La sesión decide qué permite RLS"| db

    github -->|"Cada push y pull request"| actions
    actions -->|"Reporte de cobertura"| sonar
    github -->|"Cada merge a main se publica"| web

    classDef persona fill:#08427b,color:#fff,stroke:#052e56
    classDef contenedor fill:#1168bd,color:#fff,stroke:#0b4884
    classDef herramienta fill:#999999,color:#fff,stroke:#6b6b6b
    class comprador,admin persona
    class web,db,auth contenedor
    class github,actions,sonar herramienta
```

---

## 6. Capas dentro de la aplicación web

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Presentación | `app/page.js`, `app/admin/*` | Mostrar la pantalla y recibir lo que escribe el usuario |
| Reglas del negocio | `lib/repuestos.js`, `lib/formato.js` | Validar un repuesto, limpiar la lista de modelos, formatear precios en lempiras |
| Acceso a datos | `lib/repositorioRepuestos.js` | Listar, crear y borrar repuestos. **No conoce a Supabase:** recibe la base de datos inyectada |
| Composición | `lib/repositorio.js` | Único lugar que conecta el repositorio con Supabase |

Gracias a esta separación, las reglas del negocio y el repositorio se prueban sin conexión
(`test/`), y cambiar de base de datos afectaría solo a `lib/repositorio.js`.

---

## 6.1 Modelo de datos

```mermaid
erDiagram
    CATEGORIAS ||--o{ REPUESTOS : "clasifica"
    REPUESTOS ||--o{ REPUESTO_MODELOS : "encaja en"
    MODELOS ||--o{ REPUESTO_MODELOS : "usa"
    REPUESTOS ||--o{ FOTOS_REPUESTO : "tiene"

    CATEGORIAS {
        smallint id PK
        text nombre UK
    }
    REPUESTOS {
        bigint id PK
        text codigo UK
        text nombre
        numeric precio "opcional: vacío = consultar precio"
        integer stock
        boolean disponible "calculado: stock > 0"
        smallint categoria_id FK
        timestamptz created_at
    }
    MODELOS {
        bigint id PK
        text nombre UK
    }
    REPUESTO_MODELOS {
        bigint id PK
        bigint repuesto_id FK
        bigint modelo_id FK
    }
    FOTOS_REPUESTO {
        bigint id PK
        bigint repuesto_id FK
        text url
        smallint orden
    }
```

**Decisión de modelado: normalizar.** Las categorías y los modelos viven en sus propias tablas
y se enlazan por id, en vez de repetir el texto en cada repuesto:

- **Categorías:** agregar una categoría nueva es agregar una fila; no cambia la estructura ni el código.
- **Modelos:** cada modelo existe una sola vez, así un error de escritura no crea un modelo "distinto",
  y queda lista la base para filtrar el catálogo por modelo.
- **Costo:** mostrar un repuesto requiere unir cuatro tablas, y guardar uno con modelos requiere
  buscar o crear cada modelo antes de enlazarlo. Esa complejidad queda escondida en
  `lib/repositorioRepuestos.js`, que entrega a las páginas un repuesto simple.
- **Migración sin cortar el servicio:** el cambio se hizo en dos fases (*expandir y contraer*):
  primero se crearon las tablas nuevas y se copiaron los datos sin borrar nada, se publicó el código
  nuevo y solo después se borraron las columnas viejas.

**Índices** en las llaves foráneas (`categoria_id`, `modelo_id`, `repuesto_id` de las fotos),
porque PostgreSQL no los crea solo. **RLS** en las cinco tablas: todos leen, solo el administrador escribe.

---

## 7. Recorrido de una petición

Cuando un comprador abre el catálogo:

1. El navegador pide la página a **Vercel** por HTTPS.
2. Next.js ejecuta `repositorio.listarCatalogo()` en el servidor.
3. El repositorio consulta **PostgreSQL** en Supabase; RLS permite la lectura pública.
4. Next.js arma el HTML con las tarjetas de repuestos y lo devuelve al navegador.

Cuando el administrador guarda un repuesto, la petición sale del navegador con su sesión y
**RLS verifica en la base de datos** que tenga permiso antes de insertar.

---

## 8. Entrega continua

`push / pull request` → **GitHub Actions** corre los tests con cobertura → **SonarCloud** revisa la
calidad → merge a `main` → **Vercel** publica automáticamente.

---

## 9. Evolución planeada

| Cambio | Por qué | Estado |
|---|---|---|
| Fotos de los repuestos (Supabase Storage) | Sin foto un repuesto no vende; es lo primero que mira un comprador | Siguiente |
| Botón de contacto por WhatsApp | Llevar al comprador del catálogo a la conversación con el taller en un clic | En progreso: aviso "¿No ves tu modelo?" en cada repuesto; falta el número del taller |
| Dominio propio | Un enlace corto con el nombre del taller da más confianza al compartirlo | Planeado |
| Sugerir precio (precio de referencia + margen) | Así se calculaban los precios del Excel | **No por ahora (YAGNI):** se decide hasta que mi papá lo necesite |

## Limitaciones conocidas

**Compatibilidad incompleta.** El administrador conoce por experiencia algunos modelos en los que
encaja cada pieza, pero no necesariamente la lista completa (años, motores y versiones). Los
catálogos grandes resuelven esto con bases de datos de compatibilidad de la industria (por
ejemplo, TecDoc), que son de pago y están pensadas para tiendas grandes: **no se usan (costo, YAGNI)**.

Mitigación:
- El **código de la pieza** es universal: con él se puede confirmar la compatibilidad en sitios de
  referencia, que es como se armó la lista inicial.
- La página no promete una lista completa: cada repuesto muestra **"¿No ves tu modelo?"** e invita a
  consultar al taller con el modelo y año del carro. Una duda se convierte en un contacto con un posible comprador.
- La tabla `modelos` permite, más adelante, que el formulario sugiera modelos ya registrados en vez de
  escribirlos a mano.

## Pendiente de confirmar con el cliente

- Cómo le llegan hoy los compradores y cómo prefiere que lo contacten.
- Por qué cree que no funcionó Marketplace.
- Cuántos repuestos hay en la bodega y cómo calcula el margen sobre el precio de referencia.
- Cómo averigua hoy si una pieza le sirve al carro de un cliente (por código, por experiencia, en alguna página).
