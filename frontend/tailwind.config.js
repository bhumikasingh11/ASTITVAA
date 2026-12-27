/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0F0D0E",
        surface: "#191516",
        elevated: "#231D1E",
        sunsetred: "#E86A6A",
        coral: "#F28B7B",
        peach: "#F5A27F",
        orange: "#F2A65A",
        dustypink: "#D98B9C",
        lavender: "#B99AA8",
        offwhite: "#F5EDE9",
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        sunset: "linear-gradient(120deg, #E86A6A 0%, #F28B7B 35%, #F5A27F 65%, #F2A65A 100%)",
        "sunset-radial": "radial-gradient(circle at 50% 30%, rgba(242,166,90,0.18), rgba(15,13,14,0) 60%)",
      },
      boxShadow: {
        glow: "0 0 60px rgba(242,139,123,0.25)",
        card: "0 10px 30px rgba(0,0,0,0.35)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
}
