// Single source of truth: used by the page (cams.js, extras.js) and the snapshot job (scripts/capture.py, scripts/daily_photos.py)
window.CAMS_CONFIG = {
  "site": {
    "title": "Old Bald Skier Snow Reports",
    "tagline": "Snow reports and live cams for the Kootenays",
    "timeZone": "America/Edmonton",
    "historyUrl": "snow_history.json",
    "statusUrl": "https://raw.githubusercontent.com/thehowtodad/Old-Bald-Skier-Snow-Reports/site-status/status.json",
    "staleMinutes": 120,
    "backfillUrl": "snow_history_backfill.json"
  },
  "snapshotBase": "https://raw.githubusercontent.com/thehowtodad/Old-Bald-Skier-Snow-Reports/cam-snapshots/",
  "staleAfterMinutes": 180,
  "resorts": {
    "kimberley": {
      "match": "kimberley",
      "cams": [
        {
          "id": "kim-base",
          "name": "Base Area",
          "yt": "RD3_u1nw0Uw"
        },
        {
          "id": "kim-caper",
          "name": "Caper & Vimy Ridge",
          "yt": "Cd_JiApY9y8"
        },
        {
          "id": "kim-quad",
          "name": "Quad Top",
          "yt": "RBGs7fi1z6U"
        },
        {
          "id": "kim-easter",
          "name": "Easter Chair",
          "still": "current.jpg",
          "hideOriginal": true,
          "timelapse": "https://raw.githubusercontent.com/thehowtodad/Old-Bald-Skier-Snow-Reports/vosker-timelapse/timelapse.gif",
          "timelapseText": "Watch timelapse (last 48 images)",
          "daily": {
            "at": "05:30",
            "tz": "America/Edmonton",
            "label": "5:30 am"
          }
        }
      ],
      "name": "Kimberley",
      "tz": "America/Edmonton"
    },
    "fernie": {
      "match": "fernie",
      "cams": [
        {
          "id": "fer-griz",
          "name": "Griz Fresh Snow Cam",
          "yt": "MGKJlITiEZA",
          "daily": {
            "at": "15:15",
            "tz": "America/Edmonton",
            "label": "3:15 pm"
          }
        },
        {
          "id": "fer-cedar",
          "name": "Cedar Bowl",
          "yt": "kqgWOPB3E2k"
        },
        {
          "id": "fer-lizard",
          "name": "Lizard Cam",
          "yt": "JFTcqJhhNJM"
        },
        {
          "id": "fer-white",
          "name": "White Pass Chair",
          "yt": "rz6_8QU5iBA"
        },
        {
          "id": "fer-run",
          "name": "Lizard Run",
          "yt": "0ADwbNaaQIA"
        },
        {
          "id": "fer-bears",
          "name": "Bears Den",
          "still": "https://secure.skircr.com/cams/fecam7/image.jpg"
        }
      ],
      "name": "Fernie",
      "tz": "America/Edmonton"
    },
    "revelstoke": {
      "match": "revelstoke",
      "cams": [
        {
          "id": "rev-gnorm",
          "name": "Gnorm Snow Cam",
          "still": "https://www.revelstokemountainresort.com/uploads/gnorm/gnorm-small.jpg",
          "daily": {
            "at": "15:15",
            "tz": "America/Vancouver",
            "label": "3:15 pm"
          }
        }
      ],
      "name": "Revelstoke",
      "tz": "America/Vancouver"
    },
    "kickinghorse": {
      "match": "kicking\\s*horse",
      "cams": [
        {
          "id": "kh-eagle",
          "name": "Eagle's Eye",
          "yt": "C7Bm_epjjt4"
        },
        {
          "id": "kh-term",
          "name": "Terminator",
          "yt": "2ZWI1DWqEX0"
        },
        {
          "id": "kh-stair",
          "name": "Stairway",
          "yt": "A9UetwV_dRA"
        },
        {
          "id": "kh-crystal",
          "name": "Crystal Bowl",
          "yt": "rRZv3VvZDRM"
        },
        {
          "id": "kh-plot",
          "name": "Snow Plot",
          "yt": "ZNJwFLax4A4",
          "daily": {
            "at": "15:15",
            "tz": "America/Edmonton",
            "label": "3:15 pm"
          }
        },
        {
          "id": "kh-base",
          "name": "Base Plaza",
          "yt": "YcoNf8ZF9aY"
        },
        {
          "id": "kh-cat",
          "name": "Catamount",
          "yt": "fOENzc3vkfc"
        }
      ],
      "name": "Kicking Horse",
      "tz": "America/Edmonton"
    },
    "whitewater": {
      "match": "whitewater",
      "cams": [
        {
          "id": "ww-lodge",
          "name": "Lodge",
          "still": "https://webcams.skiwhitewater.com/webcams/lodge/current.jpg"
        },
        {
          "id": "ww-summit",
          "name": "Summit",
          "still": "https://webcams.skiwhitewater.com/webcams/summit/current.jpg"
        },
        {
          "id": "ww-glory",
          "name": "Glory Ridge",
          "still": "https://webcams.skiwhitewater.com/webcams/glory/current.jpg"
        },
        {
          "id": "ww-weatherstick",
          "name": "Summit Weather Station",
          "still": "https://webcams.skiwhitewater.com/webcams/weatherstick/current.jpg",
          "daily": {
            "at": "15:15",
            "tz": "America/Vancouver",
            "label": "3:15 pm"
          }
        },
        {
          "id": "ww-raven",
          "name": "Raven",
          "still": "https://webcams.skiwhitewater.com/webcams/raven/current.jpg"
        }
      ],
      "name": "Whitewater",
      "tz": "America/Vancouver"
    }
  },
  "dailyBase": "https://raw.githubusercontent.com/thehowtodad/Old-Bald-Skier-Snow-Reports/daily-photos/"
};
