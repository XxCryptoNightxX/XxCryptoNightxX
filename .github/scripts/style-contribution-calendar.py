"""Add weekday labels and an intensity legend to the generated SVGs."""

from pathlib import Path
from xml.etree import ElementTree as ET

SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)


def add_element(parent, tag, **attributes):
    return ET.SubElement(parent, f"{{{SVG}}}{tag}", attributes)


def style_calendar(path, text_color):
    document = ET.parse(path)
    root = document.getroot()
    x, y, width, height = map(int, root.attrib["viewBox"].split())
    rows = sorted({
        int(cell.attrib["y"])
        for cell in root.iter(f"{{{SVG}}}rect")
        if cell.get("class", "").split()[:1] == ["c"]
    })
    if len(rows) != 7:
        raise ValueError(f"Expected seven contribution-calendar rows in {path}")

    left_padding, bottom_padding = 38, 24
    root.set("viewBox", f"{x - left_padding} {y} {width + left_padding} {height + bottom_padding}")
    root.set("width", str(width + left_padding))
    root.set("height", str(height + bottom_padding))

    # Leave the activity colors visible when motion is disabled.
    add_element(root, "style").text = """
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
    document.write(path, encoding="utf-8")


if __name__ == "__main__":
    style_calendar(Path("dist/github-snake.svg"), "#57606a")
    style_calendar(Path("dist/github-snake-dark.svg"), "#aab6c1")
