// Cins fotoğraflarını Wikipedia'nın özet servisinden yükler (Wikimedia Commons görselleri).
(function () {
  var figs = document.querySelectorAll('.bph[data-wiki]');
  if (!('IntersectionObserver' in window)) { figs.forEach(load); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); load(en.target); } });
  }, { rootMargin: '400px' });
  figs.forEach(function (f) { io.observe(f); });

  function load(fig) {
    var t = fig.getAttribute('data-wiki');
    if (!t) return;
    fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.thumbnail || !/^https:\/\/upload\.wikimedia\.org\//.test(d.thumbnail.source)) return;
        var small = d.thumbnail.source;
        var big = small.replace(/\/(\d+)px-([^\/]+)$/, '/500px-$2');
        var img = new Image();
        img.alt = (fig.closest('.breed').querySelector('h3') || {}).textContent || '';
        img.referrerPolicy = 'no-referrer';
        img.onerror = function () { if (img.src !== small) img.src = small; };
        img.onload = function () {
          fig.textContent = '';
          fig.appendChild(img);
          var cap = document.createElement('figcaption');
          var a = document.createElement('a');
          var fm = small.match(/\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^\/]+)\//);
          a.href = fm ? 'https://commons.wikimedia.org/wiki/File:' + fm[1] : 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t);
          a.rel = 'noopener'; a.target = '_blank'; a.textContent = 'Foto: Wikimedia Commons';
          a.title = 'Fotoğrafın sahibi ve lisansı';
          cap.appendChild(a); fig.appendChild(cap);
        };
        img.src = big;
      })
      .catch(function () {});
  }
})();
