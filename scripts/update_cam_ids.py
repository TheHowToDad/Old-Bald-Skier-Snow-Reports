#!/usr/bin/env python3
"""Keep the YouTube video IDs up to date automatically.

The resorts' streams get a NEW YouTube video ID whenever a stream restarts, and each resort then updates its own
camera page. This script reads those pages, works out which ID belongs to which camera, and writes OUT/cam-ids.json.
The website and the snapshot jobs use that file in place of the IDs typed into cams-config.js.

Safe by design: a camera it cannot identify, or a page it cannot reach, simply keeps its previous ID.
Usage: python scripts/update_cam_ids.py OUT_DIR
"""
import html as htmllib, json, os, re, sys, urllib.request
from collections import Counter
from datetime import datetime, timezone

OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
EMBED = r'youtube(?:-nocookie)?\.com/embed/([A-Za-z0-9_-]{11})'

text = open('cams-config.js').read()
cfg = json.loads(text[text.index('{'):text.rindex('}') + 1])
os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, 'cam-ids.json')
try:
    previous = json.load(open(path)).get('ids', {})
except (FileNotFoundError, ValueError):
    previous = {}


def clean(fragment):
    return htmllib.unescape(re.sub(r'<[^>]+>', ' ', fragment))


def norm(label):
    return re.sub(r'[^a-z0-9]', '', clean(label).lower())


def labelled_ids(page):
    """(label, video id) pairs found on a camera page."""
    pairs = []
    # 1. a link straight to the video:  <a href=".../embed/ID">EAGLES EYE</a>
    for m in re.finditer(r'<a\b[^>]*?' + EMBED + r'[^>]*>(.*?)</a>', page, re.I | re.S):
        pairs.append((m.group(2), m.group(1)))
    # 2. a player or any other reference: the heading just before it names the camera
    for m in re.finditer(EMBED, page, re.I):
        headings = re.findall(r'<h[1-6][^>]*>(.*?)</h[1-6]>', page[max(0, m.start() - 1500):m.start()], re.I | re.S)
        if headings:
            pairs.append((headings[-1], m.group(1)))
    return pairs


def fetch(url):
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode('utf-8', 'replace')


ids, notes = dict(previous), []
for key, resort in cfg['resorts'].items():
    url = resort.get('camPage')
    cams = [c for c in resort['cams'] if 'yt' in c]
    if not url or not cams:
        continue
    try:
        pairs = labelled_ids(fetch(url))
    except Exception as e:
        notes.append(f"{key}: could not read {url} ({e}); keeping the previous IDs")
        continue
    if not pairs:
        notes.append(f"{key}: no video links found on {url}; keeping the previous IDs")
        continue
    for cam in cams:
        keywords = [norm(k) for k in cam.get('find', [cam['name']])]
        found = Counter(vid for label, vid in pairs if any(k and k in norm(label) for k in keywords))
        known = ids.get(cam['id'], cam['yt'])
        if not found:
            notes.append(f"{cam['id']} ({cam['name']}): not found on the page; keeping {known}")
            continue
        best = found.most_common(1)[0][0]
        if len(found) > 1:
            notes.append(f"{cam['id']} ({cam['name']}): several IDs matched {dict(found)}; using {best}")
        if best != known:
            print(f"CHANGED {cam['id']} ({cam['name']}): {known} -> {best}")
        ids[cam['id']] = best

for note in notes:
    print('note:', note)
with open(path, 'w') as f:
    json.dump({'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'ids': ids, 'notes': notes},
              f, indent=1, sort_keys=True)
print(f"cam-ids.json written with {len(ids)} cameras")
