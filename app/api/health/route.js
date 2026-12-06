import { repositorio } from "../../../lib/repositorio";

// Nunca guardar en caché: cada consulta debe comprobar la base de datos en ese momento
export const dynamic = "force-dynamic";

// Healthcheck: GET /api/health
// Responde 200 si la aplicación y la base de datos funcionan, 503 si la base no responde.
export async function GET() {
  const revisadoEn = new Date().toISOString();

  try {
    const { repuestos } = await repositorio.comprobarConexion();
    return Response.json({ status: "ok", db: "ok", repuestos, revisadoEn });
  } catch (error) {
    return Response.json(
      { status: "error", db: "error", detalle: error.message, revisadoEn },
      { status: 503 }
    );
  }
}