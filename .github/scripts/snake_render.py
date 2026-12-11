"""Render the generated contribution grid with a growing, noncrossing snake."""

from random import Random
import re
from xml.etree import ElementTree as ET

from snake_route import scatter_bonus_cells, winding_cycle

SVG = "http://www.w3.org/2000/svg"
BONUS_LIMIT = 36
STEP_MS = 65
CELL_SIZE = 16


def add_element(parent, tag, **attributes):
    return ET.SubElement(parent, f"{{{SVG}}}{tag}", attributes)


def render_snake(root, cells, rows, bonus_color):
    # Keep the generator's real contribution colors and replace its animation.
    original_styles = root.find(f"{{{SVG}}}style")
    palette = re.search(r":root\{[^}]+\}", original_styles.text)[0]
    activity_colors = dict(re.findall(
        r"\.c\.(c\d+)\{fill:(var\(--c[0-4]\))", original_styles.text
    ))
    original_styles.text = palette
    for rect in root.findall(f"{{{SVG}}}rect"):
        if rect not in cells:
            root.remove(rect)

    origin_x = min(int(cell.attrib["x"]) for cell in cells)
    origin_y = rows[0]
    cell_at = {
        ((int(cell.attrib["x"]) - origin_x) // CELL_SIZE,
         (int(cell.attrib["y"]) - origin_y) // CELL_SIZE): cell
        for cell in cells
    }
    width = max(x for x, _ in cell_at) + 1
    route = winding_cycle(width, len(rows), seed=2020)
    start = route.index((0, len(rows)))
    # Lead in below the grid so the starting body is visible before any food.
    route = [(-3, len(rows)), (-2, len(rows)), (-1, len(rows))] + route[start:] + route[:start]
    empty = {point for point, cell in cell_at.items() if cell.get("class") == "c"}
    bonuses = scatter_bonus_cells(empty, width, BONUS_LIMIT, Random(3917))
    food = (cell_at.keys() - empty) | bonuses
    last_food = max((index for index, point in enumerate(route) if point in food), default=0)
    route = route[:last_food + 9]
    food_steps = [step for step, point in enumerate(route) if point in food]
    cycle_ms = (len(route) - 1) * STEP_MS + 700

    def percent(step):
        return step * STEP_MS / cycle_ms * 100

    rules = [
        f":root {{ --bonus: {bonus_color}; --loop: {cycle_ms}ms; }}",
        ".c { width: 12px; height: 12px; fill: var(--food, var(--ce)); stroke: var(--cb); stroke-width: 1px; }",
        ".s { fill: var(--cs); opacity: 0; }",
        ".progress { fill: var(--c3); transform-origin: 0 0; }",
    ]
    travel = []
    for step, (x, y) in enumerate(route):
        travel.append(f"{percent(step):.5f}% {{ transform: translate({x * CELL_SIZE}px,{y * CELL_SIZE}px); }}")
        if (x, y) not in food:
            continue
        cell = cell_at[x, y]
        name = f"eat{step}"
        if (x, y) in bonuses:
            color = "var(--bonus)"
            cell.set("class", "c bonus")
        else:
            color = activity_colors[cell.attrib["class"].split()[1]]
            cell.set("class", "c")
        cell.set("style", f"--food: {color}; animation: {name} var(--loop) step-end infinite")
        rules.append(
            f"@keyframes {name} {{ 0% {{ fill: var(--food); }} "
            f"{percent(step):.5f}%, 100% {{ fill: var(--ce); }} }}"
        )

    last_position = travel[-1].split(" ", 1)[1]
    rules.append("@keyframes travel {" + " ".join(travel) + " 100% " + last_position + "}")
    for index, born in enumerate([0, 1, 2, 3, *food_steps]):
        start = percent(born)
        visibility = f"appear{index}"
        frames = f"0% {{ opacity: 0; }} {start:.5f}% {{ opacity: 1; }}"
        if not start:
            frames = "0% { opacity: 1; }"
        rules.append(f"@keyframes {visibility} {{ {frames} 99%, 100% {{ opacity: 0; }} }}")
        size = 15 if index == 0 else 14
        inset = (CELL_SIZE - size) / 2
        add_element(root, "rect", **{
            "class": "s", "x": str(origin_x - 2 + inset), "y": str(origin_y - 2 + inset),
            "width": str(size), "height": str(size), "rx": "4",
            "style": (f"animation: travel var(--loop) linear {index * STEP_MS}ms infinite, "
                      f"{visibility} var(--loop) step-end infinite"),
        })

    if food_steps:
        progress = ["0% { transform: scaleX(0); }"]
        for index, step in enumerate(food_steps, start=1):
            progress.append(f"{percent(step):.5f}% {{ transform: scaleX({index / len(food_steps):.5f}); }}")
        rules.append("@keyframes progress {" + " ".join(progress) + " 100% { transform: scaleX(1); }}")
        add_element(root, "rect", **{
            "class": "progress", "x": str(origin_x - 2), "y": str(rows[-1] + 34),
            "width": str(width * CELL_SIZE), "height": "6", "rx": "2",
            "style": "animation: progress var(--loop) step-end infinite",
        })
    return "\n".join(rules), len(bonuses)
