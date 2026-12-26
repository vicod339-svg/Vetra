function normalizarBadgeGS(badge) {
  if (!badge) return "";
  return String(badge)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function obtenerImagenProducto(p) {
  if (Array.isArray(p?.imgs) && p.imgs.length && p.imgs[0]) return p.imgs[0];
  if (Array.isArray(p?.imagenes) && p.imagenes.length && p.imagenes[0]) return p.imagenes[0];
  return p?.imagen || p?.foto || p?.img || "";
}

function renderCategorias() {
  const cont = document.getElementById("categorias");
  if (!cont || !Array.isArray(categorias)) return;

  cont.innerHTML = categorias.map((cat) => {
    const slug = cat.slug || cat.id || "";
    return `
      <a href="productos.html?cat=${encodeURIComponent(slug)}" class="card-categoria">
        <span>${escapeAtributoHTML(cat.icono || "✨")}</span>
        <h3>${escapeAtributoHTML(cat.nombre)}</h3>
      </a>
    `;
  }).join("");
}

function renderDestacados() {
  const cont = document.getElementById("destacados");
  if (!cont || !Array.isArray(productos)) return;

  const marcados = productos.filter((p) => p && Boolean(p.destacado));
  const disponibles = productos.filter(
    (p) => p && p.disponible !== false && Number(p.stock) > 0
  );
  const base = (marcados.length ? marcados : disponibles).slice(0, 6);

  if (!base.length) {
    cont.innerHTML = `<p class="sin-resultados">Pronto añadiremos productos destacados.</p>`;
    return;
  }

  cont.innerHTML = base.map((p) => {
    const badgeTexto = p.badge || p.etiqueta || "";
    const badgeSlug = normalizarBadgeGS(badgeTexto);
    const imgSrc = obtenerImagenProducto(p);
    const msgWA = typeof textoWhatsAppProducto === "function"
      ? textoWhatsAppProducto(p)
      : `Hola, me interesa: ${p.nombre}`;

    return `
      <article class="card-producto" data-producto-id="${escapeAtributoHTML(p.id)}">
        <a href="producto.html?id=${encodeURIComponent(p.id)}">
          ${badgeTexto ? `<span class="etiqueta ${escapeAtributoHTML(badgeSlug)}">${escapeAtributoHTML(badgeTexto)}</span>` : ""}
          ${imgSrc ? `<img src="${escapeAtributoHTML(imgSrc)}" alt="${escapeAtributoHTML(p.nombre)}" loading="lazy">` : `<div class="sin-foto">Sin imagen</div>`}
        </a>
        <h3><a href="producto.html?id=${encodeURIComponent(p.id)}">${escapeAtributoHTML(p.nombre)}</a></h3>
        <p class="precio">${escapeAtributoHTML(formatearPrecio(p))}</p>
        <p class="estado ${claseStock(p)}">${escapeAtributoHTML(textoStock(p))}</p>
        <a
          href="${escapeAtributoHTML(linkWhatsApp(p))}"
          data-wa-mensaje="${escapeAtributoHTML(msgWA)}"
          target="_blank"
          rel="noopener"
          class="btn-wa"
        >💬 Consultar por WhatsApp</a>
      </article>
    `;
  }).join("");
}

function pintarInicio() {
  renderCategorias();
  renderDestacados();
}

document.addEventListener("DOMContentLoaded", pintarInicio);
document.addEventListener("productosListos", pintarInicio);
