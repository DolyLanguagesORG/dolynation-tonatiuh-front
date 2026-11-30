"use client";

import { create as createQrCode } from "qrcode";
import { useMemo } from "react";

export interface TotpQrCodeProps {
  /** URI `otpauth://` que se codificará como QR. */
  value: string;
  /** Tamaño visual en píxeles del lienzo SVG cuadrado. */
  size?: number;
  /** Etiqueta accesible descriptiva para lectores de pantalla. */
  label: string;
  className?: string;
}

const QUIET_ZONE_MODULES = 2;

/**
 * Renderiza un código QR vectorial puro en React (`<svg><path /></svg>`)
 * a partir de una URI TOTP `otpauth://`, sin emplear `dangerouslySetInnerHTML`.
 */
export function TotpQrCode({
  value,
  size = 192,
  label,
  className = "",
}: TotpQrCodeProps) {
  const qrGeometry = useMemo(() => {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const symbol = createQrCode(trimmed, { errorCorrectionLevel: "M" });
      const moduleCount = symbol.modules.size;
      const totalSize = moduleCount + QUIET_ZONE_MODULES * 2;
      const commands: string[] = [];

      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          if (symbol.modules.get(row, col)) {
            const x = col + QUIET_ZONE_MODULES;
            const y = row + QUIET_ZONE_MODULES;
            commands.push(`M${x},${y}h1v1h-1z`);
          }
        }
      }

      return {
        viewBox: `0 0 ${totalSize} ${totalSize}`,
        pathData: commands.join(""),
      };
    } catch {
      return null;
    }
  }, [value]);

  if (!qrGeometry) {
    return null;
  }

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={qrGeometry.viewBox}
      shapeRendering="crispEdges"
      className={`rounded-base border border-default bg-white text-black ${className}`.trim()}
    >
      <rect width="100%" height="100%" fill="#ffffff" />
      <path d={qrGeometry.pathData} fill="currentColor" />
    </svg>
  );
}
