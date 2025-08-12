/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { clinicbg1:"#e6f4ff", clinicbg2:"#cbe8f9" }, boxShadow: { soft: "0 8px 30px rgba(17,24,39,.08)" } } },
  plugins: []
};
