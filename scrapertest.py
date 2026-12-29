import json
from bs4 import BeautifulSoup
from selenium import webdriver
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.firefox import GeckoDriverManager
import requests
import re
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

# The resort pages fill in their snow figures a moment AFTER the page loads, so wait for the
# numbers themselves (not just the page) before reading them.
SNOW_IDS = ["snowReportNewSnowFallOvernight", "snowReportNewSnowFall24", "snowReportNewSnowFall48",
            "snowReportNewSnowFall7days", "snowReportNewSnowFallPack", "snowReportNewSnowFallYTD"]


def wait_for_numbers(driver, seconds=45):
    def ready(d):
        for element_id in SNOW_IDS:
            found = d.find_elements(By.ID, element_id)
            if not found or not re.search(r'\d', found[0].get_attribute('textContent') or ''):
                return False
        return True
    WebDriverWait(driver, seconds).until(ready)


def with_retries(fetch, name, attempts=3):
    for attempt in range(1, attempts + 1):
        report = fetch()
        if report:
            return report
        print(f"{name}: attempt {attempt} of {attempts} did not work")
    return None


# Function to get Kimberley snow report
def get_kimberley_snow_report():
    options = Options()
    options.add_argument("--headless")
    service = Service(GeckoDriverManager().install())
    driver = webdriver.Firefox(service=service, options=options)

    try:
        driver.get("https://skikimberley.com/conditions/snow-report/")

        # Wait until the snow figures have actually appeared
        wait_for_numbers(driver)

        # Parse the page source
        soup = BeautifulSoup(driver.page_source, "html.parser")

        # Extract snow report data
        snow_report = {
            "overnight": soup.find("div", {"id": "snowReportNewSnowFallOvernight"}).get_text(strip=True),
            "last_24_hours": soup.find("div", {"id": "snowReportNewSnowFall24"}).get_text(strip=True),
            "last_48_hours": soup.find("div", {"id": "snowReportNewSnowFall48"}).get_text(strip=True),
            "last_7_days": soup.find("div", {"id": "snowReportNewSnowFall7days"}).get_text(strip=True),
            "base": soup.find("div", {"id": "snowReportNewSnowFallPack"}).get_text(strip=True),
            "season_total": soup.find("div", {"id": "snowReportNewSnowFallYTD"}).get_text(strip=True),
        }

        return snow_report

    except Exception as e:
        print(f"Error: {e}")
        return None
    finally:
        driver.quit()

# Function to get Kicking Horse snow report
def get_kicking_horse_snow_report():
    options = Options()
    options.add_argument("--headless")
    service = Service(GeckoDriverManager().install())
    driver = webdriver.Firefox(service=service, options=options)

    try:
        driver.get("https://kickinghorseresort.com/conditions/snow-report/")

        # Wait until the snow figures have actually appeared
        wait_for_numbers(driver)

        soup = BeautifulSoup(driver.page_source, "html.parser")
        snow_report = {
            "overnight": soup.find("div", {"id": "snowReportNewSnowFallOvernight"}).get_text(strip=True),
            "last_24_hours": soup.find("div", {"id": "snowReportNewSnowFall24"}).get_text(strip=True),
            "last_48_hours": soup.find("div", {"id": "snowReportNewSnowFall48"}).get_text(strip=True),
            "last_7_days": soup.find("div", {"id": "snowReportNewSnowFall7days"}).get_text(strip=True),
            "base": soup.find("div", {"id": "snowReportNewSnowFallPack"}).get_text(strip=True),
            "season_total": soup.find("div", {"id": "snowReportNewSnowFallYTD"}).get_text(strip=True),
        }

        return snow_report

    except Exception as e:
        print(f"Error: {e}")
        return None
    finally:
        driver.quit()

