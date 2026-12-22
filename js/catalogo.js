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

let categoriaActiva = "todos";
let textoBusqueda = "";
let ordenActivo = "recientes";

function obtenerCategoriaInicial() {
  const params = new URLSearchParams(window.location.search);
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
      class="filtro ${categoriaActiva === b.slug ? "activo" : ""}"
      data-cat="${escapeAtributoHTML(b.slug)}"
    >${escapeAtributoHTML(b.nombre)}</button>
  `).join("");
}

function filtrarYOrdenarProductos() {
  if (!Array.isArray(productos)) return [];

  let lista = productos.filter((p) => {
    const catProd = p.categoria || p.categoriaId || "";
    const pasaCat = categoriaActiva === "todos" || catProd === categoriaActiva;
    const q = textoBusqueda.trim().toLowerCase();
    const badgeTexto = p.badge || p.etiqueta || "";
    const pasaTexto = !q ||
      String(p.nombre || "").toLowerCase().includes(q) ||
      String(p.descripcion || "").toLowerCase().includes(q) ||
      String(badgeTexto).toLowerCase().includes(q);
    return pasaCat && pasaTexto;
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

function renderCatalogo() {
  const cont = document.getElementById("catalogo");
  const contador = document.getElementById("contador-resultados");
  if (!cont) return;

  const lista = filtrarYOrdenarProductos();
  const favoritos = obtenerFavoritos();

  if (contador) {
    contador.textContent = `${lista.length} producto${lista.length === 1 ? "" : "s"} encontrado${lista.length === 1 ? "" : "s"}`;
  }

  if (!lista.length) {
    cont.innerHTML = `<p class="sin-resultados">No encontramos productos con ese filtro.</p>`;
    return;
  }

  cont.innerHTML = lista.map((p) => {
    const esFav = favoritos.includes(p.id);
    const badgeTexto = p.badge || p.etiqueta || "";
    const badgeSlug = normalizarBadgeGS(badgeTexto);
    const imgSrc = obtenerImagenProducto(p);
    const msgWA = typeof textoWhatsAppProducto === "function"
      ? textoWhatsAppProducto(p)
      : `Hola, me interesa: ${p.nombre}`;

    return `
      <article class="card-producto">
        <a href="producto.html?id=${encodeURIComponent(p.id)}">
          ${badgeTexto ? `<span class="etiqueta ${badgeSlug}">${escapeAtributoHTML(badgeTexto)}</span>` : ""}
          ${imgSrc ? `<img src="${escapeAtributoHTML(imgSrc)}" alt="${escapeAtributoHTML(p.nombre)}" loading="lazy">` : `<div class="sin-foto">Sin imagen</div>`}
        </a>
        <button
          type="button"
          class="btn-favorito ${esFav ? "activo" : ""}"
          data-id="${escapeAtributoHTML(p.id)}"
          aria-label="${esFav ? "Quitar de favoritos" : "Agregar a favoritos"}"
        >${esFav ? "❤️" : "🤍"}</button>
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

function pintarCatalogo() {
  renderFiltros();
  renderCatalogo();
}

document.addEventListener("DOMContentLoaded", () => {
  categoriaActiva = obtenerCategoriaInicial();
  pintarCatalogo();

  const filtrosEl = document.getElementById("filtros");
  if (filtrosEl) {
    filtrosEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filtro");
      if (!btn) return;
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

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-favorito");
    if (!btn || !btn.closest("#catalogo")) return;
    const id = btn.dataset.id;
    const numId = Number(id);
    toggleFavorito(Number.isFinite(numId) && String(numId) === String(id) ? numId : id);
    renderCatalogo();
  });
});

document.addEventListener("productosListos", pintarCatalogo);
