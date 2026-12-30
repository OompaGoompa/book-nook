// The same level number always deals the same board, including offline.
export function randomFor(seed: number) {
  let x = ((seed + 1) * 2654435761) >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}
export function shuffle<T>(values: T[], random: () => number) {
  for (let i = values.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [values[k], values[i]] = [values[i], values[k]];
  }
  return values;
}
export function colorCount(level: number) {
  return level < 2
    ? 3
    : level < 12
      ? 4
      : level < 30
        ? 5
        : level < 60
          ? 6
          : level < 120
            ? 7
            : 8;
}
// Empty solved bottles into the two spare bottles and the spaces created along
// the way. A color is distributed only once, so reversing the deal is a legal
// solution even when a pour transfers the whole matching layer.
export function liquidLevel(level: number, count = colorCount(level)) {
  const random = randomFor(level + 397);
  const board = Array.from({ length: count + 2 }, () => [] as number[]);
  const solution: [number, number][] = [];
  const order = shuffle(
    Array.from({ length: count }, (_, k) => k),
    random,
  );
  for (let color = 0; color < count; color++) {
    const available = shuffle(
      board
        .map((_, k) => k)
        .filter((k) => k < Math.min(color, count - 2) || k >= count),
      random,
    );
    // Indices of unprocessed donors need to stay empty until their turn.

    let left = 4;
    const slots = available.filter((k) => board[k].length < 4);
    if (color < count - 1 && random() < 0.6) slots.unshift(slots[0]);
    for (let j = 0; left; j = (j + 1) % slots.length) {
      const k = slots[j];
      if (board[k].length === 4) continue;
      if (board[k].at(-1) !== order[color]) solution.push([k, color]);
      board[k].push(order[color]);
      left--;
    }
  }
  const perm = shuffle(
    board.map((_, k) => k),
    random,
  ).sort((a, b) => board[b].length - board[a].length);
  return {
    board: perm.map((k) => board[k]),
    solution: solution
      .reverse()
      .map(([a, b]) => [perm.indexOf(a), perm.indexOf(b)]),
  };
}
export function waterPour(board: number[][], from: number, to: number) {
  const source = board[from],
    target = board[to],
    top = source.at(-1);
  if (
    from === to ||
    top === undefined ||
    target.length === 4 ||
    (target.length && target.at(-1) !== top)
  )
    return board;
  let n = 1;
  while (n + target.length < 4 && source.at(-1 - n) === top) n++;
  return board.map((jar, i) =>
    i === from
      ? source.slice(0, -n)
      : i === to
        ? [...target, ...source.slice(-n)]
        : jar,
  );
}
// A backbite move reverses a prefix of a connected walk without dropping cells.
export function winding(level: number) {
  const rng = randomFor(level);
  let route = Array.from({ length: 25 }, (_, i) =>
    Math.floor(i / 5) % 2 ? i + 4 - 2 * (i % 5) : i,
  );
  for (let j = 0; j < 75; j++) {
    const head = route[0];
    const neighbors = route
      .map((_, k) => k)
      .filter(
        (k) =>
          k > 1 &&
          Math.abs((head % 5) - (route[k] % 5)) +
            Math.abs(Math.floor(head / 5) - Math.floor(route[k] / 5)) ===
            1,
      );
    const k = neighbors[Math.floor(rng() * neighbors.length)];
    if (k) route = [...route.slice(0, k).reverse(), ...route.slice(k)];
    if (rng() < 0.5) route.reverse();
  }
  const lengths = shuffle([4, 5, 7, 9], rng);
  return lengths.map((n) => route.splice(0, n));
}
