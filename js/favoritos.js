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

function renderFavoritos() {
  const cont = document.getElementById("lista-favoritos");
  if (!cont || !Array.isArray(PRODUCTOS)) return;

  const favoritos = typeof obtenerFavoritos === "function" ? obtenerFavoritos() : [];
  const items = PRODUCTOS.filter((p) => favoritos.includes(p.id));

  if (!items.length) {
    cont.innerHTML = `
      <div class="vacio-favoritos">
        <p>Aún no tienes productos guardados en favoritos.</p>
        <a href="productos.html" class="btn">Explorar catálogo</a>
      </div>
    `;
    return;
  }

  cont.innerHTML = items.map((p) => {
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
            class="btn-favorito activo"
            data-id="${p.id}"
            aria-label="Quitar de favoritos"
          >❤️</button>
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
  renderFavoritos();

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-favorito");
    if (!btn || typeof toggleFavorito !== "function") return;
    const id = parseInt(btn.dataset.id, 10);
    if (!Number.isFinite(id)) return;
    toggleFavorito(id);
    renderFavoritos();
  });
});
