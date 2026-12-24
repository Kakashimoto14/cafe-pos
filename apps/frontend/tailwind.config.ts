import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        panel: token("panel"),
        well: token("well"),
        tint: token("tint"),
        overlay: token("overlay"),
        line: { DEFAULT: token("line"), strong: token("line-strong") },
        ink: { DEFAULT: token("ink"), soft: token("ink-soft"), mute: token("ink-mute") },
        crema: { DEFAULT: token("crema"), ink: token("crema-ink") },
        danger: { DEFAULT: token("danger"), soft: token("danger-soft") },
        ok: { DEFAULT: token("ok"), soft: token("ok-soft") },
        // Tickets and receipts are paper in either theme.
        paper: { DEFAULT: token("paper"), ink: token("paper-ink"), soft: token("paper-soft"), line: token("paper-line") }
      },
      borderRadius: {
        lg: "6px",
        xl: "8px",
        "2xl": "6px"
      },
      fontFamily: {
        sans: ["Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'DM Mono'", "ui-monospace", "SFMono-Regular", "monospace"]
      }
    }
  },
  plugins: []
} satisfies Config;
