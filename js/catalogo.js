function escapeAtributoHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizarBadge(badge) {
  if (!badge) return "";
  return String(badge)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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
  if (!cont || !Array.isArray(CATEGORIAS)) return;

  const botones = [
    { slug: "todos", nombre: "Todos" },
    ...CATEGORIAS.map((c) => ({ slug: c.slug, nombre: c.nombre }))
  ];

  cont.innerHTML = botones.map((b) => `
    <button
      type="button"
      class="filtro-btn ${categoriaActiva === b.slug ? "activo" : ""}"
      data-cat="${escapeAtributoHTML(b.slug)}"
    >${escapeAtributoHTML(b.nombre)}</button>
  `).join("");
}

function filtrarYOrdenarProductos() {
  if (!Array.isArray(PRODUCTOS)) return [];

  let lista = PRODUCTOS.filter((p) => {
    const pasaCat = categoriaActiva === "todos" || p.categoria === categoriaActiva;
    const q = textoBusqueda.trim().toLowerCase();
    const pasaTexto = !q ||
      String(p.nombre || "").toLowerCase().includes(q) ||
      String(p.descripcion || "").toLowerCase().includes(q) ||
      String(p.badge || "").toLowerCase().includes(q);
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
  const favoritos = typeof obtenerFavoritos === "function" ? obtenerFavoritos() : [];

  if (contador) {
    contador.textContent = `${lista.length} producto${lista.length === 1 ? "" : "s"} encontrado${lista.length === 1 ? "" : "s"}`;
  }

  if (!lista.length) {
    cont.innerHTML = `<p class="sin-resultados">No encontramos productos con ese filtro.</p>`;
    return;
  }

  cont.innerHTML = lista.map((p) => {
    const esFav = favoritos.includes(p.id);
    const badgeSlug = normalizarBadge(p.badge);
    const precioTexto = typeof formatearPrecio === "function"
      ? formatearPrecio(p.precio, p.moneda)
      : `$${p.precio} ${p.moneda || ""}`;
    const mensajeWA = encodeURIComponent(
      `Hola, me interesa el producto "${p.nombre}" (${precioTexto}) de Glow & Style.`
    );

    return `
      <article class="card-producto">
        <div class="card-img-wrap">
          ${p.badge ? `<span class="etiqueta ${badgeSlug}">${escapeAtributoHTML(p.badge)}</span>` : ""}
          <button
            type="button"
            class="btn-favorito ${esFav ? "activo" : ""}"
            data-id="${p.id}"
            aria-label="${esFav ? "Quitar de favoritos" : "Agregar a favoritos"}"
          >${esFav ? "❤️" : "🤍"}</button>
          <a href="producto.html?id=${p.id}">
            <img src="${escapeAtributoHTML(p.imagen)}" alt="${escapeAtributoHTML(p.nombre)}" loading="lazy">
          </a>
        </div>
        <div class="card-cuerpo">
          <h3><a href="producto.html?id=${p.id}">${escapeAtributoHTML(p.nombre)}</a></h3>
          <p class="precio">${escapeAtributoHTML(precioTexto)}</p>
          <p class="estado ${p.disponible === false ? "agotado" : "disponible"}">
            ${p.disponible === false ? "❌ Agotado" : "✅ Disponible"}
          </p>
          <a
            href="https://wa.me/5358568507?text=${mensajeWA}"
            target="_blank"
            rel="noopener"
            class="btn-wa"
          >💬 Consultar por WhatsApp</a>
        </div>
      </article>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", () => {
  categoriaActiva = obtenerCategoriaInicial();
  renderFiltros();
  renderCatalogo();

  const filtrosEl = document.getElementById("filtros");
  if (filtrosEl) {
    filtrosEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".filtro-btn");
      if (!btn) return;
      categoriaActiva = btn.dataset.cat || "todos";
      renderFiltros();
      renderCatalogo();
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
    if (!btn || typeof toggleFavorito !== "function") return;
    const id = parseInt(btn.dataset.id, 10);
    if (!Number.isFinite(id)) return;
    toggleFavorito(id);
    renderCatalogo();
  });
});
