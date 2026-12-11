"""Render the generated contribution grid with a growing, noncrossing snake."""

from collections import Counter
from random import Random
from xml.etree import ElementTree as ET

from snake_route import scatter_bonus_cells, schedule_powerups, winding_cycle

SVG = "http://www.w3.org/2000/svg"
BONUS_LIMIT = 54
STEP_MS = 65
CELL_SIZE = 16
POWER_COLORS = {"magnet": "#3dd7eb", "growth": "#ffd166"}


def add_element(parent, tag, **attributes):
    return ET.SubElement(parent, f"{{{SVG}}}{tag}", attributes)


def render_snake(root, cells, rows, bonus_color):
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
    empty = {point for point, cell in cell_at.items() if cell.get("data-level") == "0"}
    bonuses = scatter_bonus_cells(empty, width, BONUS_LIMIT, Random(3917))
    food = (cell_at.keys() - empty) | bonuses
    last_food = max((index for index, point in enumerate(route) if point in food), default=0)
    route = route[:last_food + 9]
    bite_times, powers, pulls = schedule_powerups(route, food, bonuses)
    food_by_step = Counter(bite_times.values())
    growth_steps = sorted([*bite_times.values(), *(bite_times[cell] for cell in powers if powers[cell] == "growth")])
    cycle_ms = (len(route) - 1) * STEP_MS + 700

    def percent(step):
        return step * STEP_MS / cycle_ms * 100

    rules = [
        f":root {{ --bonus: {bonus_color}; --loop: {cycle_ms}ms; }}",
        ".c { width: 12px; height: 12px; fill: var(--food, var(--ce)); stroke: var(--cb); stroke-width: 1px; }",
        ".s { fill: var(--cs); opacity: 0; }",
        ".progress { fill: var(--c3); transform-origin: 0 0; }",
        ".pull, .power-pulse { opacity: 0; }",
    ]
    travel = []
    for step, (x, y) in enumerate(route):
        travel.append(f"{percent(step):.5f}% {{ transform: translate({x * CELL_SIZE}px,{y * CELL_SIZE}px); }}")
        if (x, y) not in food:
            continue
        cell = cell_at[x, y]
        name = f"eat{step}"
        power = powers.get((x, y))
        pull = pulls.get((x, y))
        cell.set("data-bite-step", str(bite_times[x, y]))
        if (x, y) in bonuses:
            color = POWER_COLORS[power] if power else "var(--bonus)"
            cell.set("class", "c bonus" + (f" power-{power}" if power else ""))
        else:
            color = f"var(--c{cell.attrib['data-level']})"
        cell.set("style", f"--food: {color}; animation: {name} var(--loop) step-end infinite")
        disappear_at = percent(pull[0] if pull else step)
        rules.append(
            f"@keyframes {name} {{ 0% {{ fill: var(--food); }} "
            f"{disappear_at:.5f}%, 100% {{ fill: var(--ce); }} }}"
        )
        if pull:
            start, arrival, (target_x, target_y) = pull
            effect = f"pull{step}"
            dx, dy = (target_x - x) * CELL_SIZE, (target_y - y) * CELL_SIZE
            rules.append(
                f"@keyframes {effect} {{ 0%, {percent(start) - .001:.5f}% {{ opacity: 0; }} "
                f"{percent(start):.5f}% {{ opacity: 1; transform: translate(0,0); }} "
                f"{percent(arrival) - .001:.5f}% {{ opacity: 1; }} "
                f"{percent(arrival):.5f}%, 100% {{ opacity: 0; transform: translate({dx}px,{dy}px); }} }}"
            )
            add_element(root, "rect", **{
                "class": "pull", "x": cell.get("x"), "y": cell.get("y"), "width": "12", "height": "12",
                "rx": "3", "fill": "var(--bonus)", "stroke": POWER_COLORS["magnet"],
                "style": f"animation: {effect} var(--loop) linear infinite",
            })
        if power:
            cell_x, cell_y = int(cell.get("x")), int(cell.get("y"))
            symbol = "M3 6h6 M6 3v6" if power == "growth" else "M3 3v3a3 3 0 0 0 6 0V3"
            name = f"symbol{step}"
            rules.append(f"@keyframes {name} {{ 0% {{ opacity: 1; }} {disappear_at:.5f}%, 100% {{ opacity: 0; }} }}")
            add_element(root, "path", **{
                "d": symbol, "transform": f"translate({cell_x} {cell_y})", "fill": "none",
                "stroke": "#15202a", "stroke-width": "1.5", "stroke-linecap": "round",
                "class": "power-symbol", "style": f"animation: {name} var(--loop) step-end infinite",
            })
            pulse = f"pulse{step}"
            end = min(99, disappear_at + 500 / cycle_ms * 100)
            rules.append(
                f"@keyframes {pulse} {{ 0%, {disappear_at - .001:.5f}% {{ opacity: 0; }} "
                f"{disappear_at:.5f}% {{ opacity: .9; r: 6px; }} {end:.5f}%, 100% {{ opacity: 0; r: 20px; }} }}"
            )
            add_element(root, "circle", **{
                "class": "power-pulse", "cx": str(cell_x + 6), "cy": str(cell_y + 6), "r": "6",
                "fill": "none", "stroke": POWER_COLORS[power], "stroke-width": "2",
                "style": f"animation: {pulse} var(--loop) linear infinite",
            })

    last_position = travel[-1].split(" ", 1)[1]
    rules.append("@keyframes travel {" + " ".join(travel) + " 100% " + last_position + "}")
    for index, born in enumerate([0, 1, 2, 3, *growth_steps]):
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

    if food_by_step:
        progress = ["0% { transform: scaleX(0); }"]
        collected = 0
        for step, count in sorted(food_by_step.items()):
            collected += count
            progress.append(f"{percent(step):.5f}% {{ transform: scaleX({collected / len(food):.5f}); }}")
        rules.append("@keyframes progress {" + " ".join(progress) + " 100% { transform: scaleX(1); }}")
        add_element(root, "rect", **{
            "class": "progress", "x": str(origin_x - 2), "y": str(rows[-1] + 34),
            "width": str(width * CELL_SIZE), "height": "6", "rx": "2",
            "style": "animation: progress var(--loop) step-end infinite",
        })
    return "\n".join(rules), len(bonuses)
