export default {
  content: ['./index.html','./src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: { primary: { DEFAULT:'#135bec','50':'#eff4ff','100':'#dbe8fe','700':'#1746d4','800':'#1939ab' } },
      fontFamily: { display: ['Manrope','sans-serif'] },
    }
  },
  plugins: []
}
