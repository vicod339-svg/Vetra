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
  if (typeof normalizarImagenesProducto === "function") {
    const imgs = normalizarImagenesProducto(p);
    if (imgs.length) return imgs;
  }
  const lista = [];
  const pushSrc = (val) => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach(pushSrc);
      return;
    }
    const str = String(val).trim();
    if (str && !lista.includes(str)) lista.push(str);
  };
  pushSrc(p?.imgs);
  pushSrc(p?.imagenes);
  pushSrc(p?.imagen);
  pushSrc(p?.foto);
  pushSrc(p?.img);
  return lista;
}

function obtenerImagenProducto(p) {
  const imgs = obtenerImagenesProducto(p);
  return imgs[0] || "";
}

let intervalosDestacados = [];
let mapaDestacados = new Map();

function limpiarCarruselDestacados() {
  intervalosDestacados.forEach((id) => clearInterval(id));
  intervalosDestacados = [];
}

function iniciarCarruselDestacados(cont) {
  limpiarCarruselDestacados();
  if (!cont || document.hidden) return;

  const tarjetas = cont.querySelectorAll(".card-producto[data-producto-id]");
  tarjetas.forEach((card) => {
    const prodId = String(card.getAttribute("data-producto-id") || "");
    const imgs = mapaDestacados.get(prodId) || [];
    const imgEl = card.querySelector("a > img");
    if (!imgEl || imgs.length <= 1) return;

    let idx = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (!card.isConnected) {
        clearInterval(timer);
        return;
      }
      if (card.matches(":hover")) return;

      idx = (idx + 1) % imgs.length;
      imgEl.classList.add("carrusel-fade");
      setTimeout(() => {
        if (!card.isConnected) return;
        imgEl.src = imgs[idx];
        imgEl.classList.remove("carrusel-fade");
      }, 140);
    }, 3000);

    intervalosDestacados.push(timer);
  });
}

function renderCategorias() {
  const cont = document.getElementById("categorias");
  const listaCats = Array.isArray(window.categorias)
    ? window.categorias
    : (typeof categorias !== "undefined" && Array.isArray(categorias) ? categorias : []);
  if (!cont || !listaCats.length) return;

  cont.innerHTML = listaCats.map((cat) => {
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
  const listaProds = Array.isArray(window.productos)
    ? window.productos
    : (typeof productos !== "undefined" && Array.isArray(productos) ? productos : []);
  if (!cont || !Array.isArray(listaProds)) return;

  limpiarCarruselDestacados();
  mapaDestacados = new Map();

  const marcados = listaProds.filter((p) => p && Boolean(p.destacado));
  const disponibles = listaProds.filter(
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
    const imgs = obtenerImagenesProducto(p);
    const imgSrc = imgs[0] || "";
    mapaDestacados.set(String(p.id), imgs);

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

  iniciarCarruselDestacados(cont);
}

function pintarInicio() {
  renderCategorias();
  renderDestacados();
}

document.addEventListener("visibilitychange", () => {
  const cont = document.getElementById("destacados");
  if (document.hidden) {
    limpiarCarruselDestacados();
  } else if (cont) {
    iniciarCarruselDestacados(cont);
  }
});

document.addEventListener("DOMContentLoaded", pintarInicio);
document.addEventListener("productosListos", pintarInicio);
