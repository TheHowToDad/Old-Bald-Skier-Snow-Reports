#!/usr/bin/env python3
"""Grab one frame from each YouTube live stream listed in cams.json.

Order of attempts per camera:
  1. yt-dlp finds the live HLS URL, ffmpeg saves one real frame   (source: "frame")
  2. YouTube's own live thumbnail as a fallback                    (source: "thumb")
If both fail, the previous image is kept and its timestamp is left alone,
so the website can show "last seen ..." / "Offline".
"""
import json, os, subprocess, sys, urllib.request
from datetime import datetime, timezone

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
COOKIES = os.environ.get("YT_COOKIES_FILE")
os.makedirs(OUT, exist_ok=True)
_txt = open("cams-config.js").read()
cfg = json.loads(_txt[_txt.index("{"):_txt.rindex("}") + 1])

# use the video IDs found by scripts/update_cam_ids.py (falls back to the ones in cams-config.js)
try:
    _ids = json.load(open(os.path.join(OUT, "cam-ids.json"))).get("ids", {})
except Exception:
    _ids = {}
for _resort in cfg["resorts"].values():
    for _cam in _resort["cams"]:
        if "yt" in _cam and _cam["id"] in _ids:
            _cam["yt"] = _ids[_cam["id"]]

status_path = os.path.join(OUT, "status.json")
try:
    status = json.load(open(status_path))
except Exception:
    status = {"cams": {}}

def grab_frame(vid, dest):
    cmd = ["yt-dlp", "-g", "-f", "best[height<=720]/best", "--no-warnings", "--no-playlist"]
    if COOKIES:
        cmd += ["--cookies", COOKIES]
    url = subprocess.run(cmd + [f"https://www.youtube.com/watch?v={vid}"],
                         capture_output=True, text=True, timeout=60).stdout.strip().splitlines()
    if not url:
        return False
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", url[0], "-frames:v", "1",
                    "-vf", "scale=960:-2", "-q:v", "4", dest], timeout=60, check=True)
    return os.path.getsize(dest) > 5000

def grab_thumb(vid, dest):
    for name in ("maxresdefault_live", "hqdefault_live"):
        try:
            data = urllib.request.urlopen(f"https://i.ytimg.com/vi/{vid}/{name}.jpg", timeout=20).read()
            if len(data) > 5000:
                open(dest, "wb").write(data)
                return True
        except Exception:
            pass
    return False

for resort in cfg["resorts"].values():
    for cam in resort["cams"]:
        if "yt" not in cam:
            continue
        dest, tmp = os.path.join(OUT, cam["id"] + ".jpg"), os.path.join(OUT, cam["id"] + ".tmp.jpg")
        source = None
        try:
            if grab_frame(cam["yt"], tmp):
                source = "frame"
        except Exception as e:
            print(f"{cam['id']}: frame failed ({e})")
        if not source and grab_thumb(cam["yt"], tmp):
            source = "thumb"
        if source:
            os.replace(tmp, dest)
            status["cams"][cam["id"]] = {"updated": datetime.now(timezone.utc).isoformat(), "source": source}
        elif os.path.exists(tmp):
            os.remove(tmp)
        print(f"{cam['id']}: {source or 'no update'}")

status["generated"] = datetime.now(timezone.utc).isoformat()
json.dump(status, open(status_path, "w"), indent=1)

