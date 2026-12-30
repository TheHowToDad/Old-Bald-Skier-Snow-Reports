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
          "yt": "RD3_u1nw0Uw",
          "find": [
            "base"
          ]
        },
        {
          "id": "kim-caper",
          "name": "Caper & Vimy Ridge",
          "yt": "Cd_JiApY9y8",
          "find": [
            "caper",
            "vimy"
          ]
        },
        {
          "id": "kim-quad",
          "name": "Quad Top",
          "yt": "RBGs7fi1z6U",
          "find": [
            "quad"
          ]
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
      "tz": "America/Edmonton",
      "camPage": "https://skikimberley.com/conditions/mountain-cam/"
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
          },
          "find": [
            "griz"
          ]
        },
        {
          "id": "fer-cedar",
          "name": "Cedar Bowl",
          "yt": "kqgWOPB3E2k",
          "find": [
            "cedar"
          ]
        },
        {
          "id": "fer-lizard",
          "name": "Lizard Cam",
          "yt": "JFTcqJhhNJM",
          "find": [
            "lizard cam"
          ]
        },
        {
          "id": "fer-white",
          "name": "White Pass Chair",
          "yt": "rz6_8QU5iBA",
          "find": [
            "white pass"
          ]
        },
        {
          "id": "fer-run",
          "name": "Lizard Run",
          "yt": "0ADwbNaaQIA",
          "find": [
            "lizard run"
          ]
        },
        {
          "id": "fer-bears",
          "name": "Bears Den",
          "still": "https://secure.skircr.com/cams/fecam7/image.jpg"
        }
      ],
      "name": "Fernie",
      "tz": "America/Edmonton",
      "camPage": "https://skifernie.com/conditions/mountain-cam/"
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
          "yt": "hCu7tkUG1Mc",
          "find": [
            "eagle"
          ]
        },
        {
          "id": "kh-term",
          "name": "Terminator",
          "yt": "rK3dpzZGCpU",
          "find": [
            "terminator"
          ]
        },
        {
          "id": "kh-stair",
          "name": "Stairway",
          "yt": "7XNHsiqUNr4",
          "find": [
            "stairway"
          ]
        },
        {
          "id": "kh-crystal",
          "name": "Crystal Bowl",
          "yt": "rRZv3VvZDRM",
          "find": [
            "crystal"
          ]
        },
        {
          "id": "kh-plot",
          "name": "Snow Plot",
          "yt": "UtZIsX3eLCo",
          "daily": {
            "at": "14:45",
            "tz": "America/Edmonton",
            "label": "2:45 pm"
          },
          "find": [
            "snow plot"
          ]
        },
        {
          "id": "kh-base",
          "name": "Base Plaza",
          "yt": "YcoNf8ZF9aY",
          "find": [
            "base"
          ]
        },
        {
          "id": "kh-cat",
          "name": "Catamount",
          "yt": "fOENzc3vkfc",
          "find": [
            "catamount"
          ]
        }
      ],
      "name": "Kicking Horse",
      "tz": "America/Edmonton",
      "camPage": "https://kickinghorseresort.com/conditions/mountain-cam/"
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
