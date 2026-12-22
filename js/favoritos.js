function normalizarBadgeGS(badge) {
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
  if (!cont || !Array.isArray(productos)) return;

  const favoritos = obtenerFavoritos();
  const items = productos.filter((p) => favoritos.includes(p.id));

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
    const badgeTexto = p.badge || p.etiqueta || "";
    const badgeSlug = normalizarBadgeGS(badgeTexto);
    const imgSrc = p.imagen || (Array.isArray(p.imagenes) ? p.imagenes[0] : "00Portada.jpg");

    return `
      <article class="card-producto">
        <a href="producto.html?id=${encodeURIComponent(p.id)}">
          ${badgeTexto ? `<span class="etiqueta ${badgeSlug}">${escapeAtributoHTML(badgeTexto)}</span>` : ""}
          <img src="${escapeAtributoHTML(imgSrc)}" alt="${escapeAtributoHTML(p.nombre)}" loading="lazy">
        </a>
        <button
          type="button"
          class="btn-favorito activo"
          data-id="${escapeAtributoHTML(p.id)}"
          aria-label="Quitar de favoritos"
        >❤️</button>
        <h3><a href="producto.html?id=${encodeURIComponent(p.id)}">${escapeAtributoHTML(p.nombre)}</a></h3>
        <p class="precio">${escapeAtributoHTML(formatearPrecio(p))}</p>
        <p class="estado ${claseStock(p)}">${escapeAtributoHTML(textoStock(p))}</p>
        <a
          href="${escapeAtributoHTML(linkWhatsApp(p))}"
          target="_blank"
          rel="noopener"
          class="btn-wa"
        >💬 Consultar por WhatsApp</a>
      </article>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", renderFavoritos);
document.addEventListener("productosListos", renderFavoritos);

document.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-favorito");
  if (!btn || !btn.closest("#lista-favoritos")) return;
  const id = btn.dataset.id;
  const numId = Number(id);
  toggleFavorito(Number.isFinite(numId) && String(numId) === String(id) ? numId : id);
  renderFavoritos();
});
