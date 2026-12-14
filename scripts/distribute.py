"""Validate a built page. Add --release to assemble offline downloads."""
from base64 import b64decode
from hashlib import sha256
from pathlib import Path
import gzip
import json
import re
import shutil
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
site = dist / 'site'
release = dist / 'release'
html = root / 'Chicago.html'
credit = 'Created by GPT-6.3 Astra'
han = re.compile(r'[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U000323af]')
published = ['README.md', 'LICENSE.md', 'CREDITS.md', 'CHANGELOG.md',
             'THIRD_PARTY_NOTICES.md', 'package.json', 'package-lock.json',
             '.gitignore', '.gitattributes']
files = [root / name for name in published]
for folder, formats in [('src', ('.js', '.glsl', '.css', '.html')),
                        ('scripts', ('.py', '.mjs')),
                        ('assets', ('.jpg',)), ('docs/images', ('.jpg',)),
                        ('.github/workflows', ('.yml',))]:
    files.extend(sorted(f for f in (root / folder).iterdir() if f.suffix in formats))
datasets = ['buildings', 'outer', 'trees', 'geo']
files.extend(root / 'data' / (key + '.json') for key in datasets)


def validate(f):
    name = f.relative_to(root).as_posix()
    if not name.isascii():
        raise ValueError(f'Unexpected filename in distribution: {name!a}')
    if f.suffix == '.jpg':
        if not f.read_bytes().startswith(b'\xff\xd8'):
            raise ValueError(f'Invalid image: {name}')
        return
    s = f.read_text(encoding='utf-8')
    if han.search(s) or (f.suffix == '.json' and han.search(json.dumps(json.loads(s), ensure_ascii=False))):
        raise ValueError(f'Unexpected non-English content in {name}')


for f in [*files, html]:
    validate(f)
page = html.read_text(encoding='utf-8')
if page.count(credit) < 3 or '<html lang="en">' not in page or '/*fonts*/' in page:
    raise ValueError('Missing project credit, language or embedded fonts')
db = json.loads(gzip.decompress(b64decode(re.search(r'window.payload="([^"]+)"', page)[1])))
for key in datasets:
    if db[key] != json.loads((root / 'data' / (key + '.json')).read_bytes()):
        raise ValueError(f'Map snapshot mismatch in {key}')
site.mkdir(exist_ok=True, parents=True)
shutil.copyfile(html, site / 'index.html')
shutil.copyfile(root / 'docs/images/Chicago-Preview.jpg', site / 'preview.jpg')
print(f'Validated {len(files)} source files and four embedded datasets.')
if '--release' not in sys.argv:
    sys.exit(0)

photos = sorted((root / 'Postcards').glob('*.jpg'))
if len(photos) != 6:
    raise ValueError('Provide the six 4K photographs in Postcards/ before packaging.')
for photo in photos:
    validate(photo)
release.mkdir(exist_ok=True, parents=True)
shutil.copyfile(html, release / html.name)
all_zip = release / 'Chicago-Complete.zip'
art_zip = release / 'Chicago-4K-Wallpapers.zip'
with zipfile.ZipFile(all_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
    for f in [html, *files, *photos]:
        archive.write(f, 'Chicago/' + f.relative_to(root).as_posix(),
                      compress_type=zipfile.ZIP_STORED if f.suffix == '.jpg' else zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(art_zip, 'w', zipfile.ZIP_STORED) as archive:
    for photo in photos:
        archive.write(photo, 'Postcards/' + photo.name)
    archive.write(root / 'CREDITS.md', 'Postcards/CREDITS.md')
for path in [art_zip, all_zip]:
    with zipfile.ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise ValueError('Archive verification failed')
        print(path.name, len(archive.namelist()), 'entries')
sums = ''.join(sha256(f.read_bytes()).hexdigest() + '  ' + f.name + '\n'
               for f in [release / html.name, all_zip, art_zip])
(release / 'SHA256SUMS.txt').write_bytes(sums.encode('ascii'))
print(sums)
