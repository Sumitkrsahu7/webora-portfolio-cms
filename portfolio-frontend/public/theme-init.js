(function () {
  try {
    var saved = localStorage.getItem('theme_preference');
    var theme = saved === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#FAF9F6' : '#0A0B0E');
    }
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