# Function to get Fernie snow report
def get_fernie_snow_report():
    options = Options()
    options.add_argument("--headless")
    service = Service(GeckoDriverManager().install())
    driver = webdriver.Firefox(service=service, options=options)

    try:
        driver.get("https://skifernie.com/conditions/snow-report/")

        # Wait until the snow figures have actually appeared
        wait_for_numbers(driver)

        # Parse the page source
        soup = BeautifulSoup(driver.page_source, "html.parser")

        # Extract snow report data
        snow_report = {
            "overnight": soup.find("div", {"id": "snowReportNewSnowFallOvernight"}).get_text(strip=True),
            "last_24_hours": soup.find("div", {"id": "snowReportNewSnowFall24"}).get_text(strip=True),
            "last_48_hours": soup.find("div", {"id": "snowReportNewSnowFall48"}).get_text(strip=True),
            "last_7_days": soup.find("div", {"id": "snowReportNewSnowFall7days"}).get_text(strip=True),
            "base": soup.find("div", {"id": "snowReportNewSnowFallPack"}).get_text(strip=True),
            "season_total": soup.find("div", {"id": "snowReportNewSnowFallYTD"}).get_text(strip=True),
        }

        return snow_report

    except Exception as e:
        print(f"Error: {e}")
        return None
    finally:
        driver.quit()

# Function to get Revelstoke snow report
def get_revelstoke_snow_report():
    URL = "https://www.revelstokemountainresort.com/mountain/conditions/snow-report/"
    response = requests.get(URL)
    if response.status_code != 200:
        print(f"Failed to fetch data from {URL}")
        return None

    soup = BeautifulSoup(response.text, 'html.parser')
    snow_report = {}

    # Extract relevant data
    try:
        snow_report['new_snow'] = soup.find('div', class_='snow-report__new').find('span', class_='value').get_text(strip=True)
        snow_report['last_hour'] = soup.find('div', class_='amount2').find('span', class_='value').get_text(strip=True)
        snow_report['24_hours'] = soup.find_all('div', class_='amount2')[1].find('span', class_='value').get_text(strip=True)
        snow_report['48_hours'] = soup.find('div', class_='amount3').find('span', class_='value').get_text(strip=True)
        snow_report['7_days'] = soup.find('div', class_='amount4').find('span', class_='value').get_text(strip=True)
        snow_report['base_depth'] = soup.find('div', class_='amount5').find('span', class_='value').get_text(strip=True)
        snow_report['season_total'] = soup.find('div', class_='amount6').find('span', class_='value').get_text(strip=True)
    except Exception as e:
        print(f"Error while parsing snow report: {e}")
        return None

    return snow_report

