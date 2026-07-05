/* ============================================================
   tetris.js — "Tetris Slime"

   Las piezas son cristales con slime (líquido) adentro.
   Cuando se completa una línea, los cristales de esa fila REVIENTAN
   y el slime cae en gotas que se filtran por las rejas del suelo
   y desaparecen por el desagüe.

   Se juega con el teléfono parado (vertical).
   Se expone como un objeto global llamado "Tetris".
   ============================================================ */

var Tetris = (function () {
  const COLS = 8, ROWS = 16, CELL = 44;
  const DRAIN = 70;                       // zona de desagüe bajo las rejas
  const W = COLS * CELL;                  // 352
  const FLOOR = ROWS * CELL;              // 704 (línea del suelo / rejas)
  const H = FLOOR + DRAIN;                // 774

  // Colores de slime (vivos y translúcidos)
  const SLIME = ["#46c79b", "#ff7eb6", "#ffd23f", "#54a8ff",
                 "#b07cf0", "#ff8c42", "#7be36b"];

  // Piezas como matrices NxN (1 = cristal). El índice = color.
  const PIECES = [
    { c: 0, m: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] }, // I
    { c: 1, m: [[1,1],[1,1]] },                              // O
    { c: 2, m: [[0,1,0],[1,1,1],[0,0,0]] },                 // T
    { c: 3, m: [[0,1,1],[1,1,0],[0,0,0]] },                 // S
    { c: 4, m: [[1,1,0],[0,1,1],[0,0,0]] },                 // Z
    { c: 5, m: [[1,0,0],[1,1,1],[0,0,0]] },                 // J
    { c: 6, m: [[0,0,1],[1,1,1],[0,0,0]] },                 // L
  ];

  let canvas, ctx;
  let board;                 // board[r][c] = índice de color o null
  let piece;                 // { m, row, col, c }
  let bag = [];
  let particles = [];        // gotas de slime al reventar
  let score = 0, best = 0, lines = 0, level = 1;
  let dropTimer = 0, dropInterval = 650;
  let lastTs = 0, rafId = null, active = false;
  let shake = 0;
  let onUpdate = function () {};

  const BEST_KEY = "mundo-magico-tetris-best";

  /* ---------- Inicialización ---------- */
  function init(opts) {
    canvas = document.getElementById("tetris-canvas");
    ctx = canvas.getContext("2d");
    onUpdate = (opts && opts.onUpdate) || function () {};
    best = Number(localStorage.getItem(BEST_KEY) || 0);

    // Botones en pantalla (móvil)
    bindBtn("t-left",   function () { move(-1); });
    bindBtn("t-right",  function () { move(1); });
    bindBtn("t-rotate", rotate);
    bindBtn("t-down",   softDrop);
    bindBtn("t-drop",   hardDrop);

    // Teclado (para probar en computadora)
    window.addEventListener("keydown", onKey);
    onUpdate({ score: 0, best: best });
  }

  function bindBtn(id, fn) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", function (e) { e.preventDefault(); if (active) fn(); });
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === "ArrowLeft") { move(-1); e.preventDefault(); }
    else if (e.key === "ArrowRight") { move(1); e.preventDefault(); }
    else if (e.key === "ArrowUp" || e.key === "x") { rotate(); e.preventDefault(); }
    else if (e.key === "ArrowDown") { softDrop(); e.preventDefault(); }
    else if (e.key === " ") { hardDrop(); e.preventDefault(); }
  }

  /* ---------- Empezar / detener ---------- */
  function start() {
    board = [];
    for (let r = 0; r < ROWS; r++) board.push(new Array(COLS).fill(null));
    particles = [];
    score = 0; lines = 0; level = 1; dropInterval = 650; shake = 0;
    bag = [];
    spawn();
    active = true;
    hideGameOver();
    onUpdate({ score: score, best: best });
    lastTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  /* ---------- Bolsa de 7 piezas (reparto justo) ---------- */
  function nextPiece() {
    if (bag.length === 0) {
      bag = [0,1,2,3,4,5,6];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return PIECES[bag.pop()];
  }

  function spawn() {
    const p = nextPiece();
    const m = p.m.map(function (row) { return row.slice(); });
    piece = { m: m, c: p.c, row: 0, col: Math.floor((COLS - m.length) / 2) };
    if (collides(piece.m, piece.row, piece.col)) {
      gameOver();
    }
  }

  /* ---------- Colisiones y movimiento ---------- */
  function collides(m, row, col) {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const br = row + r, bc = col + c;
        if (bc < 0 || bc >= COLS || br >= ROWS) return true;
        if (br >= 0 && board[br][bc] !== null) return true;
      }
    }
    return false;
  }

  function move(dir) {
    if (!collides(piece.m, piece.row, piece.col + dir)) piece.col += dir;
  }

  function rotate() {
    const N = piece.m.length;
    const r = [];
    for (let i = 0; i < N; i++) {
      r.push([]);
      for (let j = 0; j < N; j++) r[i].push(piece.m[N - 1 - j][i]);
    }
    // "Wall kicks": intentar moverse a los lados si no cabe.
    const kicks = [0, -1, 1, -2, 2];
    for (let k = 0; k < kicks.length; k++) {
      if (!collides(r, piece.row, piece.col + kicks[k])) {
        piece.m = r; piece.col += kicks[k]; return;
      }
    }
  }

  function softDrop() {
    if (!collides(piece.m, piece.row + 1, piece.col)) {
      piece.row++; dropTimer = 0;
    } else {
      lockPiece();
    }
  }

  function hardDrop() {
    while (!collides(piece.m, piece.row + 1, piece.col)) piece.row++;
    lockPiece();
  }

  function lockPiece() {
    for (let r = 0; r < piece.m.length; r++) {
      for (let c = 0; c < piece.m[r].length; c++) {
        if (piece.m[r][c] && piece.row + r >= 0) {
          board[piece.row + r][piece.col + c] = piece.c;
        }
      }
    }
    clearLines();
    spawn();
  }

  /* ---------- Completar línea: REVENTAR slime ---------- */
  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(function (v) { return v !== null; })) {
        burstRow(r);
        board.splice(r, 1);
        board.unshift(new Array(COLS).fill(null));
        cleared++;
        r++; // revisar de nuevo la misma posición
      }
    }
    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] * level;
      score += pts;
      lines += cleared;
      level = 1 + Math.floor(lines / 10);
      dropInterval = Math.max(140, 650 - (level - 1) * 55);
      shake = 8;
      if (score > best) { best = score; localStorage.setItem(BEST_KEY, best); }
      onUpdate({ score: score, best: best });
    }
  }

  function burstRow(r) {
    for (let c = 0; c < COLS; c++) {
      const ci = board[r][c];
      const cx = c * CELL + CELL / 2;
      const cy = r * CELL + CELL / 2;
      for (let k = 0; k < 5; k++) {
        particles.push({
          x: cx + (Math.random() - 0.5) * CELL,
          y: cy + (Math.random() - 0.5) * CELL,
          vx: (Math.random() - 0.5) * 2.5,
          vy: Math.random() * 1.5 - 0.5,      // un poco hacia arriba: salpicadura
          rad: 4 + Math.random() * 5,
          c: ci,
          a: 1,
        });
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 0.35;                 // gravedad
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > FLOOR) p.a -= 0.04 * dt;   // se desvanece al filtrarse por la reja
      if (p.a <= 0 || p.y > H) particles.splice(i, 1);
    }
  }

  /* ---------- Bucle principal ---------- */
  function loop(ts) {
    if (!active) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(2.5, (ts - lastTs) / 16.67); // factor de tiempo (~60fps)
    lastTs = ts;

    dropTimer += (ts - (loop._prev || ts));
    loop._prev = ts;
    if (dropTimer >= dropInterval) {
      dropTimer = 0;
      if (!collides(piece.m, piece.row + 1, piece.col)) piece.row++;
      else lockPiece();
    }

    updateParticles(dt);
    if (shake > 0) shake = Math.max(0, shake - 0.6 * dt);
    draw(ts);
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Dibujo ---------- */
  function roundRect(x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCrystal(px, py, ci, t) {
    const gap = 3;
    const x = px + gap, y = py + gap, w = CELL - gap * 2, h = CELL - gap * 2;
    const r = 9, col = SLIME[ci];
    ctx.save();
    // vidrio del cristal
    roundRect(x, y, w, h, r);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fill();
    ctx.clip();
    // cuerpo de slime con superficie ondulada
    const amp = h * 0.07, baseTop = y + h * 0.24;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, baseTop);
    for (let i = 0; i <= w; i += 5) {
      const wy = baseTop + Math.sin(t / 320 + (x + i) / 16) * amp;
      ctx.lineTo(x + i, wy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    // brillo
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x + w * 0.14, y + h * 0.34, w * 0.16, h * 0.42);
    ctx.restore();
    // borde del cristal
    roundRect(x, y, w, h, r);
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.stroke();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // fondo del tablero
    ctx.fillStyle = "#2e2740";
    ctx.fillRect(0, 0, W, FLOOR);
    // rejilla tenue
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, FLOOR); ctx.stroke(); }
    for (let r = 1; r < ROWS; r++) { ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(W, r * CELL); ctx.stroke(); }

    // cristales fijos
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (board[r][c] !== null) drawCrystal(c * CELL, r * CELL, board[r][c], t);

    // pieza actual
    if (piece) {
      for (let r = 0; r < piece.m.length; r++)
        for (let c = 0; c < piece.m[r].length; c++)
          if (piece.m[r][c] && piece.row + r >= 0)
            drawCrystal((piece.col + c) * CELL, (piece.row + r) * CELL, piece.c, t);
    }

    // gotas de slime
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = Math.max(0, p.a);
      ctx.fillStyle = SLIME[p.c];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawGrate();
    ctx.restore();
  }

  // Suelo con rejas/filtros por donde se cuela el slime
  function drawGrate() {
    ctx.fillStyle = "#7a6f63";
    ctx.fillRect(0, FLOOR, W, 10);
    ctx.fillStyle = "#5a5048";
    for (let x = 3; x < W; x += 14) ctx.fillRect(x, FLOOR, 7, 10);
    // dientes de la reja hacia el desagüe
    ctx.fillStyle = "rgba(122,111,99,0.6)";
    for (let x = 3; x < W; x += 14) ctx.fillRect(x, FLOOR + 10, 7, DRAIN - 10);
    // desagüe oscuro
    ctx.fillStyle = "rgba(20,16,30,0.55)";
    ctx.fillRect(0, FLOOR + 10, W, DRAIN - 10);
  }

  /* ---------- Fin del juego ---------- */
  function gameOver() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    const ov = document.getElementById("tetris-over");
    document.getElementById("over-score").textContent = score;
    document.getElementById("over-best").textContent = best;
    if (ov) ov.classList.add("active");
  }
  function hideGameOver() {
    const ov = document.getElementById("tetris-over");
    if (ov) ov.classList.remove("active");
  }

  return { init: init, start: start, stop: stop };
})();
