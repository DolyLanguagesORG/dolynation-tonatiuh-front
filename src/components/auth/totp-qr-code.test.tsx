import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "@jest/globals";

import { TotpQrCode } from "@/components/auth/totp-qr-code";

describe("TotpQrCode", () => {
  it("renders a synchronous SVG QR element for a valid otpauth URI without innerHTML", () => {
    const uri =
      "otpauth://totp/DolyNation:student%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=DolyNation&algorithm=SHA1&digits=6&period=30";

    const { container } = render(
      <TotpQrCode value={uri} label="Código QR de verificación MFA" />,
    );

    const svg = screen.getByRole("img", {
      name: "Código QR de verificación MFA",
    });
    expect(svg.tagName.toLowerCase()).toBe("svg");
    const path = container.querySelector("path");
    expect(path).not.toBeNull();
    expect(path?.getAttribute("d")?.length).toBeGreaterThan(20);
  });

  it("returns empty output when value is blank", () => {
    const { container } = render(
      <TotpQrCode value="   " label="QR vacío" />,
    );

    expect(container.querySelector("svg")).toBeNull();
  });
});
