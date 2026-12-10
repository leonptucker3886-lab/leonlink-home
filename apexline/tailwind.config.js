/** Tailwind config for Apexline. Scans the page and the UI module. */
module.exports = {
  content: ['./index.html', './play.html', './js/ui.js', './js/intro.js'],
  relative: true,
  theme: {
    extend: {
      colors: {
        night: '#05070a',
        night2: '#0b0d12',
        panel: '#0f1218',
        line: '#3a2a22',
        ink: '#f3ead8',
        dim: '#b9ae97',
        gold: '#e8a33d',
        goldink: '#241503',
        blood: '#a31621'
      },
      fontFamily: {
        serif: ['Georgia', 'Times New Roman', 'serif']
      },
      boxShadow: {
        panel: '0 10px 30px rgba(0,0,0,.35)'
      }
    }
  },
  plugins: []
};
