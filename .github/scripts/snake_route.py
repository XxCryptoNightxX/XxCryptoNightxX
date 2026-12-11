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
