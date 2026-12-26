let intervaloCarruselCatalogo = null;
let categoriaActiva = "todos";
let soloDestacadosActivo = false;
let textoBusqueda = "";
let ordenActivo = "recientes";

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

function obtenerProductosDestacados(lista, limite = 6) {
  const disponibles = (Array.isArray(lista) ? lista : [])
    .filter((p) => p && p.disponible !== false && Number(p.stock) > 0);
  const marcados = disponibles
    .filter((p) => Boolean(p.destacado))
    .sort((a, b) => {
      const oa = Number.isFinite(Number(a.ordenDestacado)) ? Number(a.ordenDestacado) : 9999;
      const ob = Number.isFinite(Number(b.ordenDestacado)) ? Number(b.ordenDestacado) : 9999;
      return oa - ob;
    });
  return (marcados.length ? marcados : disponibles).slice(0, limite);
}

function obtenerCategoriaInicial() {
  const params = new URLSearchParams(window.location.search);
  soloDestacadosActivo = params.get("destacados") === "1";
  return params.get("cat") || "todos";
}

function renderFiltros() {
  const cont = document.getElementById("filtros");
  if (!cont || !Array.isArray(categorias)) return;

  const botones = [
    { slug: "todos", nombre: "Todos" },
    ...categorias.map((c) => ({ slug: c.slug || c.id, nombre: c.nombre }))
  ];

  cont.innerHTML = botones.map((b) => `
    <button
      type="button"
      class="filtro ${!soloDestacadosActivo && categoriaActiva === b.slug ? "activo" : ""}"
      data-cat="${escapeAtributoHTML(b.slug)}"
    >${escapeAtributoHTML(b.nombre)}</button>
  `).join("");
}

function filtrarYOrdenarProductos() {
  if (!Array.isArray(productos)) return [];

  let lista = productos.filter((p) => {
    const catProd = p.categoria || p.categoriaId || "";
    const pasaDestacado = !soloDestacadosActivo || Boolean(p.destacado);
    const pasaCat = categoriaActiva === "todos" || catProd === categoriaActiva;
    const q = textoBusqueda.trim().toLowerCase();
    const badgeTexto = p.badge || p.etiqueta || "";
    const pasaTexto = !q ||
      String(p.nombre || "").toLowerCase().includes(q) ||
      String(p.descripcion || "").toLowerCase().includes(q) ||
      String(badgeTexto).toLowerCase().includes(q);
    return pasaDestacado && pasaCat && pasaTexto;
  });

  if (ordenActivo === "precio-asc") {
    lista.sort((a, b) => Number(a.precio) - Number(b.precio));
  } else if (ordenActivo === "precio-desc") {
    lista.sort((a, b) => Number(b.precio) - Number(a.precio));
  } else if (ordenActivo === "nombre") {
    lista.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
  }

  return lista;
}

function detenerCarruselCatalogo() {
  if (intervaloCarruselCatalogo) {
    clearInterval(intervaloCarruselCatalogo);
    intervaloCarruselCatalogo = null;
  }
}

function iniciarCarruselCatalogo() {
  detenerCarruselCatalogo();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const pistas = Array.from(document.querySelectorAll("[data-carrusel-imgs]")).filter((el) => {
    const total = Number(el.getAttribute("data-total") || 0);
    return total > 1;
  });

  if (!pistas.length) return;

  pistas.forEach((pista) => {
    pista.dataset.indice = "0";
    pista.dataset.pausado = "0";
  });

  intervaloCarruselCatalogo = setInterval(() => {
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

  document.querySelectorAll(".card-producto").forEach((card) => {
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

function renderTarjetaProducto(p) {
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
}

function renderDestacados() {
  const cont = document.getElementById("destacados");
  if (!cont || !Array.isArray(productos)) return;

  const lista = obtenerProductosDestacados(productos, 6);
  if (!lista.length) return;
  cont.innerHTML = lista.map(renderTarjetaProducto).join("");
}

function renderCatalogo() {
  const cont = document.getElementById("catalogo");
  const contador = document.getElementById("contador-resultados");
  if (!cont) return;

  const lista = filtrarYOrdenarProductos();

  if (contador) {
    contador.textContent = `${lista.length} producto${lista.length === 1 ? "" : "s"} encontrado${lista.length === 1 ? "" : "s"}`;
  }

  if (!lista.length) {
    detenerCarruselCatalogo();
    cont.innerHTML = `<p class="sin-resultados">No encontramos productos con ese filtro.</p>`;
    return;
  }

  cont.innerHTML = lista.map(renderTarjetaProducto).join("");
  iniciarCarruselCatalogo();
}

function pintarCatalogo() {
  renderFiltros();
  renderCatalogo();
  renderDestacados();
}

document.addEventListener("DOMContentLoaded", () => {
  categoriaActiva = obtenerCategoriaInicial();
  pintarCatalogo();

  const filtrosEl = document.getElementById("filtros");
  if (filtrosEl) {
    filtrosEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filtro");
      if (!btn) return;
      soloDestacadosActivo = false;
      categoriaActiva = btn.dataset.cat || "todos";
      pintarCatalogo();
    });
  }

  const buscador = document.getElementById("buscador");
  if (buscador) {
    buscador.addEventListener("input", (e) => {
      textoBusqueda = e.target.value || "";
      renderCatalogo();
    });
  }

  const selectorOrden = document.getElementById("orden");
  if (selectorOrden) {
    selectorOrden.addEventListener("change", (e) => {
      ordenActivo = e.target.value || "recientes";
      renderCatalogo();
    });
  }
});

document.addEventListener("productosListos", pintarCatalogo);
window.addEventListener("beforeunload", detenerCarruselCatalogo);
