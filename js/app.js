/* ============================================================
   app.js — Navegación entre pantallas y armado del menú.
   Usa los globales CATEGORIES, DRAWINGS, PALETTE (data.js)
   y el objeto Coloring (coloring.js).
   ============================================================ */

const screens = {
  menu:       document.getElementById("screen-menu"),
  categories: document.getElementById("screen-categories"),
  drawings:   document.getElementById("screen-drawings"),
  color:      document.getElementById("screen-color"),
  tetris:     document.getElementById("screen-tetris"),
};

// Pila de navegación, para que el botón "‹" retroceda paso a paso:
// lienzo → dibujos → categorías → menú.
let navStack = ["menu"];

function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}
function goTo(name) {
  navStack.push(name);
  show(name);
}
function goBack() {
  // Si salimos del Tetris, detenemos el juego.
  if (navStack[navStack.length - 1] === "tetris") Tetris.stop();
  if (navStack.length > 1) navStack.pop();
  show(navStack[navStack.length - 1]);
}
function goToMenu() {
  Tetris.stop();
  navStack = ["menu"];
  show("menu");
}

/* ---------- Menú principal ---------- */
document.querySelectorAll(".game-card").forEach((card) => {
  card.addEventListener("click", () => {
    const dest = card.dataset.go;
    if (dest === "coloreo") {
      buildCategories();
      goTo("categories");
    } else if (dest === "tetris") {
      goTo("tetris");
      Tetris.start();
    } else {
      openSoon("Tercer juego", "Estamos inventando algo divertido.");
    }
  });
});

/* ---------- Botones de retroceso ---------- */
document.querySelectorAll("[data-back]").forEach((b) =>
  b.addEventListener("click", goBack)
);

/* ---------- Categorías de coloreo ---------- */
function buildCategories() {
  const grid = document.getElementById("categories-grid");
  grid.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const tile = document.createElement("button");
    tile.className = "select-tile";
    const sample = thumb(DRAWINGS[cat.id] && DRAWINGS[cat.id][0]);
    tile.innerHTML = `
      <div class="tile-art" style="background:${cat.color}">${sample}</div>
      <span class="tile-name">${cat.name}</span>`;
    tile.addEventListener("click", () => {
      buildDrawings(cat);
      goTo("drawings");
    });
    grid.appendChild(tile);
  });
}

// Miniatura de un dibujo: dibujo SVG hecho a mano, o imagen de archivo.
function thumb(d) {
  if (d && d.src) return `<img src="${d.src}" alt="${d.name}" style="width:100%;height:100%;object-fit:contain">`;
  return (d && d.svg) || "";
}

/* ---------- Lista de dibujos de una categoría ---------- */
function buildDrawings(cat) {
  document.getElementById("drawings-title").textContent = cat.name;
  const grid = document.getElementById("drawings-grid");
  grid.innerHTML = "";
  const list = DRAWINGS[cat.id] || [];
  list.forEach((d) => {
    const tile = document.createElement("button");
    tile.className = "select-tile";
    tile.innerHTML = `
      <div class="tile-art" style="background:${cat.color}">${thumb(d)}</div>
      <span class="tile-name">${d.name}</span>`;
    tile.addEventListener("click", () => openDrawing(d));
    grid.appendChild(tile);
  });
  // Espacios "próximamente" para llegar a 4 ejemplos por temática.
  for (let i = list.length; i < 4; i++) {
    const tile = document.createElement("div");
    tile.className = "select-tile locked";
    tile.innerHTML = `
      <div class="tile-art" style="background:${cat.color}">➕</div>
      <span class="tile-name">Pronto</span>`;
    grid.appendChild(tile);
  }
}

/* ---------- Abrir un dibujo en el lienzo ---------- */
function openDrawing(d) {
  if (d.src) Coloring.loadImageFile(d.src); // lámina realista (archivo)
  else Coloring.loadDrawing(d.svg);         // dibujo SVG hecho a mano
  goTo("color");
}

/* ---------- Paleta y herramientas ---------- */
function buildPalette() {
  const pal = document.getElementById("palette");
  PALETTE.forEach((c, i) => {
    const sw = document.createElement("button");
    sw.className = "swatch" + (i === 0 ? " active" : "");
    sw.style.background = c;
    sw.addEventListener("click", () => {
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
      Coloring.setColor(c);
      // Al elegir color, vuelve al lápiz si estabas en la goma.
      if (currentTool === "eraser") selectTool("pencil");
    });
    pal.appendChild(sw);
  });
  Coloring.setColor(PALETTE[0]);
}

let currentTool = "pencil";
function selectTool(t) {
  currentTool = t;
  Coloring.setTool(t);
  document.querySelectorAll(".tool-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.tool === t)
  );
}
document.querySelectorAll(".tool-btn").forEach((b) =>
  b.addEventListener("click", () => selectTool(b.dataset.tool))
);
document.querySelectorAll(".size-btn").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".size-btn").forEach((s) => s.classList.remove("active"));
    b.classList.add("active");
    Coloring.setSize(Number(b.dataset.size));
  })
);

/* ---------- Deshacer / rehacer ---------- */
const btnUndo = document.getElementById("btn-undo");
const btnRedo = document.getElementById("btn-redo");
btnUndo.addEventListener("click", Coloring.undo);
btnRedo.addEventListener("click", Coloring.redo);

/* ---------- Overlay "próximamente" ---------- */
function openSoon(title, text) {
  document.getElementById("soon-title").textContent = "¡Muy pronto!";
  document.getElementById("soon-text").textContent = text;
  document.getElementById("soon-overlay").classList.add("active");
}
document.getElementById("soon-close").addEventListener("click", () =>
  document.getElementById("soon-overlay").classList.remove("active")
);

/* ---------- Tetris Slime ---------- */
Tetris.init({
  onUpdate: ({ score, best }) => {
    document.getElementById("tetris-score").textContent = score;
    document.getElementById("tetris-best").textContent = best;
  },
});
document.getElementById("over-again").addEventListener("click", () => Tetris.start());
document.getElementById("over-menu").addEventListener("click", goToMenu);

/* ---------- Arranque ---------- */
Coloring.init({
  onHistoryChange: ({ canUndo, canRedo }) => {
    btnUndo.disabled = !canUndo;
    btnRedo.disabled = !canRedo;
  },
});
buildPalette();
Coloring.setSize(30);
