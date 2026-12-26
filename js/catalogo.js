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

function obtenerProductosDestacados(lista, limite = 6) {
  const disponibles = (Array.isArray(lista) ? lista : [])
    .filter((p) => p && p.disponible !== false && Number(p.stock) > 0);
  const marcados = disponibles.filter((p) => Boolean(p.destacado));
  return (marcados.length ? marcados : disponibles).slice(0, limite);
}

let categoriaActiva = "todos";
let soloDestacadosActivo = false;
let textoBusqueda = "";
let ordenActivo = "recientes";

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

function renderTarjetaProducto(p) {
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
    cont.innerHTML = `<p class="sin-resultados">No encontramos productos con ese filtro.</p>`;
    return;
  }

  cont.innerHTML = lista.map(renderTarjetaProducto).join("");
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
