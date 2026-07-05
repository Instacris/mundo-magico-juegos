/* ============================================================
   data.js — Categorías y dibujos del juego de coloreo.

   Cada dibujo es un SVG de "line-art": SÓLO líneas negras sobre
   fondo blanco. Los espacios cerrados entre las líneas son las
   zonas que el niño podrá rellenar con el bote de pintura.

   Para AÑADIR un dibujo nuevo: copia un objeto { id, name, svg }
   dentro de la categoría y dibuja sus líneas con la función art().
   Consejo: que cada zona quede bien cerrada por las líneas.
   ============================================================ */

// Envuelve las líneas con el estilo común (siempre negras).
function art(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <g fill="none" stroke="#1a1a1a" stroke-width="2.2"
       stroke-linejoin="round" stroke-linecap="round">${inner}</g>
  </svg>`;
}

const CATEGORIES = [
  { id: "dinos",    name: "Dinosaurios",        color: "#c7e9c0" },
  { id: "animales", name: "Animales",           color: "#cfe8f3" },
  { id: "frutas",   name: "Frutas",             color: "#fde2c4" },
  { id: "hogar",    name: "Objetos del hogar",  color: "#e7dcf3" },
];

const DRAWINGS = {
  // -------------------- DINOSAURIOS --------------------
  dinos: [
    {
      id: "bronto",
      name: "Cuello largo",
      svg: art(`
        <path d="M14 70 C11 60 22 57 28 60 C30 49 46 47 53 54 C55 40 61 30 64 22
                 C66 15 75 15 77 23 C79 30 72 35 70 41 C68 50 60 57 57 63
                 C55 69 38 71 29 68 C23 72 17 74 14 70 Z"/>
        <path d="M28 67 H36 V80 H28 Z"/>
        <path d="M44 67 H52 V80 H44 Z"/>
        <circle cx="71" cy="27" r="2.2" fill="#1a1a1a" stroke="none"/>
      `),
    },
    {
      id: "stego",
      name: "Con placas",
      svg: art(`
        <path d="M14 64 C12 56 22 55 28 57 C32 50 40 49 46 52 C56 50 70 51 78 57
                 C84 56 88 60 84 65 C80 69 72 68 67 66 C58 70 40 70 31 67
                 C25 69 17 69 14 64 Z"/>
        <path d="M34 53 L39 41 L44 53 Z"/>
        <path d="M46 51 L51 38 L56 51 Z"/>
        <path d="M58 53 L63 42 L68 53 Z"/>
        <path d="M30 66 H37 V78 H30 Z"/>
        <path d="M58 66 H65 V78 H58 Z"/>
        <circle cx="20" cy="60" r="2" fill="#1a1a1a" stroke="none"/>
      `),
    },
  ],

  // -------------------- ANIMALES --------------------
  animales: [
    // EJEMPLO de lámina realista por archivo (descomenta al poner el archivo
    // en la carpeta "dibujos/"). Ver dibujos/COMO-AGREGAR-DIBUJOS.txt
    // { id: "leon", name: "León", src: "dibujos/leon.png" },
    {
      id: "pez",
      name: "Pececito",
      svg: art(`
        <ellipse cx="46" cy="52" rx="26" ry="18"/>
        <path d="M66 52 L92 38 L92 66 Z"/>
        <path d="M40 34 L47 24 L54 34 Z"/>
        <path d="M28 70 L34 80 L42 72"/>
        <circle cx="34" cy="46" r="3" fill="#1a1a1a" stroke="none"/>
        <path d="M22 58 q6 4 12 0"/>
      `),
    },
    {
      id: "gato",
      name: "Gatito",
      svg: art(`
        <circle cx="50" cy="56" r="28"/>
        <path d="M30 38 L24 16 L46 30 Z"/>
        <path d="M70 38 L76 16 L54 30 Z"/>
        <circle cx="40" cy="52" r="3" fill="#1a1a1a" stroke="none"/>
        <circle cx="60" cy="52" r="3" fill="#1a1a1a" stroke="none"/>
        <path d="M50 60 L46 65 L54 65 Z" fill="#1a1a1a" stroke="none"/>
        <path d="M50 65 V70"/>
        <path d="M50 70 q-5 4 -9 1"/>
        <path d="M50 70 q5 4 9 1"/>
        <path d="M30 58 H14"/><path d="M30 63 H16"/>
        <path d="M70 58 H86"/><path d="M70 63 H84"/>
      `),
    },
  ],

  // -------------------- FRUTAS --------------------
  frutas: [
    {
      id: "manzana",
      name: "Manzana",
      svg: art(`
        <path d="M50 34 C36 22 16 30 18 54 C20 78 40 90 50 84 C60 90 80 78 82 54
                 C84 30 64 22 50 34 Z"/>
        <path d="M50 34 C49 26 47 22 44 17"/>
        <path d="M52 24 C60 16 74 18 72 28 C64 34 54 32 52 24 Z"/>
      `),
    },
    {
      id: "naranja",
      name: "Naranja",
      svg: art(`
        <circle cx="50" cy="54" r="30"/>
        <path d="M50 54 L50 24"/>
        <path d="M50 54 L76 39"/>
        <path d="M50 54 L76 69"/>
        <path d="M50 54 L50 84"/>
        <path d="M50 54 L24 69"/>
        <path d="M50 54 L24 39"/>
        <path d="M50 24 C54 16 64 16 62 23 C56 27 50 24 50 24 Z"/>
      `),
    },
  ],

  // -------------------- OBJETOS DEL HOGAR --------------------
  hogar: [
    {
      id: "casa",
      name: "Casita",
      svg: art(`
        <path d="M22 50 L50 26 L78 50 Z"/>
        <path d="M28 50 H72 V84 H28 Z"/>
        <path d="M44 84 V64 H56 V84"/>
        <path d="M34 58 H44 V68 H34 Z"/>
        <path d="M56 58 H66 V68 H56 Z"/>
      `),
    },
    {
      id: "taza",
      name: "Taza",
      svg: art(`
        <path d="M30 34 H64 V72 C64 78 58 80 47 80 C36 80 30 78 30 72 Z"/>
        <path d="M64 44 C80 44 80 64 64 64"/>
        <path d="M40 24 C38 20 42 18 40 14"/>
        <path d="M52 24 C50 20 54 18 52 14"/>
      `),
    },
  ],
};

// Colores de la paleta (suaves + algunos vivos). Las líneas NO se
// tocan: esto es sólo para rellenar las zonas.
const PALETTE = [
  "#ff9aa2", "#ffb7b2", "#ffd97d", "#fff3b0",
  "#b5ead7", "#9be0c8", "#a0d8ef", "#a7c9ec",
  "#c3aed6", "#e2c2e9", "#ffd6a5", "#d4a373",
  "#ffffff", "#9a9a9a", "#5a5a5a",
];
