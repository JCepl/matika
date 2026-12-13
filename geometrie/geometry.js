const byId = id => document.getElementById(id);
const canvas = byId('grid');
const ctx = canvas.getContext('2d');
const spots = byId('spots');
const answer = byId('answer');
const keypad = byId('keypad');
// Square-grid shapes are polygons, so the boundary can run through grid cells.
const slantedShapes = [
  [[1, 0], [5, 0], [1, 3]],
  [[1, 1], [2, 1], [6, 4], [1, 4]],
  [[0, 0], [2, 0], [6, 3], [4, 3]],
  [[0, 0], [7, 0], [7, 4], [0, 4], [0, 3], [4, 3]]
];
const diagonalAreaShapes = [
  [[3, 0], [5, 2], [3, 4], [1, 2]],
  [[0, 1], [4, 1], [6, 3], [2, 3]],
  [[1, 0], [5, 0], [6, 2], [4, 2], [5, 4], [1, 4]]
];
const triangleShapes = [
  [[0, 2], [0, 3], [1, 1], [1, 2], [1, 3]],
  [[0, 2], [0, 3], [0, 4], [1, 1], [1, 2], [1, 3]],
  [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 1], [2, 2], [2, 3]],
  [[0, 2], [0, 3], [1, 1], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3], [2, 4], [3, 2]]
];

// Both parallelograms have the same slanted edges. Only their horizontal edges differ.
const comparisonPair = {
  pair: [
    [[1, 1], [3, 1], [4, 3], [2, 3]],
    [[6, 1], [9, 1], [10, 3], [7, 3]]
  ]
};

function currentShapes() {
  if (net === 'triangle') return triangleShapes;
  return topic === 'area'
    ? [...diagonalAreaShapes, comparisonPair, ...slantedShapes]
    : [...slantedShapes.slice(0, 2), comparisonPair, ...slantedShapes.slice(2)];
}

let net = 'square';
let topic = 'area';
let level = 0;
let digits = '';
let finished = false;
let board;
const marked = new Set();

function corners(row, col, kind) {
  if (kind === 'square') return [[col, row], [col + 1, row], [col + 1, row + 1], [col, row + 1]];
  return (row + col) % 2 === 0
    ? [[col + 1, row], [col + 2, row + 1], [col, row + 1]]
    : [[col, row], [col + 2, row], [col + 1, row + 1]];
}

function makeBoard(kind, shape) {
  const filled = new Set(kind === 'triangle' ? shape.map(tile => tile.join(',')) : []);
  const triangular = kind === 'triangle';
  const columns = triangular ? 8 : shape.pair ? 11 : 7;
  const rows = 4;
  const tiles = Array.from({ length: rows * columns }, (_, i) => {
    const row = Math.floor(i / columns);
    const col = i % columns;
    const id = [row, col].join(',');
    return { id, row, col, points: corners(row, col, kind), filled: filled.has(id) };
  });

  if (!triangular) {
    const polygons = shape.pair || [shape];
    const figures = polygons.map(polygon => {
      const edges = polygon.map((point, index) => [point, polygon[(index + 1) % polygon.length]]);
      const area = Math.abs(edges.reduce((sum, [[x1, y1], [x2, y2]]) => sum + x1 * y2 - y1 * x2, 0)) / 2;
      const perimeter = edges.reduce((sum, [[x1, y1], [x2, y2]]) => sum + Math.hypot(x2 - x1, y2 - y1), 0);
      return { edges, area, perimeter };
    });
    const first = figures[0];
    const second = figures[1];
    return {
      tiles, polygons, boundary: figures.flatMap(figure => figure.edges),
      area: second ? Math.abs(second.area - first.area) : first.area,
      perimeter: second ? Math.round(Math.abs(second.perimeter - first.perimeter)) : first.perimeter,
      width: columns, height: rows, rowHeight: 1
    };
  }

  // A shared edge is inside the shape, so exactly the edges that occur once are on the outline.
  const boundary = new Map();
  for (const [row, col] of shape) {
    const points = corners(row, col, kind);
    for (let i = 0; i < points.length; i++) {
      const edge = [points[i], points[(i + 1) % points.length]];
      const key = edge.map(point => point.join(',')).sort().join('|');
      if (boundary.has(key)) boundary.delete(key);
      else boundary.set(key, edge);
    }
  }

  return {
    tiles, boundary: [...boundary.values()], count: shape.length,
    width: triangular ? columns + 1 : columns,
    height: rows,
    rowHeight: triangular ? Math.sqrt(3) : 1
  };
}

function path(points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
}

