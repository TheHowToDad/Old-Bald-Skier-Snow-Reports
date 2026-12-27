#!/usr/bin/env python3
"""Keep ONE photo per camera per day, taken at a set time (just before a resort clears its snow board).

Usage: python scripts/daily_photos.py SNAP_DIR DAILY_DIR TIMELAPSE_DIR
  SNAP_DIR      the latest camera snapshots (the cam-snapshots branch / this run's out/ folder)
  DAILY_DIR     where the saved daily photos live (the daily-photos branch); changed in place
  TIMELAPSE_DIR the Vosker image archive (the vosker-timelapse branch), used for the Easter Chair

Each camera in cams-config.js can have:  "daily": {"at": "15:15", "tz": "America/Edmonton", "label": "3:15 pm"}
The first run that happens at or after that local time (within WINDOW_MIN minutes) saves the photo.
Writes DAILY_DIR/index.json and, when something new was saved, the file daily_changed.flag.
"""
import glob, json, os, sys, urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

SNAP, DAILY, TL = (sys.argv[1:4] + ['out', 'daily', 'tl'][len(sys.argv[1:4]):])[:3]
KEEP_DAYS = 14          # photos older than this are deleted
WINDOW_MIN = 15         # how long after the target time a run may still take the photo
SNAP_MAX_AGE_MIN = 40   # a camera snapshot older than this is not used (the stream is probably offline)
FRAME_MAX_AGE_H = 3     # same idea for the Easter Chair archive
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"

now = datetime.fromisoformat(os.environ['DAILY_NOW']) if os.environ.get('DAILY_NOW') else datetime.now(timezone.utc)
text = open('cams-config.js').read()
cfg = json.loads(text[text.index('{'):text.rindex('}') + 1])
os.makedirs(DAILY, exist_ok=True)
index_path = os.path.join(DAILY, 'index.json')
try:
    index = json.load(open(index_path))
except (FileNotFoundError, ValueError):
    index = {}


def looks_like_jpeg(data):
    return data[:3] == b'\xff\xd8\xff' and len(data) > 5000


def iso(dt):
    return dt.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def from_snapshots(cam):
    """The newest YouTube-based snapshot, with the time it was really taken."""
    path = os.path.join(SNAP, cam['id'] + '.jpg')
    status = json.load(open(os.path.join(SNAP, 'status.json')))['cams'][cam['id']]
    taken = datetime.fromisoformat(status['updated'])
    if now - taken > timedelta(minutes=SNAP_MAX_AGE_MIN):
        raise RuntimeError(f"snapshot is {round((now - taken).total_seconds() / 60)} minutes old (stream offline?)")
    return open(path, 'rb').read(), taken


def from_archive():
    """The newest Vosker image the archive has seen (named by the UTC time it appeared)."""
    frames = sorted(glob.glob(os.path.join(TL, 'frames', '*.jpg')))
    if not frames:
        raise RuntimeError('no archived images yet')
    taken = datetime.strptime(os.path.basename(frames[-1])[:-4], '%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc)
    if now - taken > timedelta(hours=FRAME_MAX_AGE_H):
        raise RuntimeError(f"newest image is {round((now - taken).total_seconds() / 3600, 1)} hours old")
    return open(frames[-1], 'rb').read(), taken


def from_web(url):
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=30) as response:
        data = response.read()
        modified = response.headers.get('Last-Modified')
    taken = now
    if modified:
        try:
            taken = parsedate_to_datetime(modified).astimezone(timezone.utc)
        except Exception:
            pass
    return data, taken


def get_photo(cam):
    if 'yt' in cam:
        return from_snapshots(cam)
    if cam['still'].startswith('http'):
        return from_web(cam['still'])
    return from_archive()                # the Easter Chair (current.jpg is fed by the Vosker job)


changed = False
for resort in cfg['resorts'].values():
    for cam in resort['cams']:
        plan = cam.get('daily')
        if not plan:
            continue
        local = now.astimezone(ZoneInfo(plan['tz']))
        hour, minute = map(int, plan['at'].split(':'))
        start = local.replace(hour=hour, minute=minute, second=0, microsecond=0)
        entry = index.setdefault(cam['id'], {'photos': {}})
        entry['label'], entry['tz'] = plan['label'], plan['tz']
        if not (start <= local < start + timedelta(minutes=WINDOW_MIN)):
            continue
        day = local.strftime('%Y-%m-%d')
        if day in entry['photos']:
            continue                      # today's photo is already saved
        try:
            data, taken = get_photo(cam)
            if not looks_like_jpeg(data):
                raise RuntimeError('what came back is not a usable JPEG')
        except Exception as e:
            print(f"{cam['id']}: no photo this time ({e})")
            continue
        os.makedirs(os.path.join(DAILY, cam['id']), exist_ok=True)
        with open(os.path.join(DAILY, cam['id'], day + '.jpg'), 'wb') as f:
            f.write(data)
        entry['photos'][day] = {'taken': iso(taken)}
        changed = True
        print(f"{cam['id']}: saved the {plan['label']} photo for {day} (taken {iso(taken)})")

# forget photos older than KEEP_DAYS
for cam_id, entry in index.items():
    for day in sorted(entry['photos'])[:-KEEP_DAYS]:
        try:
            os.remove(os.path.join(DAILY, cam_id, day + '.jpg'))
        except FileNotFoundError:
            pass
        del entry['photos'][day]
        changed = True

if changed:
    with open(index_path, 'w') as f:
        json.dump(index, f, indent=1, sort_keys=True)
    open('daily_changed.flag', 'w').write('1')
else:
    print('Nothing to save right now')
