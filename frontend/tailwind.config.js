/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
          border: "hsl(var(--card-border))"
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          hover: "hsl(var(--primary-hover))",
          foreground: "hsl(var(--foreground))"
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          hover: "hsl(var(--secondary-hover))",
          foreground: "hsl(var(--foreground))"
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))"
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))"
        },
        status: {
          new: "hsl(var(--color-new))",
          qualified: "hsl(var(--color-qualified))",
          interested: "hsl(var(--color-interested))",
          followup: "hsl(var(--color-followup))",
          lost: "hsl(var(--color-lost))"
        }
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        brand: ["Outfit", "sans-serif"]
      },
      borderRadius: {
        lg: "8px",
        xl: "12px"
      }
    },
  },
  plugins: [],
}
