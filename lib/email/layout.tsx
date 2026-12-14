/* eslint-disable @next/next/no-head-element, @next/next/no-img-element -- this renders email HTML, not a Next.js page */
import { site } from "@/lib/site";

/**
 * Brand email shell (brief §8): logo on a teal header, coral button, church
 * footer. Inline styles + tables because email clients ignore CSS files.
 * Fonts fall back to Arial/Impact (web fonts are unreliable in email).
 */
const C = { teal: "#264653", coral: "#C8553D", mustard: "#E9C46A", cream: "#F6F1E7" };

export function EmailLayout({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width" />
      </head>
      <body style={{ margin: 0, padding: 0, background: C.cream, fontFamily: "Archivo, Arial, sans-serif", color: C.teal }}>
        <div style={{ display: "none", maxHeight: 0, overflow: "hidden" }}>{preview}</div>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ background: C.cream }}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "24px 12px" }}>
                <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ maxWidth: 600, background: "#ffffff", borderRadius: 16, overflow: "hidden" }}>
                  <tbody>
                    <tr>
                      <td align="center" style={{ background: C.teal, padding: "28px 24px" }}>
                        {/* Horizontal white lockup at its 300px minimum (Brand Guide p.04) */}
                        <img src={`${site.url}/brand/horizontal-white.png`} width={300} height={115} alt={site.name} style={{ display: "block", border: 0 }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "32px 28px", fontSize: 16, lineHeight: 1.6 }}>{children}</td>
                    </tr>
                    <tr>
                      <td style={{ background: C.cream, padding: "20px 28px", fontSize: 13, lineHeight: 1.5, color: C.teal }}>
                        <strong>{site.church}</strong>
                        <br />
                        {site.contact.address} · {site.contact.phone} · {site.contact.email}
                        <br />
                        You get this email because of a booking with {site.name}.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return (
    <h1 style={{ fontFamily: "Anton, Impact, 'Arial Black', sans-serif", fontWeight: 400, textTransform: "uppercase", fontSize: 30, lineHeight: 1.1, margin: "0 0 16px", color: C.teal }}>
      {children}
    </h1>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: "0 0 14px" }}>{children}</p>;
}

/** Coral button: white text 18px bold on deep coral (large text, passes AA). */
export function EmailButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: "22px 0" }}>
      <tbody>
        <tr>
          <td style={{ background: C.coral, borderRadius: 999 }}>
            <a href={href} style={{ display: "inline-block", padding: "14px 28px", color: "#ffffff", fontSize: 18, fontWeight: 700, textDecoration: "none" }}>
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function Box({ children }: { children: React.ReactNode }) {
  return <div style={{ background: C.cream, borderRadius: 12, padding: "16px 18px", margin: "16px 0" }}>{children}</div>;
}

export function Rule() {
  return <div style={{ width: 64, height: 4, background: C.mustard, borderRadius: 4, margin: "0 0 18px" }} />;
}
