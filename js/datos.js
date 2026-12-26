const WHATSAPP_NUMEROS = [
  { label: "WhatsApp 1", numero: "5358568507", visible: "+53 5856 8507" },
  { label: "WhatsApp 2", numero: "5351979049", visible: "+53 5197 9049" },
  { label: "WhatsApp 3", numero: "5351978894", visible: "+53 5197 8894" }
];
const WHATSAPP = WHATSAPP_NUMEROS[0].numero;
const STORAGE_KEY_CATALOGO = "dndGlowCatalogoLocal";
const STORAGE_KEY_CONFIG = "dndGlowConfigLocal";

const CONFIG_SITIO_DEFAULT = {
  logoPortada: "00Portada.jpg",
  logoCircular: "logo-circular.png",
  favicon: "favicon.png"
};

let configSitio = { ...CONFIG_SITIO_DEFAULT };

let categorias = [
  { id: "ropa", nombre: "Ropa", icono: "👕" },
  { id: "belleza", nombre: "Belleza", icono: "💄" },
  { id: "electrodomesticos", nombre: "Electrodomésticos", icono: "🔌" }
];

let productos = [];
window.categorias = categorias;
window.productos = productos;

function normalizarLista(data, fallback = []) {
  if (!data) return fallback;
  return Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean);
}

function escapeAtributoHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizarConfigSitio(raw) {
  const c = raw && typeof raw === "object" ? raw : {};
  const logoPortada = String(c.logoPortada || CONFIG_SITIO_DEFAULT.logoPortada).trim() || CONFIG_SITIO_DEFAULT.logoPortada;
  const logoCircular = String(c.logoCircular || CONFIG_SITIO_DEFAULT.logoCircular).trim() || CONFIG_SITIO_DEFAULT.logoCircular;
  const favicon = String(c.favicon || CONFIG_SITIO_DEFAULT.favicon).trim() || CONFIG_SITIO_DEFAULT.favicon;
  return { logoPortada, logoCircular, favicon };
}

function aplicarConfigSitio(raw) {
  configSitio = normalizarConfigSitio(raw);

  document.querySelectorAll(".logo-img").forEach((img) => {
    img.src = configSitio.logoPortada;
  });

  document.querySelectorAll(".logo-animado").forEach((img) => {
    img.src = configSitio.logoCircular;
  });

  const modalAvatar = document.getElementById("modal-wa-avatar");
  if (modalAvatar) {
    modalAvatar.src = configSitio.logoPortada;
  }

  const version = encodeURIComponent(configSitio.favicon);
  const linksIcono = document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]');
  if (linksIcono.length) {
    linksIcono.forEach((link) => {
      link.href = `${configSitio.favicon}?v=${version}`;
    });
  } else if (document.head) {
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/png";
    link.href = `${configSitio.favicon}?v=${version}`;
    document.head.appendChild(link);
  }
}

async function cargarConfigSitio() {
  const cacheLocal = localStorage.getItem(STORAGE_KEY_CONFIG);
  if (cacheLocal) {
    try {
      aplicarConfigSitio(JSON.parse(cacheLocal));
    } catch (_) {
      localStorage.removeItem(STORAGE_KEY_CONFIG);
    }
  } else {
    aplicarConfigSitio(CONFIG_SITIO_DEFAULT);
  }

  try {
    const resp = await fetch("data/config.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const cfg = normalizarConfigSitio(await resp.json());
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(cfg));
    aplicarConfigSitio(cfg);
  } catch (_) {
    // Si aún no existe data/config.json o no hay red, mantiene caché o defaults
  }
}

function aplicarCatalogo(data) {
  categorias = normalizarLista(data?.categorias, categorias);
  productos = normalizarLista(data?.productos, []);
  window.categorias = categorias;
  window.productos = productos;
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
      window.categorias = categorias;
      window.productos = productos;
      document.dispatchEvent(new Event("productosListos"));
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  aplicarConfigSitio(configSitio);
});

cargarConfigSitio();
cargarDatos();

function formatearPrecio(p) {
  const monto = Number(p.precio);
  const texto = Number.isFinite(monto) ? monto.toFixed(2) : "0.00";
  return p.moneda === "CUP" ? `$${texto} CUP` : `$${texto} USD`;
}

function obtenerInfoOferta(p) {
  const precio = Number(p?.precio);
  const anterior = Number(p?.precioAnterior);
  if (!Number.isFinite(precio) || !Number.isFinite(anterior) || anterior <= precio) {
    return { enOferta: false, anteriorFmt: "", porcentaje: 0 };
  }
  const moneda = p?.moneda === "CUP" ? "CUP" : "USD";
  return {
    enOferta: true,
    anteriorFmt: `$${anterior.toFixed(2)} ${moneda}`,
    porcentaje: Math.round(((anterior - precio) / anterior) * 100)
  };
}

function construirUrlWhatsApp(numero, mensaje) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

function textoWhatsAppProducto(producto, extra = "") {
  const precioTexto = formatearPrecio(producto);
  return `Hola, me interesa: ${producto.nombre}${extra} (${precioTexto})`;
}

function linkWhatsApp(producto, extra = "") {
  return construirUrlWhatsApp(WHATSAPP, textoWhatsAppProducto(producto, extra));
}

function abrirSelectorWhatsApp(mensaje = "Hola, quiero más información") {
  const existente = document.getElementById("modal-wa-selector");
  if (existente) existente.remove();

  const modal = document.createElement("div");
  modal.id = "modal-wa-selector";
  modal.style.cssText =
    "position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:10050;padding:1rem;";

  const linksHtml = WHATSAPP_NUMEROS.map(
    (w) =>
      `<a href="${construirUrlWhatsApp(w.numero, mensaje)}" target="_blank" rel="noopener" ` +
      `style="display:block;padding:.85rem 1rem;margin:.5rem 0;border-radius:10px;background:#16a34a;color:#fff;text-decoration:none;font-weight:600;text-align:center;">` +
      `💬 ${w.label} (${w.visible})</a>`
  ).join("");

  modal.innerHTML = `
    <div style="background:#fff;color:#111;max-width:360px;width:100%;border-radius:14px;padding:1.25rem;box-shadow:0 12px 30px rgba(0,0,0,.25);">
      <div style="display:flex;align-items:center;gap:.65rem;margin-bottom:.65rem;">
        <img id="modal-wa-avatar" src="${escapeAtributoHTML(configSitio.logoPortada)}" alt="D&amp;D Glow" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid rgba(212,175,55,.45);">
        <div>
          <h3 style="margin:0;font-size:1.05rem;">D&amp;D Glow</h3>
          <p style="margin:0;font-size:.82rem;color:#555;">Elige por cuál WhatsApp consultar:</p>
        </div>
      </div>
      ${linksHtml}
      <button type="button" id="cerrar-modal-wa" style="width:100%;margin-top:.4rem;padding:.65rem;border:1px solid #ddd;border-radius:10px;background:#f5f5f5;cursor:pointer;">Cancelar</button>
    </div>
  `;

  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.id === "cerrar-modal-wa") modal.remove();
  });

  document.body.appendChild(modal);
}

document.addEventListener("click", (e) => {
  const trigger = e.target.closest("[data-wa-mensaje]");
  if (!trigger) return;
  e.preventDefault();
  abrirSelectorWhatsApp(trigger.getAttribute("data-wa-mensaje") || "Hola, quiero más información");
});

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

window.WHATSAPP_NUMEROS = WHATSAPP_NUMEROS;
window.construirUrlWhatsApp = construirUrlWhatsApp;
window.abrirSelectorWhatsApp = abrirSelectorWhatsApp;
