import { ImageResponse } from "next/og";

// Imagen que aparece al compartir el enlace (Open Graph). Next.js la genera sola.
export const alt = "Repuestos Taller Bonilla — Mercedes-Benz en San Pedro Sula";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ImagenParaCompartir() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#111827",
          color: "#ffffff",
        }}
      >
        <div style={{ fontSize: 36, color: "#9ca3af" }}>Mercedes-Benz · San Pedro Sula</div>
        <div style={{ fontSize: 84, fontWeight: 700, marginTop: 16 }}>Repuestos Taller Bonilla</div>
        <div style={{ fontSize: 36, color: "#d1d5db", marginTop: 24 }}>
          Precio, disponibilidad y modelos compatibles
        </div>
      </div>
    ),
    size
  );
}