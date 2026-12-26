(() => {
  const contCatalogo = document.getElementById("catalogo");
  const contFiltros = document.getElementById("filtros");
  const inputBuscador = document.getElementById("buscador");
  const selectOrden = document.getElementById("orden");
  const contadorResultados = document.getElementById("contador-resultados");

  if (!contCatalogo) return;

  const paramsIniciales = new URLSearchParams(window.location.search);
  let categoriaActiva = (paramsIniciales.get("cat") || "todas").trim();
  let terminoBusqueda = "";
  let criterioOrden = selectOrden ? selectOrden.value : "recientes";

  function normalizarTexto(str) {
    return String(str ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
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

  function obtenerImagenProducto(p) {
    if (Array.isArray(p?.imgs) && p.imgs.length && p.imgs[0]) return p.imgs[0];
    if (Array.isArray(p?.imagenes) && p.imagenes.length && p.imagenes[0]) return p.imagenes[0];
    return p?.imagen || p?.foto || p?.img || "";
  }

  function obtenerCategoriasActivas() {
    return Array.isArray(window.categorias)
      ? window.categorias
      : (typeof categorias !== "undefined" && Array.isArray(categorias) ? categorias : []);
  }

  function obtenerProductosActivos() {
    return Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== "undefined" && Array.isArray(productos) ? productos : []);
  }

  function renderFiltros() {
    if (!contFiltros) return;

    const cats = obtenerCategoriasActivas();
    const botones = [
      `<button type="button" class="filtro ${categoriaActiva === "todas" ? "activo" : ""}" data-cat="todas">Todos</button>`,
      ...cats.map((cat) => {
        const slug = String(cat.slug || cat.id || "").trim();
        const activa = categoriaActiva === slug ? "activo" : "";
        return `<button type="button" class="filtro ${activa}" data-cat="${escapeAtributoHTML(slug)}">${escapeAtributoHTML(cat.icono ? `${cat.icono} ${cat.nombre}` : cat.nombre)}</button>`;
      })
    ];

    contFiltros.innerHTML = botones.join("");

    contFiltros.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        categoriaActiva = btn.getAttribute("data-cat") || "todas";
        renderFiltros();
        renderCatalogo();
      });
    });
  }

  function filtrarYOrdenarProductos() {
    const lista = obtenerProductosActivos();
    const cats = obtenerCategoriasActivas();
    const idsCategorias = new Set(cats.map((c) => String(c.slug || c.id || "").trim()));

    let filtrados = lista.filter((p) => {
      if (!p) return false;
      if (idsCategorias.size > 0 && p.categoria && !idsCategorias.has(String(p.categoria).trim())) {
        return false;
      }
      if (categoriaActiva !== "todas" && String(p.categoria || "").trim() !== categoriaActiva) {
        return false;
      }
      if (terminoBusqueda) {
        const q = normalizarTexto(terminoBusqueda);
        const enNombre = normalizarTexto(p.nombre).includes(q);
        const enDesc = normalizarTexto(p.descripcion).includes(q);
        const enCat = normalizarTexto(p.categoria).includes(q);
        if (!enNombre && !enDesc && !enCat) return false;
      }
      return true;
    });

    filtrados = filtrados.slice();

    if (criterioOrden === "precio-asc") {
      filtrados.sort((a, b) => (Number(a.precio) || 0) - (Number(b.precio) || 0));
    } else if (criterioOrden === "precio-desc") {
      filtrados.sort((a, b) => (Number(b.precio) || 0) - (Number(a.precio) || 0));
    } else if (criterioOrden === "nombre") {
      filtrados.sort((a, b) => String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"));
    }

    return filtrados;
  }

  function renderPrecioHTML(p) {
    const precioActual = escapeAtributoHTML(formatearPrecio(p));
    const anteriorNum = Number(p.precioAnterior ?? p.precio_anterior);
    const actualNum = Number(p.precio);

    if (Number.isFinite(anteriorNum) && anteriorNum > actualNum) {
      const moneda = p.moneda === "CUP" ? "CUP" : "USD";
      const anteriorFmt = `$${anteriorNum.toFixed(2)} ${moneda}`;
      const pct = actualNum > 0 ? Math.round(((anteriorNum - actualNum) / anteriorNum) * 100) : 0;
      return `
        <div class="bloque-precio-oferta">
          <p class="precio">${precioActual}</p>
          <span class="precio-anterior"><s>${escapeAtributoHTML(anteriorFmt)}</s></span>
          ${pct > 0 ? `<span class="badge-oferta">-${pct}%</span>` : ""}
        </div>
      `;
    }

    return `<p class="precio">${precioActual}</p>`;
  }

  function renderCatalogo() {
    const lista = filtrarYOrdenarProductos();

    if (contadorResultados) {
      contadorResultados.textContent = lista.length === 1
        ? "1 producto encontrado"
        : `${lista.length} productos encontrados`;
    }

    if (!lista.length) {
      contCatalogo.innerHTML = `<p class="sin-resultados">No se encontraron productos con ese filtro. <a href="productos.html">Ver todos</a></p>`;
      return;
    }

    contCatalogo.innerHTML = lista.map((p) => {
      const badgeTexto = p.badge || p.etiqueta || "";
      const badgeSlug = normalizarBadge(badgeTexto);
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
          ${renderPrecioHTML(p)}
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

  if (inputBuscador) {
    inputBuscador.addEventListener("input", () => {
      terminoBusqueda = inputBuscador.value;
      renderCatalogo();
    });
  }

  if (selectOrden) {
    selectOrden.addEventListener("change", () => {
      criterioOrden = selectOrden.value;
      renderCatalogo();
    });
  }

  document.addEventListener("DOMContentLoaded", pintarCatalogo);
  document.addEventListener("productosListos", pintarCatalogo);
})();
