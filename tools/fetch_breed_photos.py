"""GitHub Actions üzerinde çalışır: her cins için Wikipedia sayfasının ana görselini
Wikimedia Commons'tan indirir, img/cins/<slug>.jpg olarak kaydeder ve
fotoğrafçı/lisans bilgilerini img/cins/credits.json dosyasına yazar."""
import json, os, re, time, urllib.parse, urllib.request, html

UA = 'PetrickPetshopSite/1.0 (https://petrick.com.tr; site photo sync)'
API = 'https://en.wikipedia.org/w/api.php'
OUT = 'img/cins'
os.makedirs(OUT, exist_ok=True)


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def api(params):
    params = dict(params, format='json', formatversion='2')
    return json.loads(get(API + '?' + urllib.parse.urlencode(params)))


def strip(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


breeds = json.load(open('tools/breeds.json', encoding='utf-8'))
credits = {}
for b in breeds:
    try:
        d = api({'action': 'query', 'prop': 'pageimages', 'piprop': 'name', 'redirects': 1, 'titles': b['wiki']})
        pages = d['query']['pages']
        name = pages[0].get('pageimage') if pages else None
        if not name:
            print('gorsel yok:', b['wiki']); continue
        d = api({'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 800,
                 'titles': 'File:' + name})
        info = d['query']['pages'][0]['imageinfo'][0]
        meta = info.get('extmetadata', {})
        data = get(info.get('thumburl') or info['url'])
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(data)).convert('RGB')
        if im.width > 800:
            im = im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, b['slug'] + '.jpg'), quality=82, optimize=True, progressive=True)
        credits[b['slug']] = {
            'file': name,
            'page': info.get('descriptionurl', 'https://commons.wikimedia.org/wiki/File:' + name),
            'artist': strip(meta.get('Artist', {}).get('value'))[:120],
            'license': strip(meta.get('LicenseShortName', {}).get('value')),
            'licenseUrl': strip(meta.get('LicenseUrl', {}).get('value')),
        }
        print('ok', b['slug'], credits[b['slug']]['license'])
        time.sleep(1)
    except Exception as e:
        print('hata', b['wiki'], e)

json.dump(credits, open(os.path.join(OUT, 'credits.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('toplam', len(credits))
