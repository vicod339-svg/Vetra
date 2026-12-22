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

function renderCategorias() {
  const cont = document.getElementById("categorias");
  if (!cont || !Array.isArray(CATEGORIAS)) return;

  cont.innerHTML = CATEGORIAS.map((cat) => `
    <a href="productos.html?cat=${encodeURIComponent(cat.slug)}" class="tarjeta-categoria">
      <div class="icono">${cat.icono || "✨"}</div>
      <h3>${escapeAtributoHTML(cat.nombre)}</h3>
      <p>${escapeAtributoHTML(cat.descripcion || "")}</p>
    </a>
  `).join("");
}

function renderDestacados() {
  const cont = document.getElementById("destacados");
  if (!cont || !Array.isArray(PRODUCTOS)) return;

  const destacados = PRODUCTOS.filter((p) => p.destacado).slice(0, 6);
  const favoritos = typeof obtenerFavoritos === "function" ? obtenerFavoritos() : [];

  cont.innerHTML = destacados.map((p) => {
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
  renderCategorias();
  renderDestacados();

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-favorito");
    if (!btn || typeof toggleFavorito !== "function") return;
    const id = parseInt(btn.dataset.id, 10);
    if (!Number.isFinite(id)) return;
    toggleFavorito(id);
    renderDestacados();
  });
});
