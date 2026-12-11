"""Build a winding route that visits every grid position without crossing itself."""

from random import Random


def scatter_bonus_cells(empty_cells, width, limit, random):
    """Spread food across six sections of the calendar."""
    sections = [[] for _ in range(6)]
    for point in sorted(empty_cells):
        sections[point[0] * len(sections) // width].append(point)
    for section in sections:
        random.shuffle(section)
    interleaved = [point for row in range(max(map(len, sections)))
                   for section in sections for point in section[row:row + 1]]
    return set(interleaved[:limit])


def schedule_powerups(route, food, bonuses):
    """Return the real bite times and the bonus squares pulled by magnets."""
    bite_times = {cell: step for step, cell in enumerate(route) if cell in food}
    ordered_bonus = sorted(bonuses, key=bite_times.get)
    count = min(6, len(ordered_bonus))
    powers = {
        ordered_bonus[(index + 1) * len(ordered_bonus) // (count + 1)]: (
            "magnet" if index % 2 == 0 else "growth"
        )
        for index in range(count)
    }
    pulls = {}
    for magnet, power in powers.items():
        if power != "magnet":
            continue
        step = bite_times[magnet]
        nearby = sorted(
            (cell for cell in bonuses - powers.keys() - pulls.keys() if bite_times[cell] > step + 5),
            key=lambda cell: (
                abs(cell[0] - magnet[0]) + abs(cell[1] - magnet[1]),
                bite_times[cell],
            ),
        )
        for offset, cell in enumerate(nearby[:2], start=3):
            if abs(cell[0] - magnet[0]) + abs(cell[1] - magnet[1]) > 9:
                break
            arrival = step + offset
            pulls[cell] = (step, arrival, route[arrival])
            bite_times[cell] = arrival
    return bite_times, powers, pulls


def winding_cycle(width, height, seed):
    # Each 2×2 block starts as a loop. Joining loops along a spanning tree
    # makes one larger loop without reusing any position.
    block_width, block_height = (width + 1) // 2, (height + 1) // 2
    neighbors = {}
    for bx in range(block_width):
        for by in range(block_height):
            x, y = 2 * bx, 2 * by
            corners = [(x, y), (x + 1, y), (x + 1, y + 1), (x, y + 1)]
            for index, corner in enumerate(corners):
                neighbors[corner] = {corners[index - 1], corners[(index + 1) % 4]}

    def join(first, second):
        x, y = min(first[0], second[0]) * 2, min(first[1], second[1]) * 2
        if first[0] != second[0]:
            a, b, c, d = (x + 1, y), (x + 1, y + 1), (x + 2, y), (x + 2, y + 1)
        else:
            a, b, c, d = (x, y + 1), (x + 1, y + 1), (x, y + 2), (x + 1, y + 2)
        for start, end in ((a, b), (b, a), (c, d), (d, c)):
            neighbors[start].remove(end)
        for start, end in ((a, c), (c, a), (b, d), (d, b)):
            neighbors[start].add(end)

    random = Random(seed)
    start = (0, 0)
    seen = {start}
    stack = [start]
    while stack:
        bx, by = stack[-1]
        choices = [(x, y) for x, y in ((bx + 1, by), (bx - 1, by), (bx, by + 1), (bx, by - 1))
                   if 0 <= x < block_width and 0 <= y < block_height and (x, y) not in seen]
        if not choices:
            stack.pop()
            continue
        next_block = random.choice(choices)
        join((bx, by), next_block)
        seen.add(next_block)
        stack.append(next_block)

    route = [start]
    previous, current = start, min(neighbors[start])
    while current != start:
        route.append(current)
        following, = neighbors[current] - {previous}
        previous, current = current, following
    return route
