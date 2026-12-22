const WHATSAPP = "5354525901";
const STORAGE_KEY_CATALOGO = "vetraCatalogoLocal";

let categorias = [
  { id: "ropa", nombre: "Ropa", icono: "👕" },
  { id: "belleza", nombre: "Belleza", icono: "💄" },
  { id: "electrodomesticos", nombre: "Electrodomésticos", icono: "🔌" }
];

let productos = [];

function normalizarLista(data, fallback = []) {
  if (!data) return fallback;
  return Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean);
}

function aplicarCatalogo(data) {
  categorias = normalizarLista(data?.categorias, categorias);
  productos = normalizarLista(data?.productos, []);
  document.dispatchEvent(new Event("productosListos"));
}

async function cargarDatos() {
  const cacheLocal = localStorage.getItem(STORAGE_KEY_CATALOGO);
  if (cacheLocal) {
    try {
      aplicarCatalogo(JSON.parse(cacheLocal));
    } catch (_) {
      localStorage.removeItem(STORAGE_KEY_CATALOGO);
    }
  }

  try {
    const resp = await fetch("data/catalogo.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    localStorage.setItem(STORAGE_KEY_CATALOGO, JSON.stringify(data));
    aplicarCatalogo(data);
  } catch (err) {
    console.error("No se pudo cargar data/catalogo.json:", err);
    if (!cacheLocal) {
      document.dispatchEvent(new Event("productosListos"));
    }
  }
}

cargarDatos();

function formatearPrecio(p) {
  const monto = Number(p.precio);
  const texto = Number.isFinite(monto) ? monto.toFixed(2) : "0.00";
  return p.moneda === "CUP" ? `$${texto} CUP` : `$${texto} USD`;
}

function linkWhatsApp(producto, extra = "") {
  const precioTexto = formatearPrecio(producto);
  const msg = `Hola, me interesa: ${producto.nombre}${extra} (${precioTexto})`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
}

function textoStock(p) {
  if (!p.disponible || p.stock === 0) return "❌ Agotado";
  if (p.stock <= 5) return `🔥 ¡Solo quedan ${p.stock}!`;
  return "✅ Disponible";
}

function claseStock(p) {
  if (!p.disponible || p.stock === 0) return "agotado";
  if (p.stock <= 5) return "poco-stock";
  return "disponible";
}

function obtenerFavoritos() {
  const guardados = localStorage.getItem("favoritos");
  return guardados ? JSON.parse(guardados) : [];
}
function guardarFavoritos(lista) {
  localStorage.setItem("favoritos", JSON.stringify(lista));
}
function toggleFavorito(id) {
  let favs = obtenerFavoritos();
  if (favs.includes(id)) favs = favs.filter((favId) => favId !== id);
  else favs.push(id);
  guardarFavoritos(favs);
}
