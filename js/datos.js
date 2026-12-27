const WHATSAPP_NUMEROS = [
  { label: "WhatsApp 1", numero: "5358568507", visible: "+53 5856 8507" },
  { label: "WhatsApp 2", numero: "5351979049", visible: "+53 5197 9049" },
  { label: "WhatsApp 3", numero: "5351978894", visible: "+53 5197 8894" }
];
const WHATSAPP = WHATSAPP_NUMEROS[0].numero;
const STORAGE_KEY_CATALOGO = "dndGlowCatalogoLocal";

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

/**
 * Devuelve el arreglo limpio de fotos de un producto, ordenado de forma que
 * la foto principal elegida quede en la posición 0 (para carrusel y galería).
 * Soporta:
 * - p.imgs / p.imagenes / p.imagen / p.foto / p.img
 * - p.fotoPrincipal / p.imagenPrincipal / p.portada (índice numérico o URL)
 * - p.principalIndex / p.indicePrincipal
 */
function normalizarImagenesProducto(p) {
  if (!p || typeof p !== "object") return [];

  const candidatos = [];
  const pushSrc = (val) => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach(pushSrc);
      return;
    }
    if (typeof val === "object") {
      const src = val.url || val.src || val.imagen || val.img || "";
      if (src) candidatos.push(String(src).trim());
      return;
    }
    const str = String(val).trim();
    if (str) candidatos.push(str);
  };

  pushSrc(p.imgs);
  pushSrc(p.imagenes);
  pushSrc(p.imagen);
  pushSrc(p.foto);
  pushSrc(p.img);

  // Deduplicar conservando orden
  const unicas = [];
  const vistas = new Set();
  for (const src of candidatos) {
    if (!vistas.has(src)) {
      vistas.add(src);
      unicas.push(src);
    }
  }

  if (!unicas.length) return [];

  const portadaRef =
    p.fotoPrincipal ??
    p.imagenPrincipal ??
    p.portada ??
    p.principalIndex ??
    p.indicePrincipal ??
    null;

  let indicePrincipal = 0;

  if (typeof portadaRef === "number" && Number.isInteger(portadaRef)) {
    if (portadaRef >= 0 && portadaRef < unicas.length) {
      indicePrincipal = portadaRef;
    }
  } else if (typeof portadaRef === "string" && portadaRef.trim() !== "") {
    const limpio = portadaRef.trim();
    const asNum = Number(limpio);
    if (/^\d+$/.test(limpio) && asNum >= 0 && asNum < unicas.length) {
      indicePrincipal = asNum;
    } else {
      const idxExacto = unicas.indexOf(limpio);
      if (idxExacto !== -1) {
        indicePrincipal = idxExacto;
      } else {
        unicas.unshift(limpio);
        indicePrincipal = 0;
      }
    }
  }

  if (indicePrincipal > 0) {
    const [elegida] = unicas.splice(indicePrincipal, 1);
    unicas.unshift(elegida);
  }

  return unicas;
}

function normalizarProducto(p) {
  if (!p || typeof p !== "object") return p;
  const imgsNormalizadas = normalizarImagenesProducto(p);
  return {
    ...p,
    imgs: imgsNormalizadas,
    imagen: imgsNormalizadas[0] || p.imagen || ""
  };
}

function aplicarCatalogo(data) {
  categorias = normalizarLista(data?.categorias, categorias);
  productos = normalizarLista(data?.productos, []).map(normalizarProducto);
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

function escapeAtributoHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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
        <img src="00Portada.jpg" alt="D&amp;D Glow" style="width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid rgba(212,175,55,.45);">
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
