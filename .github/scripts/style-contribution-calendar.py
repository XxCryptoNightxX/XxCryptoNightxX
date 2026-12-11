"""Style the generated SVGs and add bonus cells along the snake's route."""

from pathlib import Path
import re
from xml.etree import ElementTree as ET

SVG = "http://www.w3.org/2000/svg"
BONUS_LIMIT = 36
HEAD_FRAME = re.compile(
    r"([\d.,%\s]+)\{transform:translate\((-?\d+)px,(-?\d+)px\)\}"
)
ET.register_namespace("", SVG)


def add_element(parent, tag, **attributes):
    return ET.SubElement(parent, f"{{{SVG}}}{tag}", attributes)


def add_bonus_cells(cells, stylesheet, bonus_color):
    """Pick empty cells the head crosses, then fade each at its first visit."""
    head = re.search(r"@keyframes s0\{((?:[^{}]*\{[^{}]*\})+)\}", stylesheet)
    duration = re.search(r"\.s\{[^}]*?\b(\d+(?:\.\d+)?ms)\b", stylesheet)
    if not head or not duration:
        raise ValueError("The generated SVG is missing the snake head's route or timing")

    frames = sorted(
        (float(percent.strip().removesuffix("%")), int(x), int(y))
        for offsets, x, y in HEAD_FRAME.findall(head[1])
        for percent in offsets.split(",")
    )
    # The generator draws cells two pixels in from each position on the route.
    empty = {
        (int(cell.attrib["x"]) - 2, int(cell.attrib["y"]) - 2): cell
        for cell in cells if cell.get("class") == "c"
    }
    visits = {}
    for (start_t, start_x, start_y), (end_t, end_x, end_y) in zip(frames, frames[1:]):
        for (x, y), cell in empty.items():
            if start_y == end_y == y and min(start_x, end_x) <= x <= max(start_x, end_x):
                fraction = (x - start_x) / (end_x - start_x) if end_x != start_x else 0
            elif start_x == end_x == x and min(start_y, end_y) <= y <= max(start_y, end_y):
                fraction = (y - start_y) / (end_y - start_y) if end_y != start_y else 0
            else:
                continue
            visits.setdefault(cell, start_t + (end_t - start_t) * fraction)

    ordered = sorted(visits, key=visits.get)
    count = min(BONUS_LIMIT, len(ordered))
    rules = [f".c.bonus {{ fill: {bonus_color}; animation-timing-function: step-end; }}"]
    for index in range(count):
        cell = ordered[index * len(ordered) // count]
        name = f"bonus{index}"
        end = min(99.99, max(0.01, visits[cell]))
        cell.set("class", f"c bonus {name}")
        rules.append(f".c.{name} {{ animation-name: {name}; animation-duration: {duration[1]}; }}")
        rules.append(f"@keyframes {name} {{ 0% {{ fill: {bonus_color}; }} {end:.3f}%, 100% {{ fill: var(--ce); }} }}")
    return "\n".join(rules), count


def style_calendar(path, text_color, bonus_color):
    document = ET.parse(path)
    root = document.getroot()
    x, y, width, height = map(int, root.attrib["viewBox"].split())
    cells = [
        cell for cell in root.iter(f"{{{SVG}}}rect")
        if cell.get("class", "").split()[:1] == ["c"]
    ]
    rows = sorted({int(cell.attrib["y"]) for cell in cells})
    if len(rows) != 7:
        raise ValueError(f"Expected seven contribution-calendar rows in {path}")

    left_padding, bottom_padding = 38, 24
    root.set("viewBox", f"{x - left_padding} {y} {width + left_padding} {height + bottom_padding}")
    root.set("width", str(width + left_padding))
    root.set("height", str(height + bottom_padding))

    # Leave the activity colors visible when motion is disabled.
    bonus_styles, bonus_count = add_bonus_cells(cells, root.find(f"{{{SVG}}}style").text, bonus_color)
    add_element(root, "style").text = bonus_styles + """
      @media (prefers-reduced-motion: reduce) {
        .c { animation: none !important; }
        .s, .u { display: none; }
      }
    """

    labels = add_element(root, "g", fill=text_color, **{
        "font-family": "system-ui, sans-serif",
        "font-size": "12",
    })
    for row, label in ((1, "Mon"), (3, "Wed"), (5, "Fri")):
        add_element(labels, "text", x=str(x - 5), y=str(rows[row] + 6),
                    **{"text-anchor": "end", "dominant-baseline": "central"}).text = label

    legend_x, legend_y = x + width - 142, y + height + 12
    add_element(labels, "text", x=str(legend_x), y=str(legend_y)).text = "Less"
    for level in range(5):
        add_element(labels, "rect", x=str(legend_x + 32 + 15 * level), y=str(legend_y - 10),
                    width="12", height="12", rx="2", fill=f"var(--c{level})")
    add_element(labels, "text", x=str(legend_x + 110), y=str(legend_y)).text = "More"
    if bonus_count:
        add_element(labels, "rect", x="2", y=str(legend_y - 10), width="12", height="12", rx="2", fill=bonus_color)
        add_element(labels, "text", x="22", y=str(legend_y)).text = "Demo bonus squares"
    document.write(path, encoding="utf-8")


if __name__ == "__main__":
    style_calendar(Path("dist/github-snake.svg"), "#57606a", "#7c4bd3")
    style_calendar(Path("dist/github-snake-dark.svg"), "#aab6c1", "#bd9aff")
