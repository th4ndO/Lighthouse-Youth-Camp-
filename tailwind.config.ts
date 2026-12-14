import type { Config } from "tailwindcss";

/**
 * Brand tokens from the Lighthouse Youth Camp Brand Guide (p.06).
 * Measured contrast (WCAG AA needs 4.5:1 small text, 3:1 large = 24px, or 18.66px bold):
 *   teal on cream 8.95  -> any text
 *   coral-deep on cream 3.87, cream on coral-deep 3.87, white on coral-deep 4.35 -> LARGE text only
 *   coral on cream 2.62 -> never text (decoration only); coral on teal 3.42 -> large text only
 *   mustard on teal 6.03 -> any text; mustard on cream -> never text
 * So: small text and links are teal. Buttons are coral-deep with 18px bold labels.
 * Coral headings sit on teal; on cream, big headings use coral-deep.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        teal: { DEFAULT: "#264653", 50: "#EEF3F4", 100: "#D5E1E4", 700: "#1D3640", 900: "#142730" },
        coral: { DEFAULT: "#E07A5F", deep: "#C8553D" },
        mustard: "#E9C46A",
        sage: { DEFAULT: "#84B59F", light: "#DCEBE3", deep: "#4D7F69" }, // deep: sage darkened to 4.1:1 on cream, for large text only
        cream: { DEFAULT: "#F6F1E7", dark: "#ECE4D3" },
      },
      fontFamily: {
        heading: ["var(--font-anton)", "Impact", "Arial Black", "sans-serif"],
        sans: ["var(--font-archivo)", "Arial", "sans-serif"],
      },
      borderRadius: { card: "1.25rem" },
      boxShadow: {
        card: "0 1px 2px rgb(38 70 83 / 0.06), 0 4px 16px rgb(38 70 83 / 0.06)",
        glow: "0 0 0 3px rgb(233 196 106 / 0.45), 0 6px 24px rgb(224 122 95 / 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
