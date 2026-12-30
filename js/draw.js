/*
 * Lichess-style "thinking" arrows and circles, drawn with the right button.
 *
 *   right-drag            arrow
 *   right-click           circle on one square
 *   same shape again      removes it
 *   left-click the board  clears everything
 *   Shift/Ctrl = red, Alt = blue, both = yellow, neither = green
 *
 * Every variant (DragonFish included) renders into #board with .sq[data-sq]
 * cells, so listening on #board once covers all of them.
 */
const BoardDraw = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const shapes = new Map(); // "e2e4" -> { from, to, colour }
  let board = null;
  let layer = null;
  let start = null; // square where the right button went down

  const squareOf = (el) => {
    const cell = el && el.closest ? el.closest('.sq') : null;
    return cell && board.contains(cell) ? cell.dataset.sq : null;
  };

  const colourOf = (e) => {
    const red = e.shiftKey || e.ctrlKey;
    const blue = e.altKey || e.metaKey;
    if (red && blue) return 'yellow';
    if (red) return 'red';
    return blue ? 'blue' : 'green';
  };

  /* Centre of a square in 8x8 board units, read from where the cell is on
     screen, so a flipped board needs no special case. */
  function centre(sq) {
    const b = board.getBoundingClientRect();
    const c = board.querySelector(`.sq[data-sq="${sq}"]`).getBoundingClientRect();
    return {
      x: Math.floor(((c.left + c.width / 2 - b.left) / b.width) * 8) + 0.5,
      y: Math.floor(((c.top + c.height / 2 - b.top) / b.height) * 8) + 0.5,
    };
  }

  function add(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    layer.appendChild(el);
  }

  function draw() {
    layer.innerHTML = '';
    for (const { from, to, colour } of shapes.values()) {
      const a = centre(from);
      if (from === to) {
        add('circle', { cx: a.x, cy: a.y, r: 0.45, class: `draw-circle draw-${colour}` });
        continue;
      }
      const b = centre(to);
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / length; // unit vector along the arrow
      const uy = (b.y - a.y) / length;
      // A point `d` along the arrow and `side` away from its centre line.
      const at = (d, side) => `${a.x + ux * d - uy * side},${a.y + uy * d + ux * side}`;
      const neck = length - 0.4; // where the shaft meets the head
      add('polygon', {
        points: [at(0.25, 0.08), at(neck, 0.08), at(neck, 0.26), at(length, 0),
          at(neck, -0.26), at(neck, -0.08), at(0.25, -0.08)].join(' '),
        class: `draw-arrow draw-${colour}`,
      });
    }
  }

  function toggle(from, to, colour) {
    const key = from + to;
    const old = shapes.get(key);
    if (old && old.colour === colour) shapes.delete(key);
    else shapes.set(key, { from, to, colour });
    draw();
  }

  function clear() {
    start = null;
    if (!shapes.size) return;
    shapes.clear();
    draw();
  }

  function init(boardEl, layerEl) {
    board = boardEl;
    layer = layerEl;
    board.addEventListener('contextmenu', (e) => e.preventDefault());
    // Capture phase: runs before the square's own handlers can re-render.
    board.addEventListener('pointerdown', (e) => {
      if (e.button === 2) start = squareOf(e.target);
      else if (e.button === 0) clear();
    }, true);
    document.addEventListener('pointerup', (e) => {
      if (e.button !== 2 || !start) return;
      const end = squareOf(document.elementFromPoint(e.clientX, e.clientY));
      if (end) toggle(start, end, colourOf(e));
      start = null;
    });
  }

  return { init, clear };
})();
