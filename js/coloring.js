/* ============================================================
   coloring.js — Motor del juego de coloreo.

   Hay DOS lienzos superpuestos:
     • colorCanvas (abajo): aquí pinta el niño. Empieza en blanco.
     • lineCanvas  (arriba): las líneas negras del dibujo. Nunca
       se modifican, así que las líneas SIEMPRE quedan negras.

   El bote de pintura (flood fill) rellena la zona blanca/del mismo
   color donde se toca, pero se detiene al llegar a una línea negra,
   usando una "máscara" que marca dónde están las líneas.

   Se expone como un objeto global llamado "Coloring".
   ============================================================ */

var Coloring = (function () {
  const W = 800, H = 800; // resolución interna del lienzo

  let colorCanvas, colorCtx;
  let lineCanvas, lineCtx;
  let lineMask = null;        // Uint8Array: 1 = es línea (barrera)
  let tool = "pencil";        // "pencil" | "bucket" | "eraser"
  let color = "#ff9aa2";
  let size = 30;
  let drawing = false;
  let lastX = 0, lastY = 0;

  // Historial para deshacer / rehacer (fotos del colorCanvas)
  let history = [];
  let histIndex = -1;
  const HIST_MAX = 25;
  let onHistoryChange = function () {};

  function init(opts) {
    colorCanvas = document.getElementById("color-canvas");
    lineCanvas = document.getElementById("line-canvas");
    colorCtx = colorCanvas.getContext("2d", { willReadFrequently: true });
    lineCtx = lineCanvas.getContext("2d");
    onHistoryChange = (opts && opts.onHistoryChange) || function () {};

    const stack = document.getElementById("canvas-stack");
    stack.addEventListener("pointerdown", onDown);
    stack.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    stack.addEventListener("pointerleave", onUp);
  }

  /* ---------- Cargar un dibujo nuevo ---------- */
  function loadDrawing(svgString) {
    const img = new Image();
    img.onload = function () {
      lineCtx.clearRect(0, 0, W, H);
      lineCtx.drawImage(img, 0, 0, W, H);
      buildMask();
      colorCtx.fillStyle = "#ffffff";
      colorCtx.fillRect(0, 0, W, H);
      history = [];
      histIndex = -1;
      pushHistory();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
  }

  function buildMask() {
    const data = lineCtx.getImageData(0, 0, W, H).data;
    lineMask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      if (data[i * 4 + 3] > 24) lineMask[i] = 1; // hay tinta => barrera
    }
  }

  /* ---------- Cargar un dibujo desde un ARCHIVO de imagen ----------
     Sirve para láminas realistas (PNG/JPG/SVG) que dejes en la carpeta
     "dibujos/". La imagen debe tener líneas oscuras sobre fondo claro.
     Quita el fondo claro y deja solo las líneas para poder pintar debajo. */
  function loadImageFile(url) {
    const img = new Image();
    img.onload = function () {
      lineCtx.clearRect(0, 0, W, H);
      const scale = Math.min(W / img.width, H / img.height); // ajustar al lienzo
      const dw = img.width * scale, dh = img.height * scale;
      lineCtx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      try {
        const id = lineCtx.getImageData(0, 0, W, H);
        const d = id.data;
        lineMask = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) {
          const a = d[i * 4 + 3];
          const lum = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
          if (a > 24 && lum < 110) {           // píxel oscuro => línea
            d[i * 4] = 26; d[i * 4 + 1] = 26; d[i * 4 + 2] = 26; d[i * 4 + 3] = 255;
            lineMask[i] = 1;
          } else {
            d[i * 4 + 3] = 0;                   // fondo claro => transparente
          }
        }
        lineCtx.putImageData(id, 0, 0);
      } catch (e) {
        // En file:// algunos navegadores bloquean leer la imagen.
        // Funciona con un servidor o dentro de la app empaquetada.
        console.warn("No se pudo procesar la imagen (usa un servidor o la app):", e);
        lineMask = new Uint8Array(W * H);
      }
      colorCtx.fillStyle = "#ffffff";
      colorCtx.fillRect(0, 0, W, H);
      history = []; histIndex = -1;
      pushHistory();
    };
    img.src = url;
  }

  /* ---------- Ajustes de herramienta ---------- */
  function setTool(t) { tool = t; }
  function setColor(c) { color = c; }
  function setSize(s) { size = s; }

  /* ---------- Entrada del puntero (dedo o ratón) ---------- */
  function getXY(e) {
    const r = colorCanvas.getBoundingClientRect();
    return {
      x: Math.round((e.clientX - r.left) / r.width * W),
      y: Math.round((e.clientY - r.top) / r.height * H),
    };
  }

  function onDown(e) {
    const p = getXY(e);
    if (tool === "bucket") {
      floodFill(p.x, p.y, color);
      pushHistory();
      return;
    }
    drawing = true;
    lastX = p.x; lastY = p.y;
    drawDot(p.x, p.y);
  }

  function onMove(e) {
    if (!drawing) return;
    const p = getXY(e);
    drawLine(lastX, lastY, p.x, p.y);
    lastX = p.x; lastY = p.y;
  }

  function onUp() {
    if (!drawing) return;
    drawing = false;
    pushHistory();
  }

  /* ---------- Lápiz / goma ---------- */
  function strokeNow() {
    // La goma "pinta" de blanco (no borra las líneas, que van arriba).
    return tool === "eraser" ? "#ffffff" : color;
  }
  function drawDot(x, y) {
    colorCtx.fillStyle = strokeNow();
    colorCtx.beginPath();
    colorCtx.arc(x, y, size / 2, 0, Math.PI * 2);
    colorCtx.fill();
  }
  function drawLine(x0, y0, x1, y1) {
    colorCtx.strokeStyle = strokeNow();
    colorCtx.lineWidth = size;
    colorCtx.lineCap = "round";
    colorCtx.lineJoin = "round";
    colorCtx.beginPath();
    colorCtx.moveTo(x0, y0);
    colorCtx.lineTo(x1, y1);
    colorCtx.stroke();
  }

  /* ---------- Bote de pintura (flood fill) ---------- */
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function match(a, b, tol) {
    return Math.abs(a[0] - b[0]) <= tol &&
           Math.abs(a[1] - b[1]) <= tol &&
           Math.abs(a[2] - b[2]) <= tol;
  }
  function floodFill(sx, sy, hex) {
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
    const start = sy * W + sx;
    if (lineMask[start]) return; // tocó una línea: no se rellena

    const img = colorCtx.getImageData(0, 0, W, H);
    const d = img.data;
    const fill = hexToRgb(hex);

    const si = start * 4;
    const target = [d[si], d[si + 1], d[si + 2]];
    if (match(target, fill, 0)) return; // ya es de ese color

    const tol = 60; // tolerancia para bordes suavizados
    const stack = [sx, sy];
    const seen = new Uint8Array(W * H);

    while (stack.length) {
      const y = stack.pop();
      const x = stack.pop();
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const p = y * W + x;
      if (seen[p] || lineMask[p]) continue;
      const i = p * 4;
      if (!match([d[i], d[i + 1], d[i + 2]], target, tol)) continue;
      seen[p] = 1;
      d[i] = fill[0]; d[i + 1] = fill[1]; d[i + 2] = fill[2]; d[i + 3] = 255;
      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }
    colorCtx.putImageData(img, 0, 0);
  }

  /* ---------- Deshacer / Rehacer ---------- */
  function pushHistory() {
    history = history.slice(0, histIndex + 1);
    history.push(colorCtx.getImageData(0, 0, W, H));
    if (history.length > HIST_MAX) history.shift();
    histIndex = history.length - 1;
    notify();
  }
  function undo() {
    if (histIndex <= 0) return;
    histIndex--;
    colorCtx.putImageData(history[histIndex], 0, 0);
    notify();
  }
  function redo() {
    if (histIndex >= history.length - 1) return;
    histIndex++;
    colorCtx.putImageData(history[histIndex], 0, 0);
    notify();
  }
  function notify() {
    onHistoryChange({
      canUndo: histIndex > 0,
      canRedo: histIndex < history.length - 1,
    });
  }

  return {
    init: init,
    loadDrawing: loadDrawing,
    loadImageFile: loadImageFile,
    setTool: setTool,
    setColor: setColor,
    setSize: setSize,
    undo: undo,
    redo: redo,
  };
})();
