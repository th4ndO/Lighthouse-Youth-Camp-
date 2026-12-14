import "server-only";
import QRCode from "qrcode";

/** Ticket QR as inline SVG (teal on white, high contrast for scanners). Encodes only the booking reference. */
export async function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", errorCorrectionLevel: "M", margin: 2, color: { dark: "#264653", light: "#FFFFFF" } });
}
