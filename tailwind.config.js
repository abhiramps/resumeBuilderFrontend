/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#182139",
          muted: "#58657D",
          subtle: "#344663",
        },
        accent: {
          DEFAULT: "#5742CE",
          hover: "#4834B8",
          soft: "#EEEBFF",
          border: "#8072DA",
          "on-dark": "#C3BAFF",
        },
        surface: "#FFFFFF",
        canvas: "#F6F7FB",
        "border-ui": {
          DEFAULT: "#DEE2EC",
          strong: "#CBD1DF",
        },
        primary: {
          50: "#F4F2FF",
          100: "#EEEBFF",
          200: "#DDD6FE",
          300: "#C3BAFF",
          400: "#8072DA",
          500: "#5742CE",
          600: "#4834B8",
          700: "#3B289B",
          800: "#2F207C",
          900: "#182139",
          DEFAULT: "#5742CE",
        },
        secondary: "#58657D",
        text: "#182139",
        success: {
          DEFAULT: "#09755C",
          soft: "#E0F6ED",
        },
        warning: {
          DEFAULT: "#75492E",
          soft: "#FFF1DE",
        },
        danger: {
          DEFAULT: "#A73543",
          soft: "#FDF2F3",
        },
        error: "#A73543",
        // Enhanced brand colors
        brand: {
          primary: "#5742CE",
          secondary: "#8072DA",
          accent: "#EEEBFF",
        },
      },
      borderRadius: {
        control: "10px",
        card: "14px",
        hero: "18px",
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        "ats-safe": [
          "Arial",
          "Helvetica",
          "Times New Roman",
          "Georgia",
          "Calibri",
          "sans-serif",
        ],
      },
      spacing: {
        18: "4.5rem",
        88: "22rem",
      },
      animation: {
        blob: "blob 10s infinite",
        "blob-slow": "blob 15s infinite",
        "slide-up": "slide-up 0.3s ease-out forwards",
        "slide-down": "slide-down 0.3s ease-out forwards",
        "fade-in": "fade-in 0.2s ease-out forwards",
        "fade-in-up": "fade-in-up 0.5s ease-out forwards",
        "scale-in": "scale-in 0.3s ease-out forwards",
        "shimmer": "shimmer 2s infinite",
        "float": "float 3s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "gradient-shift": "gradient-shift 8s ease infinite",
        "ripple": "ripple 0.6s ease-out",
      },
      keyframes: {
        "slide-up": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "slide-down": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        blob: {
          "0%": { transform: "translate(0px, 0px) scale(1)" },
          "33%": { transform: "translate(30px, -50px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 20px) scale(0.9)" },
          "100%": { transform: "translate(0px, 0px) scale(1)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px rgba(79, 70, 229, 0.4)" },
          "50%": { boxShadow: "0 0 30px rgba(79, 70, 229, 0.6)" },
        },
        "gradient-shift": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        ripple: {
          "0%": { transform: "scale(0)", opacity: "1" },
          "100%": { transform: "scale(4)", opacity: "0" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-mesh': 'radial-gradient(at 40% 20%, hsla(28,100%,74%,0.15) 0px, transparent 50%), radial-gradient(at 80% 0%, hsla(189,100%,56%,0.15) 0px, transparent 50%), radial-gradient(at 0% 50%, hsla(355,100%,93%,0.15) 0px, transparent 50%), radial-gradient(at 80% 50%, hsla(340,100%,76%,0.15) 0px, transparent 50%), radial-gradient(at 0% 100%, hsla(22,100%,77%,0.15) 0px, transparent 50%), radial-gradient(at 80% 100%, hsla(242,100%,70%,0.15) 0px, transparent 50%), radial-gradient(at 0% 0%, hsla(343,100%,76%,0.15) 0px, transparent 50%)',
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgba(24, 33, 57, 0.05)',
        'glow': '0 0 20px rgba(79, 70, 229, 0.4)',
        'glow-lg': '0 0 30px rgba(79, 70, 229, 0.5)',
        'glow-purple': '0 0 25px rgba(124, 58, 237, 0.4)',
        'glow-pink': '0 0 25px rgba(236, 72, 153, 0.4)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
