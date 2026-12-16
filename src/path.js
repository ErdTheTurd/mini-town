export function findPath(sx, sy, gx, gy, blocked) {
  const start = { x: Math.floor(sx), y: Math.floor(sy) };
  let goal = { x: Math.floor(gx), y: Math.floor(gy) };
  if (blocked(goal.x, goal.y)) {
    let best = null;
    let bestD = 99;
    for (let r = 1; r <= 5 && !best; r++) {
      for (let y = goal.y - r; y <= goal.y + r; y++) {
        for (let x = goal.x - r; x <= goal.x + r; x++) {
          if (blocked(x, y)) continue;
          const d = Math.abs(x - goal.x) + Math.abs(y - goal.y);
          if (d < bestD) {
            bestD = d;
            best = { x, y };
          }
        }
      }
    }
    if (!best) return null;
    goal = best;
  }
  const k = (x, y) => x + y * 128;
  const gScore = new Map();
  const prev = new Map();
  const sk = k(start.x, start.y);
  gScore.set(sk, 0);
  const open = [start];
  const closed = new Set();
  const heur = (x, y) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
  while (open.length) {
    let bi = 0;
    let best = Infinity;
    for (let i = 0; i < open.length; i++) {
      const n = open[i];
      const f = gScore.get(k(n.x, n.y)) + heur(n.x, n.y);
      if (f < best) {
        best = f;
        bi = i;
      }
    }
    const cur = open.splice(bi, 1)[0];
    const ck = k(cur.x, cur.y);
    if (closed.has(ck)) continue;
    closed.add(ck);
    if (cur.x === goal.x && cur.y === goal.y) {
      const out = [];
      let node = cur;
      while (node) {
        out.push({ x: node.x + 0.5, y: node.y + 0.5 });
        node = prev.get(k(node.x, node.y)) || null;
      }
      out.reverse();
      if (out.length) out.shift();
      return out;
    }
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of steps) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (blocked(nx, ny) && !(nx === goal.x && ny === goal.y)) continue;
      const nk = k(nx, ny);
      if (closed.has(nk)) continue;
      const ng = gScore.get(ck) + 1;
      if (ng < (gScore.get(nk) ?? 1e9)) {
        gScore.set(nk, ng);
        prev.set(nk, cur);
        open.push({ x: nx, y: ny });
      }
    }
    if (closed.size > 1400) break;
  }
  return null;
}
