"""Render the public contribution history and game in both profile themes."""

from calendar import month_abbr
from datetime import date
from pathlib import Path
import os
from xml.etree import ElementTree as ET

from github_calendar import public_history
from snake_render import CELL_SIZE, POWER_COLORS, SVG, add_element, render_snake

ET.register_namespace("", SVG)

THEMES = (
    ("github-snake.svg", "#57606a", "#7c4bd3", "#c2410c", "#1b1f230a",
     ("#ebedf0", "#c6e48b", "#7bc96f", "#239a3b", "#196127")),
    ("github-snake-dark.svg", "#aab6c1", "#bd9aff", "#ffad66", "#1b1f230a",
     ("#21272d", "#26422d", "#3c703d", "#519e51", "#93cf67")),
)


def style_calendar(path, activity, text_color, bonus_color, snake_color, border_color, palette):
    year_start = min(activity)
    origin = year_start.toordinal() - (year_start.weekday() + 1) % 7
    week_count = (max(activity).toordinal() - origin) // 7 + 1
    width, height = week_count * CELL_SIZE + 70, 216
    root = ET.Element(f"{{{SVG}}}svg", {
        "viewBox": f"-54 -32 {width} {height}", "width": str(width), "height": str(height),
    })
    add_element(root, "desc").text = (
        "Public GitHub contribution levels by month and day across years, with demo food and arcade power-ups."
    )
    colors = [f"--c{level}:{color}" for level, color in enumerate(palette)]
    colors.extend((f"--ce:{palette[0]}", f"--cb:{border_color}", f"--cs:{snake_color}"))
    add_element(root, "style").text = ":root{" + ";".join(colors) + "}"

    cells = []
    for day, active_dates in sorted(activity.items()):
        week, weekday = divmod(day.toordinal() - origin, 7)
        cell = add_element(root, "rect", **{
            "class": "c", "data-level": str(max(active_dates.values(), default=0)),
            "x": str(2 + week * CELL_SIZE), "y": str(2 + weekday * CELL_SIZE), "rx": "2", "ry": "2",
        })
        if active_dates:
            add_element(cell, "title").text = "Public activity: " + ", ".join(
                real_day.isoformat() for real_day in sorted(active_dates)
            )
        cells.append(cell)

    rows = sorted({int(cell.attrib["y"]) for cell in cells})
    snake_styles, bonus_count = render_snake(root, cells, rows, bonus_color)
    add_element(root, "style").text = snake_styles + """
      @media (prefers-reduced-motion: reduce) {
        .c, .power-symbol { animation: none !important; }
        .s, .progress, .pull, .power-pulse { display: none; }
      }
    """

    labels = add_element(root, "g", fill=text_color, **{
        "font-family": "system-ui, sans-serif", "font-size": "12",
    })
    for month in range(1, 13):
        month_start = date(year_start.year, month, 1).toordinal()
        week = (month_start - origin) // 7
        add_element(labels, "text", x=str(2 + week * CELL_SIZE), y="-10").text = month_abbr[month]
    for row, label in ((1, "Mon"), (3, "Wed"), (5, "Fri")):
        add_element(labels, "text", x="-8", y=str(rows[row] + 6),
                    **{"text-anchor": "end", "dominant-baseline": "central"}).text = label
    legend_x, legend_y = width - 196, 172
    add_element(labels, "text", x=str(legend_x), y=str(legend_y)).text = "Less"
    for level in range(5):
        add_element(labels, "rect", x=str(legend_x + 32 + 15 * level), y=str(legend_y - 10),
                    width="12", height="12", rx="2", fill=f"var(--c{level})")
    add_element(labels, "text", x=str(legend_x + 110), y=str(legend_y)).text = "More"
    if bonus_count:
        add_element(labels, "rect", x="2", y=str(legend_y - 10), width="12", height="12", rx="2", fill=bonus_color)
        add_element(labels, "text", x="22", y=str(legend_y)).text = "Demo bonus squares"
        for x, power, label in ((156, "magnet", "Magnet"), (235, "growth", "Double growth")):
            add_element(labels, "rect", x=str(x), y=str(legend_y - 10), width="12", height="12",
                        rx="2", fill=POWER_COLORS[power])
            add_element(labels, "text", x=str(x + 18), y=str(legend_y)).text = label
    ET.ElementTree(root).write(path, encoding="utf-8")


if __name__ == "__main__":
    owner = os.environ["GITHUB_REPOSITORY_OWNER"]
    activity = public_history(owner, first_year=2018, last_year=date.today().year)
    destination = Path("dist")
    destination.mkdir(exist_ok=True)
    for name, *theme in THEMES:
        style_calendar(destination / name, activity, *theme)
