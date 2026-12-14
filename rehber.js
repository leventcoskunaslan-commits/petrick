// Cins fotoğraflarını Wikipedia'dan (Wikimedia Commons görselleri) yükler.
(function () {
  var figs = [].slice.call(document.querySelectorAll('.bph[data-wiki]'));
  if (!figs.length || !window.fetch) return;
  var titles = figs.map(function (f) { return f.getAttribute('data-wiki'); }).filter(Boolean);
  var okImg = /^https:\/\/upload\.wikimedia\.org\//;

  function show(fig, src, file) {
    if (!okImg.test(src || '')) return;
    var img = new Image();
    img.alt = ((fig.parentNode.querySelector('h3') || {}).textContent || '').replace(/ bakımı$/, '');
    img.decoding = 'async';
    img.onload = function () {
      fig.textContent = '';
      fig.appendChild(img);
      var cap = document.createElement('figcaption'), a = document.createElement('a');
      a.href = file ? 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_')) :
        'https://en.wikipedia.org/wiki/' + encodeURIComponent(fig.getAttribute('data-wiki'));
      a.rel = 'noopener'; a.target = '_blank'; a.textContent = 'Foto: Wikimedia Commons';
      a.title = 'Fotoğrafın sahibi ve lisansı';
      cap.appendChild(a); fig.appendChild(cap);
    };
    img.src = src;
  }

  // Yedek yol: sayfa özeti servisi
  function viaSummary(fig) {
    fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(fig.getAttribute('data-wiki')))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.thumbnail) return;
        var m = d.thumbnail.source.match(/\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^\/]+)\//);
        show(fig, d.thumbnail.source, m ? decodeURIComponent(m[1]) : '');
      }).catch(function () {});
  }

  var url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*' +
    '&prop=pageimages&piprop=thumbnail%7Cname&pithumbsize=480&pilimit=50&redirects=1&titles=' +
    encodeURIComponent(titles.join('|'));
  fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    var q = (d && d.query) || {}, map = {};
    (q.normalized || []).concat(q.redirects || []).forEach(function (x) { map[x.from] = x.to; });
    var byTitle = {};
    (q.pages || []).forEach(function (p) { if (p.thumbnail) byTitle[p.title] = p; });
    figs.forEach(function (fig) {
      var t = fig.getAttribute('data-wiki').replace(/_/g, ' '), seen = 0;
      while (map[t] && seen++ < 5) t = map[t];
      var p = byTitle[t];
      if (p) show(fig, p.thumbnail.source, p.pageimage); else viaSummary(fig);
    });
  }).catch(function () { figs.forEach(viaSummary); });
})();
