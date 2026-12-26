let intervaloCarruselInicio = null;
let ultimoHashInicio = "";

function normalizarBadgeGS(badge) {
  if (!badge) return "";
  return String(badge)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function obtenerImagenesProducto(p) {
  const lista = [];
  const pushSrc = (src) => {
    const s = String(src || "").trim();
    if (s && !lista.includes(s)) lista.push(s);
  };

  if (Array.isArray(p?.imgs)) p.imgs.forEach(pushSrc);
  if (Array.isArray(p?.imagenes)) p.imagenes.forEach(pushSrc);

  if (p?.fotosPorColor && typeof p.fotosPorColor === "object") {
    Object.values(p.fotosPorColor).forEach((arr) => {
      if (Array.isArray(arr)) arr.forEach(pushSrc);
      else pushSrc(arr);
    });
  }

  pushSrc(p?.imagen || p?.foto || p?.img);
  return lista;
}

function obtenerImagenProducto(p) {
  const imgs = obtenerImagenesProducto(p);
  return imgs[0] || "";
}

function obtenerOfertaLocal(p) {
  if (typeof obtenerInfoOferta === "function") {
    return obtenerInfoOferta(p);
  }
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

function detenerCarruselInicio() {
  if (intervaloCarruselInicio) {
    clearInterval(intervaloCarruselInicio);
    intervaloCarruselInicio = null;
  }
}

function iniciarCarruselInicio(cont) {
  detenerCarruselInicio();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const pistas = Array.from(cont.querySelectorAll("[data-carrusel-imgs]")).filter((el) => {
    const total = Number(el.getAttribute("data-total") || 0);
    return total > 1;
  });

  if (!pistas.length) return;

  pistas.forEach((pista) => {
    pista.dataset.indice = "0";
    pista.dataset.pausado = "0";
  });

  intervaloCarruselInicio = setInterval(() => {
    pistas.forEach((pista) => {
      if (pista.dataset.pausado === "1") return;
      const total = Number(pista.getAttribute("data-total") || 0);
      if (total <= 1) return;

      const actual = Number(pista.dataset.indice || 0);
      const siguiente = (actual + 1) % total;
      pista.dataset.indice = String(siguiente);
      pista.style.transform = `translateX(-${siguiente * 100}%)`;
    });
  }, 3000);

  cont.querySelectorAll(".card-producto").forEach((card) => {
    const pista = card.querySelector("[data-carrusel-imgs]");
    if (!pista) return;

    const pausar = () => { pista.dataset.pausado = "1"; };
    const reanudar = () => { pista.dataset.pausado = "0"; };

    card.addEventListener("pointerenter", pausar);
    card.addEventListener("pointerleave", reanudar);
    card.addEventListener("touchstart", pausar, { passive: true });
    card.addEventListener("touchend", reanudar, { passive: true });
  });
}

function renderDestacados() {
  const cont = document.getElementById("destacados");
  if (!cont || !Array.isArray(productos)) return;

  const marcados = productos
    .filter((p) => p && Boolean(p.destacado))
    .sort((a, b) => {
      const oa = Number.isFinite(Number(a.ordenDestacado)) ? Number(a.ordenDestacado) : 9999;
      const ob = Number.isFinite(Number(b.ordenDestacado)) ? Number(b.ordenDestacado) : 9999;
      return oa - ob;
    });

  const disponibles = productos.filter(
    (p) => p && p.disponible !== false && Number(p.stock) > 0
  );
  const base = (marcados.length ? marcados : disponibles).slice(0, 6);

  if (!base.length) {
    detenerCarruselInicio();
    cont.innerHTML = `<p class="sin-resultados">Pronto añadiremos productos destacados.</p>`;
    return;
  }

  cont.innerHTML = base.map((p) => {
    const badgeTexto = p.badge || p.etiqueta || "";
    const badgeSlug = normalizarBadgeGS(badgeTexto);
    const imgs = obtenerImagenesProducto(p);
    const oferta = obtenerOfertaLocal(p);
    const msgWA = typeof textoWhatsAppProducto === "function"
      ? textoWhatsAppProducto(p)
      : `Hola, me interesa: ${p.nombre}`;

    let mediaHtml = `<div class="sin-foto">Sin imagen</div>`;
    if (imgs.length === 1) {
      mediaHtml = `<img src="${escapeAtributoHTML(imgs[0])}" alt="${escapeAtributoHTML(p.nombre)}" loading="lazy">`;
    } else if (imgs.length > 1) {
      const slides = imgs
        .map((src, idx) => `<img src="${escapeAtributoHTML(src)}" alt="${escapeAtributoHTML(p.nombre)} (${idx + 1})" loading="lazy" style="min-width:100%;width:100%;height:100%;object-fit:cover;flex-shrink:0;">`)
        .join("");
      mediaHtml = `
        <div class="carrusel-tarjeta" style="overflow:hidden;width:100%;">
          <div data-carrusel-imgs data-total="${imgs.length}" style="display:flex;transition:transform .45s ease;transform:translateX(0%);">
            ${slides}
          </div>
        </div>
      `;
    }

    return `
      <article class="card-producto" data-producto-id="${escapeAtributoHTML(p.id)}">
        <a href="producto.html?id=${encodeURIComponent(p.id)}">
          ${oferta.enOferta ? `<span class="badge-oferta">-${oferta.porcentaje}%</span>` : ""}
          ${badgeTexto ? `<span class="etiqueta ${escapeAtributoHTML(badgeSlug)}">${escapeAtributoHTML(badgeTexto)}</span>` : ""}
          ${mediaHtml}
        </a>
        <h3><a href="producto.html?id=${encodeURIComponent(p.id)}">${escapeAtributoHTML(p.nombre)}</a></h3>
        <p class="precio">
          ${escapeAtributoHTML(formatearPrecio(p))}
          ${oferta.enOferta ? `<del class="precio-anterior">${escapeAtributoHTML(oferta.anteriorFmt)}</del>` : ""}
        </p>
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

  iniciarCarruselInicio(cont);
}

function pintarInicio() {
  const hashActual = JSON.stringify({
    cats: Array.isArray(categorias) ? categorias.map((c) => [c.id, c.nombre, c.icono]) : [],
    prods: Array.isArray(productos)
      ? productos.map((p) => [
          p.id,
          p.nombre,
          p.precio,
          p.precioAnterior,
          p.moneda,
          p.stock,
          p.disponible,
          p.destacado,
          p.ordenDestacado,
          p.imgs
        ])
      : []
  });

  if (hashActual === ultimoHashInicio && document.getElementById("destacados")?.children.length) {
    return;
  }
  ultimoHashInicio = hashActual;

  renderCategorias();
  renderDestacados();
}

document.addEventListener("DOMContentLoaded", pintarInicio);
document.addEventListener("productosListos", pintarInicio);
window.addEventListener("beforeunload", detenerCarruselInicio);