function draw() {
  const colors = getComputedStyle(document.documentElement);
  const color = key => colors.getPropertyValue(key).trim();
  const { width, tiles, boundary } = board;
  const unit = (canvas.width - 12) / width;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(unit, 0, 0, unit * board.rowHeight, 6, 6);

  for (const tile of tiles) {
    path(tile.points);
    ctx.closePath();
    ctx.fillStyle = marked.has(tile.id) ? color('--accent') : tile.filled ? color('--accent-soft') : color('--surface-2');
    ctx.fill();
    ctx.strokeStyle = tile.filled ? color('--accent') : color('--line-strong');
    ctx.lineWidth = tile.filled ? .035 : .019;
    ctx.stroke();
  }
  for (const polygon of board.polygons || []) {
    path(polygon);
    ctx.closePath();
    ctx.fillStyle = color('--accent');
    ctx.globalAlpha = .26;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (board.polygons?.length === 2) {
    ctx.fillStyle = color('--ink');
    ctx.font = 'bold .45px system-ui';
    ctx.fillText('A', 1.8, .75);
    ctx.fillText('B', 7.3, .75);
  }
  ctx.strokeStyle = finished && topic === 'outline' ? color('--good-ink') : color('--accent');
  ctx.lineWidth = finished && topic === 'outline' ? .09 : .055;
  ctx.lineCap = 'round';
  for (const edge of boundary) {
    path(edge);
    ctx.stroke();
  }
}

function addTouchTargets() {
  const unit = (canvas.width - 12) / board.width;
  const rise = unit * board.rowHeight;
  const targets = board.tiles.filter(tile => tile.filled).map((tile, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spot';
    button.style.left = `${100 * (6 + tile.col * unit) / canvas.width}%`;
    button.style.top = `${100 * (6 + tile.row * rise) / canvas.height}%`;
    button.style.width = `${100 * unit * (net === 'square' ? 1 : 2) / canvas.width}%`;
    button.style.height = `${100 * rise / canvas.height}%`;
    if (net === 'triangle') {
      button.style.clipPath = (tile.row + tile.col) % 2 === 0
        ? 'polygon(50% 0, 100% 100%, 0 100%)'
        : 'polygon(0 0, 100% 0, 50% 100%)';
    }
    button.setAttribute('aria-label', `Dílek ${index + 1}`);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      if (finished) return;
      if (marked.has(tile.id)) marked.delete(tile.id);
      else marked.add(tile.id);
      button.setAttribute('aria-pressed', String(marked.has(tile.id)));
      draw();
    });
    return button;
  });
  spots.replaceChildren(...targets);
}

function showTask() {
  board = makeBoard(net, currentShapes()[level]);
  marked.clear();
  digits = '';
  finished = false;
  canvas.width = 700;
  canvas.height = Math.ceil(12 + (canvas.width - 12) / board.width * board.height * board.rowHeight);
  const { question, note } = measurement();
  byId('question').textContent = question;
  byId('gridNote').textContent = note;
  byId('counter').textContent = `${level + 1} / ${currentShapes().length}`;
  answer.textContent = '';
  answer.className = 'answer geometry-answer';
  byId('feedback').textContent = '';
  keypad.hidden = false;
  byId('next').hidden = true;
  draw();
  addTouchTargets();
}

function measurement() {
  const pair = board.polygons?.length === 2;
  const side = pair || level < 2 ? 1 : 2;
  if (topic === 'outline') return {
    question: pair ? 'O kolik cm se liší obvody obrazců A a B?' : 'Jaký je obvod obrazce v cm?',
    note: net === 'square'
      ? pair ? 'Strana políčka měří 1 cm.' : `Strana políčka měří ${side} cm. Každá šikmá strana obrazce měří ${5 * side} cm.`
      : `Strana jednoho dílku měří ${side} cm.`,
    expected: (board.perimeter ?? board.boundary.length) * side,
    unit: 'cm'
  };
  if (net === 'triangle') return {
    question: 'Jaký je obsah obrazce v trojúhelníkových dílcích?',
    note: 'Jeden malý trojúhelník je jednotka obsahu.',
    expected: board.count,
    unit: 'trojúhelníkových dílků'
  };
  return {
    question: pair ? 'O kolik cm² se liší obsahy obrazců A a B?' : 'Jaký je obsah obrazce v cm²?',
    note: `Strana každého čtverečku měří ${side} cm.`,
    expected: board.area * side ** 2,
    unit: 'cm²'
  };
}

function press(key) {
  if (finished) return;
  if (key === 'ok') {
    if (!digits) return;
    const { expected, unit } = measurement();
    const right = Number(digits) === expected;
    finished = true;
    answer.classList.add(right ? 'ok' : 'wrong');
    const message = right ? 'Správně!' : `Správná odpověď: ${expected} ${unit}.`;
    const sameEdges = topic === 'outline' && board.polygons?.length === 2;
    byId('feedback').textContent = sameEdges ? `${message} Šikmé strany mají oba obrazce stejně dlouhé. Rozdíl dělají vodorovné strany.` : message;
    for (const button of spots.children) button.setAttribute('aria-disabled', 'true');
    keypad.hidden = true;
    const next = byId('next');
    next.textContent = level + 1 === currentShapes().length ? 'Procvičit znovu' : 'Další úloha';
    next.hidden = false;
    next.focus();
    draw();
    return;
  }
  if (key === 'del') digits = digits.slice(0, -1);
  else if (digits.length < 3) digits += key;
  answer.textContent = digits;
}

for (const [id, field] of [['net', 'net'], ['topic', 'topic']]) {
  const group = byId(id);
  group.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    for (const option of group.children) option.setAttribute('aria-pressed', String(option === button));
    if (field === 'net') net = button.dataset.net;
    else topic = button.dataset.topic;
    level = 0;
    showTask();
  });
}

keypad.addEventListener('click', event => {
  const key = event.target.closest('button')?.dataset.k;
  if (key) press(key);
});

document.addEventListener('keydown', event => {
  if (finished || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Enter' && event.target.closest('button:not([data-k]), a')) return;
  if (/^\d$/.test(event.key)) press(event.key);
  else if (event.key === 'Backspace') press('del');
  else if (event.key === 'Enter') press('ok');
  else return;
  event.preventDefault();
});

byId('next').addEventListener('click', () => {
  level = (level + 1) % currentShapes().length;
  showTask();
  keypad.querySelector('button').focus();
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
showTask();
