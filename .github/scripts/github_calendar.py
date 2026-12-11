"""Read the public levels from the GitHub profile calendar for a given year."""

from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from html.parser import HTMLParser
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen


class CalendarParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.levels = {}

    def handle_starttag(self, tag, attributes):
        if tag != "td":
            return
        cell = dict(attributes)
        if cell.get("role") == "gridcell" and "data-date" in cell and "data-level" in cell:
            self.levels[date.fromisoformat(cell["data-date"])] = int(cell["data-level"])


def public_year(owner, year):
    start, end = date(year, 1, 1), date(year, 12, 31)
    query = urlencode({"from": start.isoformat(), "to": end.isoformat()})
    url = f"https://github.com/users/{quote(owner, safe='')}/contributions?{query}"
    request = Request(url, headers={"User-Agent": "GitHub profile contribution snake"})
    with urlopen(request, timeout=25) as response:
        parser = CalendarParser()
        parser.feed(response.read().decode("utf-8"))
    levels = {day: level for day, level in parser.levels.items() if start <= day <= end}
    last_expected = min(end, date.today() - timedelta(days=1))
    expected = (start + timedelta(days=offset) for offset in range((last_expected - start).days + 1))
    if not all(day in levels for day in expected) or not all(0 <= level <= 4 for level in levels.values()):
        raise ValueError(f"GitHub did not return a complete contribution calendar for {year}")
    return levels


def public_history(owner, first_year, last_year):
    # A leap-year template keeps February 29 available. Match by month and day
    # so a cell can show activity from the same calendar day in multiple years.
    with ThreadPoolExecutor(max_workers=3) as pool:
        years = list(pool.map(lambda year: public_year(owner, year), range(first_year, last_year + 1)))
    activity = {}
    for levels in years:
        for day, level in levels.items():
            normalized = day.replace(year=2020)
            activity.setdefault(normalized, {})
            if level:
                activity[normalized][day] = level
    return activity
