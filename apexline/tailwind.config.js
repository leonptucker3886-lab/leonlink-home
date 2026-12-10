/** Tailwind config for Apexline. Scans the page and the UI module. */
module.exports = {
  content: ['./index.html', './play.html', './js/ui.js', './js/intro.js'],
  theme: {
    extend: {
      colors: {
        night: '#0a0f16',
        night2: '#101722',
        panel: '#141c29',
        line: '#26334a',
        ink: '#f3ead8',
        dim: '#c9bfa8',
        gold: '#e8a33d',
        goldink: '#241503',
        blood: '#b3232a'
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
