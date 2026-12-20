#!/usr/bin/env python3
"""Keep a rolling archive of the last 48 Vosker images and turn them into a ~7 second GIF.

Reads  : current.jpg (just downloaded by garbage.py)
Writes : tl/frames/*.jpg   (the last 48 distinct images, oldest dropped)
         tl/timelapse.gif  (rebuilt whenever a new image arrived)
         tl_changed.flag   (tells the workflow there is something to publish)
"""
import glob, hashlib, os, shutil, subprocess, sys
from datetime import datetime, timezone

SRC = "current.jpg"
TL = "tl"
FRAMES = os.path.join(TL, "frames")
GIF = os.path.join(TL, "timelapse.gif")
KEEP = 48        # number of images in the timelapse
SECONDS = 7      # total length of the timelapse
WIDTH = 640      # GIF width in pixels (keeps the file size reasonable)

os.makedirs(FRAMES, exist_ok=True)
if not os.path.exists(SRC):
    sys.exit("current.jpg not found - nothing to do")


def digest(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()


def list_frames():
    return sorted(glob.glob(os.path.join(FRAMES, "*.jpg")))


frames = list_frames()
changed = False

if not frames or digest(frames[-1]) != digest(SRC):
    name = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ") + ".jpg"
    shutil.copyfile(SRC, os.path.join(FRAMES, name))
    print("New image archived:", name)
    changed = True
else:
    print("Image unchanged since last archived frame")

frames = list_frames()
for old in frames[:-KEEP]:
    os.remove(old)
frames = frames[-KEEP:]
print(f"{len(frames)} frame(s) in archive")

if len(frames) >= 2 and (changed or not os.path.exists(GIF)):
    per_frame = SECONDS / len(frames)
    listfile = os.path.join(TL, "frames.txt")
    with open(listfile, "w") as f:
        for p in frames:
            f.write(f"file '{os.path.abspath(p)}'\nduration {per_frame:.4f}\n")
        f.write(f"file '{os.path.abspath(frames[-1])}'\n")   # concat needs the last file repeated
    vf = (f"scale={WIDTH}:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];"
          "[b][p]paletteuse=dither=bayer:bayer_scale=5")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                    "-i", listfile, "-vf", vf, "-loop", "0", GIF], check=True)
    os.remove(listfile)
    print(f"Built {GIF}: {os.path.getsize(GIF) / 1e6:.1f} MB, about {SECONDS}s")
    changed = True
elif len(frames) < 2:
    print("Need at least 2 images before a timelapse can be built")

if changed:
    open("tl_changed.flag", "w").write("1")