# Function to get Whitewater snow report. Their page is plain HTML, so no browser is needed.
# The numbers come from the Summit weather plot (1950 m), which the resort clears daily at 3:30 pm.
def get_whitewater_snow_report():
    url = "https://whitewatermountainresort.com/conditions/"
    try:
        response = requests.get(url, timeout=30, headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"})
        if response.status_code != 200:
            print(f"Whitewater: HTTP {response.status_code} from {url}")
            return None
        text = re.sub(r'\s+', ' ', BeautifulSoup(response.text, 'html.parser').get_text(' ', strip=True))
        number = r'(\d+(?:\.\d+)?)'

        def grab(pattern):
            found = re.search(pattern, text, re.I)
            return found.group(1) if found else None

        report = {
            "overnight": grab(r'Overnight Snow\s*' + number + r'\s*cm'),
            "last_24_hours": grab(number + r'\s*cm\s*24\s*hr\b'),
            "last_48_hours": grab(number + r'\s*cm\s*48\s*hr\b'),
            "last_7_days": grab(number + r'\s*cm\s*7\s*days?\b'),
            "base": grab(number + r'\s*cm\s*Current Base'),
            "season_total": grab(number + r'\s*cm\s*Total Snowfall'),
        }
        missing = [key for key, value in report.items() if value is None]
        if missing:
            print(f"Whitewater: could not find {', '.join(missing)} on the page")
            return None
        return report
    except Exception as e:
        print(f"Whitewater error: {e}")
        return None

# Load existing data
with open('scraped_data.json', 'r') as json_file:
    data = json.load(json_file)

# Fetch snow reports
kimberley_snow_report = with_retries(get_kimberley_snow_report, 'Kimberley')
kicking_horse_snow_report = with_retries(get_kicking_horse_snow_report, 'Kicking Horse')
fernie_snow_report = with_retries(get_fernie_snow_report, 'Fernie')
revelstoke_snow_report = with_retries(get_revelstoke_snow_report, 'Revelstoke')
whitewater_snow_report = with_retries(get_whitewater_snow_report, 'Whitewater')

# ---------------------------------------------------------------------------
# Season history: remember each day's numbers so the page can draw season charts.
# Written to snow_history.json. A problem here never stops the page being built.
# ---------------------------------------------------------------------------
HISTORY_FILE = 'snow_history.json'
HISTORY_TZ = ZoneInfo('America/Edmonton')   # the same zone the page uses, so each day rolls over at local midnight
RESORT_TZ = {                                # each resort's own clock, so its day rolls over at ITS midnight
    'Kimberley': 'America/Edmonton', 'Fernie': 'America/Edmonton', 'Kicking Horse': 'America/Edmonton',
    'Revelstoke': 'America/Vancouver', 'Whitewater': 'America/Vancouver',
}
FIELD_ALIASES = {                           # each resort words its labels a little differently
    'overnight': ('overnight', 'new_snow'),
    'snow24': ('last_24_hours', '24_hours'),
    'snow48': ('last_48_hours', '48_hours'),
    'snow7': ('last_7_days', '7_days'),
    'base': ('base', 'base_depth'),
    'season': ('season_total',),
}
KEEP_BIGGEST = ('overnight', 'snow24')      # for these the day's biggest reading is kept; the rest keep the latest


def to_number(value):
    match = re.search(r'-?\d+(?:\.\d+)?', str(value).replace(',', ''))
    if not match:
        return None
    number = float(match.group())
    return int(number) if number == int(number) else number


def update_history(reports, now=None):
    try:
        try:
            with open(HISTORY_FILE) as f:
                history = json.load(f)
        except (FileNotFoundError, ValueError):
            history = {}
        resorts = history.setdefault('resorts', {})
        now = now or datetime.now(timezone.utc)
        for name, report in reports.items():
            if not report:
                continue
            readings = {}
            for field, aliases in FIELD_ALIASES.items():
                for alias in aliases:
                    if alias in report:
                        number = to_number(report[alias])
                        if number is not None:
                            readings[field] = number
                        break
            if not readings:
                continue
            today = now.astimezone(ZoneInfo(RESORT_TZ.get(name, 'America/Edmonton'))).strftime('%Y-%m-%d')
            day = resorts.setdefault(name, {}).setdefault(today, {})
            for field, number in readings.items():
                if field in KEEP_BIGGEST and field in day:
                    number = max(day[field], number)
                day[field] = number
        with open(HISTORY_FILE, 'w') as f:
            json.dump(history, f, separators=(',', ':'), sort_keys=True)
    except Exception as e:
        print(f'Warning: could not update {HISTORY_FILE}: {e}')


update_history({
    'Kimberley': kimberley_snow_report,
    'Fernie': fernie_snow_report,
    'Revelstoke': revelstoke_snow_report,
    'Whitewater': whitewater_snow_report,
    'Kicking Horse': kicking_horse_snow_report,
})

# ---------------------------------------------------------------------------
# If a resort's site could not be read, keep showing its last good numbers (clearly labelled)
# instead of dropping its table. Only fresh readings go into the season history above.
# ---------------------------------------------------------------------------
LAST_GOOD_FILE = 'last_good_reports.json'
stale_since = {}


def apply_last_good(reports):
    try:
        try:
            with open(LAST_GOOD_FILE) as f:
                saved = json.load(f)
        except (FileNotFoundError, ValueError):
            saved = {}
        before = json.dumps(saved)
        now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        for name, report in list(reports.items()):
            if report:
                if saved.get(name, {}).get('report') != report:
                    saved[name] = {'report': report, 'time': now}     # time of the last CHANGE in the numbers
                continue
            if name in saved:
                reports[name] = saved[name]['report']
                stale_since[name] = saved[name]['time']
                print(f"{name}: using last known numbers from {saved[name]['time']}")
        if json.dumps(saved) != before:
            with open(LAST_GOOD_FILE, 'w') as f:
                json.dump(saved, f, indent=1)      # keep the column order the page uses
    except Exception as e:
        print(f'Warning: last-known-good handling failed: {e}')
    return reports


def nice_time(iso):
    moment = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(HISTORY_TZ)
    return moment.strftime('%b %-d, %-I:%M %p')


_reports = apply_last_good({
    'Kimberley': kimberley_snow_report,
    'Fernie': fernie_snow_report,
    'Revelstoke': revelstoke_snow_report,
    'Whitewater': whitewater_snow_report,
    'Kicking Horse': kicking_horse_snow_report,
})
kimberley_snow_report = _reports['Kimberley']
fernie_snow_report = _reports['Fernie']
revelstoke_snow_report = _reports['Revelstoke']
whitewater_snow_report = _reports['Whitewater']
kicking_horse_snow_report = _reports['Kicking Horse']

# Generate the HTML file with updated dark mode styles, blue accents, and improved visuals
with open('index.html', 'w') as html_file:
    html_file.write('<!DOCTYPE html>\n<html lang="en"><head>\n')
    html_file.write('<meta charset="utf-8">\n')
    html_file.write('<meta name="viewport" content="width=device-width, initial-scale=1">\n')
    html_file.write('<title>Old Bald Skier Snow Reports</title>\n')
    html_file.write('<link rel="stylesheet" href="cams.css">\n')
    html_file.write('<script src="cams-config.js" defer></script>\n')
    html_file.write('<script src="cams.js" defer></script>\n')
    html_file.write('<script src="extras.js" defer></script>\n')
    html_file.write('<style>\n')

    # Dark mode styles with modern touches
    html_file.write('body { font-family: "Segoe UI", sans-serif; background-color: #121212; color: #E0E0E0; margin: 0; padding: 0; line-height: 1.6; }\n')
    html_file.write('.container { width: 90%; max-width: 1200px; margin: 0 auto; padding: 30px; }\n')

    # Change to grid with 4 columns, centered images
    html_file.write('.row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 40px; justify-items: center; max-width: 100%; margin: 0 auto; }\n')

    # Image container with flex centering
    html_file.write('.image-container { display: flex; justify-content: center; align-items: center; width: 100%; max-width: 315px; height: auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); }\n')

    # Image styles to ensure it is centered inside the container
    html_file.write('img { width: 100%; height: auto; transition: transform 0.3s ease-in-out; border-radius: 8px; }\n')
    html_file.write('img:hover { transform: scale(1.05); }\n')

    html_file.write('a { color: #1E90FF; text-decoration: none; font-weight: bold; transition: color 0.3s ease; }\n')
    html_file.write('a:hover { color: #4682B4; }\n')

    # Updated table styles to remove grey lines on the sides
    html_file.write('.snow-report-table { width: 100%; border: none; border-radius: 10px; margin: 30px 0; padding: 20px; background-color: #2C2C2C; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3); }\n')
    html_file.write('.snow-report-table td, .snow-report-table th { padding: 15px 20px; text-align: center; color: #E0E0E0; }\n')
    html_file.write('.snow-report-table th { background-color: #222; font-weight: bold; border-top-left-radius: 10px; border-top-right-radius: 10px; }\n')
    html_file.write('.snow-report-table tr:nth-child(even) { background-color: #444; }\n')

    # Added bottom corners rounded as well
    html_file.write('.snow-report-table tr:last-child td:first-child { border-bottom-left-radius: 11px; }\n')
    html_file.write('.snow-report-table tr:last-child td:last-child { border-bottom-right-radius: 11px; }\n')

    # Resort header (h2) stylization
    html_file.write('h2 { text-align: center; font-size: 3em; margin: 20px 0; font-weight: bold; color: #1E90FF; text-transform: uppercase; letter-spacing: 2px; padding-bottom: 10px; }\n')

    # Snow forecast link styles
    html_file.write('.snow-forecast-link { background-color: #1E90FF; color: white; padding: 12px 25px; border-radius: 8px; display: inline-block; margin-top: 20px; text-align: center; font-weight: bold; transition: background-color 0.3s ease; }\n')
    html_file.write('.snow-forecast-link:hover { background-color: #4682B4; }\n')

    # Added padding to each resort section with a slightly lighter background color
    html_file.write('.section { padding: 20px; background-color: #333; margin-bottom: 20px; border-radius: 10px; }\n')

    html_file.write('</style>\n<link rel="stylesheet" href="extras.css">\n</head><body>\n')

    html_file.write('<div class="container">\n')

    resorts_order = ['Kimberley', 'Fernie', 'Revelstoke', 'Kicking Horse', 'Whitewater']

    for resort_name in resorts_order:
        html_file.write('<div class="section">\n')

        for item in data:
            if item['resort_name'] == resort_name:
                # Resort Header with hyperlink
                resort_url = ""
                if resort_name == 'Kimberley':
                    resort_url = "https://skikimberley.com/conditions/snow-report/"
                elif resort_name == 'Kicking Horse':
                    resort_url = "https://kickinghorseresort.com/conditions/snow-report/"
                elif resort_name == 'Fernie':
                    resort_url = "https://skifernie.com/conditions/snow-report/"
                elif resort_name == 'Revelstoke':
                    resort_url = "https://www.revelstokemountainresort.com/mountain/conditions/snow-report/"
                elif resort_name == 'Whitewater':
                    resort_url = "https://skiwhitewater.com/conditions/"

                html_file.write(f'<h2><a href="{resort_url}" target="_blank">{resort_name}</a></h2>\n')

                # Snow report table
                snow_report = None
                if resort_name == 'Kimberley' and kimberley_snow_report:
                    snow_report = kimberley_snow_report
                elif resort_name == 'Kicking Horse' and kicking_horse_snow_report:
                    snow_report = kicking_horse_snow_report
                elif resort_name == 'Fernie' and fernie_snow_report:
                    snow_report = fernie_snow_report
                elif resort_name == 'Revelstoke' and revelstoke_snow_report:
                    snow_report = revelstoke_snow_report
                elif resort_name == 'Whitewater' and whitewater_snow_report:
                    snow_report = whitewater_snow_report

                if snow_report is None:
                    print(f"Warning: No snow report found for {resort_name}")
                else:
                    html_file.write('<table class="snow-report-table">\n')
                    html_file.write('<tr>\n')
                    for key, value in snow_report.items():
                        value_with_cm = f'{value} <sup style="font-size: 35%;">cm</sup>'
                        html_file.write(f'<td style="font-size: 200%">{value_with_cm}</td>\n')
                    html_file.write('</tr>\n')
                    html_file.write('<tr>\n')
                    for key, value in snow_report.items():
                        label = key.replace("_", " ").title()
                        html_file.write(f'<td>{label}</td>\n')
                    html_file.write('</tr>\n')
                    html_file.write('</table>\n')
                    if resort_name in stale_since:
                        html_file.write(f'<p style="text-align:center;color:#ffb400;font-size:.9em;margin:0">Could not reach {resort_name}&rsquo;s site on the latest check. These are the last numbers received ({nice_time(stale_since[resort_name])}).</p>\n')

                # Snow forecast link and Weather link for Kimberley
                resort_name_hyphenated = resort_name.replace(" ", "-")
                snow_forecast_url = f'https://www.snow-forecast.com/resorts/{resort_name_hyphenated}/6day/mid'
                html_file.write(f'<p><span style="display: flex; justify-content: space-between; align-items: center; width: 100%;">')
                html_file.write(f'<a class="snow-forecast-link" href="{snow_forecast_url}" target="_blank">Snow forecast for {resort_name}</a>\n')

                if resort_name == "Kimberley":
                    html_file.write(f'<a class="snow-forecast-link" href="https://weather.gc.ca/?layers=,radar&center=49.44729681,-115.70753362&zoom=-1" target="_blank">Weather Radar</a>\n')

                if resort_name == "Fernie":
                    html_file.write(f'<a class="snow-forecast-link" href="https://skifernie.com/conditions/alpine-weather/" target="_blank">Mountain Weather</a>\n')


                html_file.write(f'</span></p>\n')

                # Add images
                html_file.write('<div class="row">\n')
                image_count = 0
                for img in item['images']:
                    if resort_name == 'Kimberley' and image_count < 2:
                        image_count += 1
                        continue
                    if resort_name == 'Kicking Horse' and image_count == 0:
                        image_count += 1
                        continue
                    if resort_name == 'Fernie' and image_count == 0:
                        image_count += 1
                        continue
                    if resort_name == 'Revelstoke' and image_count == len(item['images']) - 1:
                        continue
                    html_file.write(f'<div class="image-container">{img}</div>\n')
                    image_count += 1
                html_file.write('</div>\n')

                if resort_name == 'Kimberley':
                    html_file.write('''
        <div style="text-align: center;">
            <a href="current.jpg" target="_blank">
                <img src="current.jpg" alt="Kimberley Current Image" 
                     style="width: 85%; max-width: 315px; height: auto; 
                            border-radius: 8px; display: block; margin: 15px auto 0;">
            </a>
        </div>
    ''')

        html_file.write('</div>\n')  # Close section div

print("done")


print("done")





