(() => {
  const STORAGE_KEY_CARRITO = "dndGlowCarritoV1";
  const STORAGE_KEY_NOTA = "dndGlowNotaEntregaV1";
  const ZONA_STORAGE_KEY = "dndGlowZonaEnvioV1";
  const MENSAJERIA_CACHE_KEY = "dndGlowMensajeriaCacheV1";
  const MENSAJERIA_JSON_URL = "data/mensajeria.json";

  const ZONAS_FALLBACK = [
    { id: "la-lisa", lugar: "La Lisa", precio: 2000, moneda: "CUP", activo: true },
    { id: "marianao", lugar: "Marianao", precio: 2500, moneda: "CUP", activo: true },
    { id: "bauta", lugar: "Bauta", precio: 2500, moneda: "CUP", activo: true },
    { id: "playa", lugar: "Playa", precio: 3000, moneda: "CUP", activo: true },
    { id: "cerro", lugar: "Cerro", precio: 3000, moneda: "CUP", activo: true },
    { id: "san-miguel", lugar: "San Miguel", precio: 3000, moneda: "CUP", activo: true },
    { id: "santa-fe", lugar: "Santa Fe", precio: 3000, moneda: "CUP", activo: true },
    { id: "caimito", lugar: "Caimito", precio: 3000, moneda: "CUP", activo: true },
    { id: "vedado", lugar: "Vedado", precio: 3500, moneda: "CUP", activo: true },
    { id: "nuevo-vedado", lugar: "Nuevo Vedado", precio: 3500, moneda: "CUP", activo: true },
    { id: "centro-habana", lugar: "Centro Habana", precio: 3500, moneda: "CUP", activo: true },
    { id: "habana-vieja", lugar: "Habana Vieja", precio: 3500, moneda: "CUP", activo: true },
    { id: "boyeros", lugar: "Boyeros", precio: 3500, moneda: "CUP", activo: true },
    { id: "arroyo-naranjo", lugar: "Arroyo Naranjo", precio: 3500, moneda: "CUP", activo: true },
    { id: "10-de-octubre", lugar: "10 de Octubre", precio: 3500, moneda: "CUP", activo: true },
    { id: "regla", lugar: "Regla", precio: 4000, moneda: "CUP", activo: true },
    { id: "guanabacoa", lugar: "Guanabacoa", precio: 4000, moneda: "CUP", activo: true },
    { id: "cotorro", lugar: "Cotorro", precio: 4000, moneda: "CUP", activo: true },
    { id: "alamar", lugar: "Alamar", precio: 4500, moneda: "CUP", activo: true }
  ];

  let estadoMensajeria = {
    activa: true,
    moneda: "CUP",
    notaGeneral: "Envíos a casi todos los lugares de La Habana y Artemisa. Pago al recibir.",
    zonas: ZONAS_FALLBACK
  };

  let carrito = cargarCarrito();
  let notaEntrega = cargarNota();
  let zonaSeleccionadaId = localStorage.getItem(ZONA_STORAGE_KEY) || "";
  let ultimoAvisoStock = "";
  let observerTarjetas = null;

  function cargarCarrito() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CARRITO);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function guardarCarrito() {
    try {
      localStorage.setItem(STORAGE_KEY_CARRITO, JSON.stringify(carrito));
    } catch (_) {}
  }

  function cargarNota() {
    try {
      return localStorage.getItem(STORAGE_KEY_NOTA) || "";
    } catch (_) {
      return "";
    }
  }

  function guardarNota(texto) {
    notaEntrega = String(texto || "");
    try {
      localStorage.setItem(STORAGE_KEY_NOTA, notaEntrega);
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizarMoneda(moneda) {
    return String(moneda || "CUP").toUpperCase() === "USD" ? "USD" : "CUP";
  }

  function formatearMonto(monto, moneda = "CUP") {
    const n = Number(monto);
    const val = Number.isFinite(n) ? n.toFixed(2) : "0.00";
    return normalizarMoneda(moneda) === "USD" ? `$${val} USD` : `$${val} CUP`;
  }

  function buscarProductoCatalogo(id) {
    const fuente = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== "undefined" && Array.isArray(productos) ? productos : null);
    if (!fuente) return null;
    return fuente.find((p) => String(p.id) === String(id)) || null;
  }

  function obtenerImagenProducto(prod) {
    if (Array.isArray(prod?.imgs) && prod.imgs[0]) return prod.imgs[0];
    if (Array.isArray(prod?.imagenes) && prod.imagenes[0]) return prod.imagenes[0];
    return prod?.imagen || prod?.foto || prod?.img || "00Portada.jpg";
  }

  function obtenerStockMaximo(item) {
    const prod = buscarProductoCatalogo(item.id);
    if (prod && prod.disponible === false) return 0;

    const stockItem = Number(item.stockMax);
    const stockProd = prod ? Number(prod.stock) : NaN;

    if (Number.isFinite(stockItem) && stockItem >= 0 && Number.isFinite(stockProd) && stockProd >= 0) {
      return Math.min(stockItem, stockProd);
    }
    if (Number.isFinite(stockItem) && stockItem >= 0) return stockItem;
    if (Number.isFinite(stockProd) && stockProd >= 0) return stockProd;
    return Infinity;
  }

  function sincronizarCarritoConCatalogo() {
    const fuente = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== "undefined" && Array.isArray(productos) ? productos : null);
    if (!fuente || !fuente.length || !carrito.length) return;

    let cambio = false;
    const avisos = [];

    carrito = carrito.reduce((acc, item) => {
      const prod = buscarProductoCatalogo(item.id);
      if (!prod) {
        acc.push(item);
        return acc;
      }

      const maxStock = obtenerStockMaximo({ ...item, stockMax: prod.stock });
      if (maxStock <= 0) {
        cambio = true;
        avisos.push(`${item.nombre} está agotado y se quitó del carrito.`);
        return acc;
      }

      const precioActual = Number(prod.precio);
      const monedaActual = normalizarMoneda(prod.moneda);
      const cantidadAjustada = Math.min(Number(item.cantidad) || 1, maxStock);

      if (cantidadAjustada < item.cantidad) {
        cambio = true;
        avisos.push(`${item.nombre} se ajustó a ${cantidadAjustada} ud. por stock.`);
      }

      acc.push({
        ...item,
        nombre: prod.nombre || item.nombre,
        precio: Number.isFinite(precioActual) ? precioActual : item.precio,
        moneda: monedaActual,
        imagen: obtenerImagenProducto(prod) || item.imagen,
        stockMax: maxStock,
        cantidad: cantidadAjustada
      });
      return acc;
    }, []);

    if (avisos.length) ultimoAvisoStock = avisos.join(" ");
    if (cambio) guardarCarrito();
  }

  function normalizarMensajeria(raw) {
    const listaRaw = Array.isArray(raw?.mensajeria)
      ? raw.mensajeria
      : Array.isArray(raw?.zonas)
      ? raw.zonas
      : Array.isArray(raw)
      ? raw
      : [];

    const zonas = listaRaw
      .filter((z) => z && z.activo !== false && z.activa !== false && String(z.lugar || z.nombre || z.zona || "").trim())
      .map((z, idx) => ({
        id: String(z.id || `zona-${idx}`),
        lugar: String(z.lugar || z.nombre || z.zona).trim(),
        precio: Number.isFinite(Number(z.precio ?? z.tarifa)) ? Number(z.precio ?? z.tarifa) : 0,
        moneda: normalizarMoneda(z.moneda || raw?.moneda || "CUP"),
        activo: true
      }));

    return {
      activa: raw?.activa !== false,
      moneda: normalizarMoneda(raw?.moneda || "CUP"),
      notaGeneral: String(raw?.notaGeneral || "Envíos a casi todos los lugares de La Habana y Artemisa. Pago al recibir."),
      zonas: zonas.length ? zonas : ZONAS_FALLBACK
    };
  }

  async function cargarMensajeria() {
    try {
      const cache = localStorage.getItem(MENSAJERIA_CACHE_KEY);
      if (cache) {
        const normCache = normalizarMensajeria(JSON.parse(cache));
        if (normCache.zonas.length) estadoMensajeria = normCache;
      }
    } catch (_) {}

    try {
      const resp = await fetch(`${MENSAJERIA_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const norm = normalizarMensajeria(data);
      estadoMensajeria = norm;
      try {
        localStorage.setItem(MENSAJERIA_CACHE_KEY, JSON.stringify({ mensajeria: norm.zonas }));
      } catch (_) {}
      const wrap = document.getElementById("dnd-carrito-drawer");
      if (wrap && wrap.style.display === "flex") {
        renderizarDrawer();
      }
    } catch (_) {}
  }

  function obtenerZonaActiva() {
    if (!estadoMensajeria.activa || !estadoMensajeria.zonas.length) return null;
    return (
      estadoMensajeria.zonas.find((z) => String(z.id) === String(zonaSeleccionadaId)) ||
      estadoMensajeria.zonas[0]
    );
  }

  function claveItem(item) {
    return [
      item.id || "",
      item.talla || "",
      item.color || "",
      item.variante || ""
    ].join("::");
  }

  function obtenerCantidadEnCarritoPorId(id) {
    return carrito.reduce((sum, it) => {
      if (String(it.id) !== String(id)) return sum;
      return sum + (Number(it.cantidad) || 1);
    }, 0);
  }

  function mostrarToast(texto) {
    let toast = document.querySelector(".dnd-carrito-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "dnd-carrito-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = texto;
    toast.classList.add("visible");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("visible"), 1800);
  }

  function agregar(producto, cantidad = 1, extra = {}) {
    if (!producto || !producto.id) return false;
    const prodCatalogo = buscarProductoCatalogo(producto.id) || producto;
    const stockDisp = Number.isFinite(Number(extra.stockMax))
      ? Number(extra.stockMax)
      : Number.isFinite(Number(prodCatalogo.stock))
      ? Number(prodCatalogo.stock)
      : Infinity;

    if (prodCatalogo.disponible === false || stockDisp <= 0) {
      ultimoAvisoStock = `"${producto.nombre}" está agotado.`;
      abrir();
      return false;
    }

    const cantSolicitada = Math.max(1, Number(cantidad) || 1);
    const baseItem = {
      id: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio) || 0,
      moneda: normalizarMoneda(producto.moneda),
      imagen: obtenerImagenProducto(prodCatalogo) || producto.imagen || "00Portada.jpg",
      talla: extra.talla || "",
      color: extra.color || "",
      variante: extra.variante || "",
      stockMax: stockDisp
    };

    const clave = claveItem(baseItem);
    const existente = carrito.find((it) => claveItem(it) === clave);
    const actualEnCarrito = existente ? Number(existente.cantidad) || 0 : 0;
    const cupoRestante = Number.isFinite(stockDisp) ? Math.max(0, stockDisp - actualEnCarrito) : cantSolicitada;

    if (cupoRestante <= 0) {
      ultimoAvisoStock = `Ya tienes el máximo disponible (${stockDisp}) de "${producto.nombre}" en el carrito.`;
      actualizarBadges();
      renderizarDrawer();
      mostrarToast(ultimoAvisoStock);
      return false;
    }

    const sumar = Number.isFinite(stockDisp) ? Math.min(cantSolicitada, cupoRestante) : cantSolicitada;
    ultimoAvisoStock = sumar < cantSolicitada
      ? `Solo quedan ${stockDisp} ud. de "${producto.nombre}". Se agregaron ${sumar}.`
      : "";

    if (existente) {
      existente.cantidad += sumar;
      existente.stockMax = stockDisp;
    } else {
      carrito.push({ ...baseItem, cantidad: sumar });
    }

    guardarCarrito();
    actualizarBadges();
    renderizarDrawer();
    mostrarToast(`Añadido: ${producto.nombre}`);
    return true;
  }

  function cambiarCantidad(index, delta) {
    const item = carrito[index];
    if (!item) return;
    const maxStock = obtenerStockMaximo(item);
    const nueva = (Number(item.cantidad) || 1) + delta;

    if (nueva <= 0) {
      carrito.splice(index, 1);
      ultimoAvisoStock = "";
    } else if (Number.isFinite(maxStock) && nueva > maxStock) {
      item.cantidad = maxStock;
      ultimoAvisoStock = `Stock máximo alcanzado para "${item.nombre}" (${maxStock} ud.).`;
    } else {
      item.cantidad = nueva;
      ultimoAvisoStock = "";
    }

    guardarCarrito();
    actualizarBadges();
    renderizarDrawer();
  }

  function eliminar(index) {
    carrito.splice(index, 1);
    ultimoAvisoStock = "";
    guardarCarrito();
    actualizarBadges();
    renderizarDrawer();
  }

  function vaciar() {
    carrito = [];
    ultimoAvisoStock = "";
    guardarCarrito();
    actualizarBadges();
    renderizarDrawer();
  }

  function calcularTotales() {
    const subtotales = {};
    let totalUnidades = 0;

    for (const item of carrito) {
      const mon = normalizarMoneda(item.moneda);
      const cant = Number(item.cantidad) || 1;
      const monto = (Number(item.precio) || 0) * cant;
      subtotales[mon] = (subtotales[mon] || 0) + monto;
      totalUnidades += cant;
    }

    const zona = obtenerZonaActiva();
    const envio = zona ? { monto: Number(zona.precio) || 0, moneda: normalizarMoneda(zona.moneda), zona } : null;

    const monedasProductos = Object.keys(subtotales);
    const hayMezclaProductos = monedasProductos.length > 1;
    const hayMezclaConEnvio = Boolean(
      envio && envio.monto > 0 && monedasProductos.length === 1 && monedasProductos[0] !== envio.moneda
    );

    return {
      totalUnidades,
      subtotales,
      envio,
      monedasProductos,
      hayMezclaProductos,
      hayMezclaConEnvio,
      hayMezcla: hayMezclaProductos || hayMezclaConEnvio
    };
  }

  function construirResumenPedido() {
    const t = calcularTotales();
    const lineas = [
      "✨ *D&D Glow* 🇨🇺 — Nuevo pedido",
      "━━━━━━━━━━━━━━",
      `📦 *Total de piezas:* ${t.totalUnidades}`,
      "🛍️ *Productos:*"
    ];

    carrito.forEach((it, idx) => {
      const cantidad = Number(it.cantidad) || 1;
      const detalles = [it.talla && `Talla: ${it.talla}`, it.color && `Color: ${it.color}`, it.variante]
        .filter(Boolean)
        .join(" · ");
      const sub = (Number(it.precio) || 0) * cantidad;
      lineas.push(
        `${idx + 1}. *${cantidad}x ${it.nombre}*${detalles ? ` (${detalles})` : ""} — ${formatearMonto(sub, it.moneda)}`
      );
    });

    lineas.push("", "━━━━━━━━━━━━━━");

    if (t.envio) {
      const envioTexto = t.envio.monto > 0 ? formatearMonto(t.envio.monto, t.envio.moneda) : "Gratis";
      lineas.push(`🏍️ *Mensajería:* Sí (${t.envio.zona.lugar}) — ${envioTexto}`);
    } else {
      lineas.push("🏍️ *Mensajería:* A coordinar");
    }

    const subtotalCup = Number(t.subtotales.CUP) || 0;
    const subtotalUsd = Number(t.subtotales.USD) || 0;
    const envioCup = t.envio && t.envio.moneda === "CUP" ? Number(t.envio.monto) || 0 : 0;
    const envioUsd = t.envio && t.envio.moneda === "USD" ? Number(t.envio.monto) || 0 : 0;
    const totalCup = subtotalCup + envioCup;
    const totalUsd = subtotalUsd + envioUsd;

    lineas.push("", "💳 *Resumen de totales:*");

    if (subtotalCup > 0 || envioCup > 0) {
      lineas.push(`• Subtotal CUP: ${formatearMonto(subtotalCup, "CUP")}`);
      lineas.push(`• *Total CUP (con envío): ${formatearMonto(totalCup, "CUP")}*`);
    }

    if (subtotalUsd > 0 || envioUsd > 0) {
      if (envioUsd > 0) {
        lineas.push(`• Subtotal USD: ${formatearMonto(subtotalUsd, "USD")}`);
        lineas.push(`• *Total USD (con envío): ${formatearMonto(totalUsd, "USD")}*`);
      } else {
        lineas.push(`• *Total USD: ${formatearMonto(totalUsd, "USD")}*`);
      }
    }

    if (notaEntrega.trim()) {
      lineas.push(`• Referencia / nota: ${notaEntrega.trim()}`);
    }

    if (t.hayMezcla) {
      lineas.push("⚠️ _Nota: pedido con monedas mixtas; confirmar tasa/total al recibir._");
    }

    lineas.push(
      "━━━━━━━━━━━━━━",
      "¿Me confirman disponibilidad y coordinamos el pago/entrega? Gracias."
    );

    return lineas.join("\n");
  }

  async function copiarResumen() {
    if (!carrito.length) return false;
    const texto = construirResumenPedido();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(texto);
        return true;
      }
    } catch (_) {}

    try {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    } catch (_) {
      return false;
    }
  }

  function actualizarContadoresTarjetas() {
    document.querySelectorAll(".card-producto").forEach((card) => {
      const id = card.getAttribute("data-producto-id");
      const btn = card.querySelector(".dnd-btn-add-card");
      if (!id || !btn) return;

      const cant = obtenerCantidadEnCarritoPorId(id);
      btn.textContent = cant > 0 ? `🛒 En carrito (${cant})` : "🛒 Añadir al carrito";
      btn.classList.toggle("tiene-cantidad", cant > 0);
    });
  }

  function actualizarBadges() {
    const total = carrito.reduce((s, it) => s + (Number(it.cantidad) || 1), 0);
    document.querySelectorAll("[data-carrito-contador]").forEach((el) => {
      el.textContent = String(total);
      el.style.display = total > 0 ? "inline-flex" : "none";
    });
    actualizarContadoresTarjetas();
  }

  function asegurarBotonFlotante() {
    let btn = document.querySelector(".dnd-carrito-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dnd-carrito-btn";
      btn.setAttribute("aria-label", "Abrir carrito");
      btn.innerHTML = `🛒<span class="dnd-carrito-badge" data-carrito-contador style="display:none">0</span>`;
      btn.addEventListener("click", abrir);
      document.body.appendChild(btn);
    }
    btn.style.display = "flex";
    actualizarBadges();
  }

  function inyectarBotonesEnTarjetas() {
    const fuente = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== "undefined" && Array.isArray(productos) ? productos : []);

    document.querySelectorAll(".card-producto").forEach((card) => {
      if (card.querySelector(".dnd-btn-add-card")) return;
      const id = card.getAttribute("data-producto-id");
      const prod = fuente.find((p) => String(p.id) === String(id));
      if (!prod || prod.disponible === false || Number(prod.stock) <= 0) return;

      const cant = obtenerCantidadEnCarritoPorId(id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dnd-btn-add-card";
      btn.classList.toggle("tiene-cantidad", cant > 0);
      btn.textContent = cant > 0 ? `🛒 En carrito (${cant})` : "🛒 Añadir al carrito";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        agregar(prod, 1);
      });

      const btnWa = card.querySelector(".btn-wa");
      if (btnWa) card.insertBefore(btn, btnWa);
      else card.appendChild(btn);
    });
  }

  function observarTarjetas() {
    if (observerTarjetas || !document.body || typeof MutationObserver === "undefined") return;
    observerTarjetas = new MutationObserver(() => {
      inyectarBotonesEnTarjetas();
      actualizarContadoresTarjetas();
    });
    observerTarjetas.observe(document.body, { childList: true, subtree: true });
  }

  function asegurarDrawer() {
    if (document.getElementById("dnd-carrito-drawer")) return;

    const wrap = document.createElement("div");
    wrap.id = "dnd-carrito-drawer";
    wrap.style.cssText =
      "display:none;position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);justify-content:flex-end;";

    wrap.innerHTML = `
      <div id="dnd-carrito-panel" style="width:100%;max-width:420px;height:100%;background:#fff;color:#111;display:flex;flex-direction:column;box-shadow:-8px 0 28px rgba(0,0,0,.25);">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:1rem 1.15rem;border-bottom:1px solid #eee;">
          <h3 style="margin:0;font-size:1.1rem;">🛒 Tu carrito</h3>
          <button type="button" id="dnd-carrito-cerrar" style="background:none;border:none;font-size:1.35rem;cursor:pointer;">✕</button>
        </div>
        <div id="dnd-carrito-cuerpo" style="flex:1;overflow-y:auto;padding:1rem 1.15rem;"></div>
      </div>
    `;

    wrap.addEventListener("click", (e) => {
      if (e.target === wrap || e.target.id === "dnd-carrito-cerrar") cerrar();
    });

    document.body.appendChild(wrap);
  }

  function renderizarDrawer() {
    asegurarDrawer();
    sincronizarCarritoConCatalogo();

    const cuerpo = document.getElementById("dnd-carrito-cuerpo");
    if (!cuerpo) return;

    if (!carrito.length) {
      cuerpo.innerHTML = `
        <div style="text-align:center;padding:2.5rem 1rem;color:#666;">
          <p style="font-size:1.05rem;margin-bottom:.75rem;">Tu carrito está vacío.</p>
          <a href="productos.html" style="display:inline-block;padding:.65rem 1.1rem;border-radius:10px;background:#111;color:#fff;text-decoration:none;font-weight:600;">Explorar productos</a>
        </div>
      `;
      return;
    }

    const t = calcularTotales();

    const itemsHtml = carrito
      .map((it, idx) => {
        const sub = (Number(it.precio) || 0) * (Number(it.cantidad) || 1);
        const detalles = [it.talla && `Talla: ${it.talla}`, it.color && `Color: ${it.color}`, it.variante]
          .filter(Boolean)
          .join(" · ");
        const maxStock = obtenerStockMaximo(it);
        const topeAlcanzado = Number.isFinite(maxStock) && it.cantidad >= maxStock;

        return `
          <div style="display:flex;gap:.75rem;padding:.75rem 0;border-bottom:1px solid #f0f0f0;">
            <img src="${escapeHtml(it.imagen || "00Portada.jpg")}" alt="${escapeHtml(it.nombre)}" style="width:62px;height:62px;object-fit:cover;border-radius:10px;flex-shrink:0;">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:600;font-size:.95rem;">${escapeHtml(it.nombre)}</div>
              ${detalles ? `<div style="font-size:.78rem;color:#666;">${escapeHtml(detalles)}</div>` : ""}
              <div style="font-size:.88rem;font-weight:600;margin-top:.25rem;">${formatearMonto(sub, it.moneda)}</div>
              <div style="display:flex;align-items:center;gap:.45rem;margin-top:.45rem;">
                <button type="button" data-accion="menos" data-idx="${idx}" style="width:28px;height:28px;border:1px solid #ddd;border-radius:7px;background:#fafafa;cursor:pointer;">−</button>
                <span style="min-width:22px;text-align:center;font-weight:600;">${it.cantidad}</span>
                <button type="button" data-accion="mas" data-idx="${idx}" ${topeAlcanzado ? "disabled" : ""} style="width:28px;height:28px;border:1px solid #ddd;border-radius:7px;background:${topeAlcanzado ? "#eee" : "#fafafa"};cursor:${topeAlcanzado ? "not-allowed" : "pointer"};">+</button>
                <button type="button" data-accion="borrar" data-idx="${idx}" style="margin-left:auto;background:none;border:none;color:#b91c1c;font-size:.82rem;cursor:pointer;">Quitar</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const zonasOptions = estadoMensajeria.zonas
      .map((z) => {
        const selected = t.envio && String(t.envio.zona.id) === String(z.id) ? "selected" : "";
        const precioTxt = z.precio > 0 ? formatearMonto(z.precio, z.moneda) : "Gratis";
        return `<option value="${escapeHtml(z.id)}" ${selected}>${escapeHtml(z.lugar)} — ${precioTxt}</option>`;
      })
      .join("");

    const avisosHtml = `
      ${
        ultimoAvisoStock
          ? `<div style="background:#fef3c7;color:#92400e;border:1px solid #f59e0b;border-radius:10px;padding:.65rem .75rem;font-size:.82rem;margin-bottom:.75rem;">⚠️ ${escapeHtml(ultimoAvisoStock)}</div>`
          : ""
      }
      ${
        t.hayMezcla
          ? `<div style="background:#fff7ed;color:#9a3412;border:1px solid #fb923c;border-radius:10px;padding:.65rem .75rem;font-size:.82rem;margin-bottom:.75rem;">💱 Tu pedido mezcla monedas (USD/CUP o envío). Confirma el total final por WhatsApp.</div>`
          : ""
      }
    `;

    const subtotalesHtml = Object.entries(t.subtotales)
      .map(([mon, val]) => `<div><strong>${formatearMonto(val, mon)}</strong></div>`)
      .join("");

    const waActionHtml = `
      <button type="button" id="dnd-enviar-wa" style="display:block;width:100%;text-align:center;padding:.75rem;border:none;border-radius:10px;background:#16a34a;color:#fff;font-weight:700;margin-top:.45rem;cursor:pointer;font-family:inherit;font-size:.98rem;">
        💬 Enviar pedido por WhatsApp
      </button>
    `;

    cuerpo.innerHTML = `
      ${avisosHtml}
      <div>${itemsHtml}</div>

      ${
        estadoMensajeria.activa
          ? `<div style="margin-top:.9rem;">
               <label for="dnd-zona-envio" style="display:block;font-size:.84rem;font-weight:600;margin-bottom:.3rem;">🚚 Zona de entrega</label>
               <select id="dnd-zona-envio" style="width:100%;padding:.6rem;border:1px solid #d1d5db;border-radius:10px;background:#fff;">${zonasOptions}</select>
               <div style="font-size:.76rem;color:#666;margin-top:.3rem;">${escapeHtml(estadoMensajeria.notaGeneral)}</div>
             </div>`
          : ""
      }

      <div style="margin-top:.9rem;">
        <label for="dnd-nota-entrega" style="display:block;font-size:.84rem;font-weight:600;margin-bottom:.3rem;">📝 Nota o referencia (opcional)</label>
        <textarea id="dnd-nota-entrega" rows="2" placeholder="Ej. Punto de referencia, horario o aclaración..." style="width:100%;padding:.6rem;border:1px solid #d1d5db;border-radius:10px;resize:vertical;font-family:inherit;">${escapeHtml(notaEntrega)}</textarea>
      </div>

      <div style="margin-top:.9rem;padding:.75rem;background:#f9fafb;border-radius:10px;display:flex;justify-content:space-between;align-items:flex-start;">
        <span style="font-size:.9rem;color:#444;">Subtotal:</span>
        <div style="text-align:right;">${subtotalesHtml}</div>
      </div>

      <div style="display:flex;gap:.5rem;margin-top:.85rem;">
        <button type="button" id="dnd-copiar-resumen" style="flex:1;padding:.68rem;border:1px solid #111;border-radius:10px;background:#fff;color:#111;font-weight:600;cursor:pointer;">📋 Copiar resumen</button>
        <button type="button" id="dnd-vaciar-carrito" style="padding:.68rem .85rem;border:1px solid #e5e7eb;border-radius:10px;background:#f3f4f6;color:#374151;cursor:pointer;">Vaciar</button>
      </div>
      <div id="dnd-copiado-msg" style="font-size:.78rem;color:#15803d;min-height:1.1rem;margin-top:.35rem;text-align:center;"></div>

      <div style="margin-top:.35rem;">${waActionHtml}</div>
    `;

    cuerpo.querySelectorAll("[data-accion]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-idx"));
        const acc = btn.getAttribute("data-accion");
        if (acc === "mas") cambiarCantidad(idx, 1);
        else if (acc === "menos") cambiarCantidad(idx, -1);
        else if (acc === "borrar") eliminar(idx);
      });
    });

    const selectZona = document.getElementById("dnd-zona-envio");
    if (selectZona) {
      selectZona.addEventListener("change", () => {
        zonaSeleccionadaId = selectZona.value;
        try {
          localStorage.setItem(ZONA_STORAGE_KEY, zonaSeleccionadaId);
        } catch (_) {}
        renderizarDrawer();
      });
    }

    const inputNota = document.getElementById("dnd-nota-entrega");
    if (inputNota) {
      inputNota.addEventListener("input", () => {
        guardarNota(inputNota.value);
      });
    }

    const btnCopiar = document.getElementById("dnd-copiar-resumen");
    if (btnCopiar) {
      btnCopiar.addEventListener("click", async () => {
        const ok = await copiarResumen();
        const msg = document.getElementById("dnd-copiado-msg");
        if (msg) msg.textContent = ok ? "✅ Resumen copiado al portapapeles" : "No se pudo copiar";
      });
    }

    const btnVaciar = document.getElementById("dnd-vaciar-carrito");
    if (btnVaciar) {
      btnVaciar.addEventListener("click", vaciar);
    }

    const btnEnviarWa = document.getElementById("dnd-enviar-wa");
    if (btnEnviarWa) {
      btnEnviarWa.addEventListener("click", () => {
        const textoActual = construirResumenPedido();
        cerrar();
        if (typeof window.abrirSelectorWhatsApp === "function") {
          window.abrirSelectorWhatsApp(textoActual);
          return;
        }
        const fallbackNumero =
          (Array.isArray(window.WHATSAPP_NUMEROS) && window.WHATSAPP_NUMEROS[0]?.numero) ||
          "5358568507";
        const url =
          typeof window.construirUrlWhatsApp === "function"
            ? window.construirUrlWhatsApp(fallbackNumero, textoActual)
            : `https://wa.me/${fallbackNumero}?text=${encodeURIComponent(textoActual)}`;
        window.open(url, "_blank", "noopener");
      });
    }
  }

  function abrir() {
    asegurarDrawer();
    renderizarDrawer();
    const wrap = document.getElementById("dnd-carrito-drawer");
    if (wrap) wrap.style.display = "flex";
  }

  function cerrar() {
    const wrap = document.getElementById("dnd-carrito-drawer");
    if (wrap) wrap.style.display = "none";
  }

  function resincronizarDesdeAlmacenamiento() {
    carrito = cargarCarrito();
    notaEntrega = cargarNota();
    try {
      zonaSeleccionadaId = localStorage.getItem(ZONA_STORAGE_KEY) || zonaSeleccionadaId;
    } catch (_) {}
    sincronizarCarritoConCatalogo();
    asegurarBotonFlotante();
    inyectarBotonesEnTarjetas();
    actualizarBadges();

    const wrap = document.getElementById("dnd-carrito-drawer");
    if (wrap && wrap.style.display === "flex") {
      renderizarDrawer();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    asegurarBotonFlotante();
    inyectarBotonesEnTarjetas();
    observarTarjetas();
    cargarMensajeria();
  });

  document.addEventListener("productosListos", () => {
    asegurarBotonFlotante();
    inyectarBotonesEnTarjetas();
    sincronizarCarritoConCatalogo();
    actualizarBadges();
    const wrap = document.getElementById("dnd-carrito-drawer");
    if (wrap && wrap.style.display === "flex") {
      renderizarDrawer();
    }
  });

  window.addEventListener("pageshow", (event) => {
    resincronizarDesdeAlmacenamiento();
    if (event.persisted) {
      cargarMensajeria();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      resincronizarDesdeAlmacenamiento();
    }
  });

  window.addEventListener("storage", (event) => {
    if (
      event.key === STORAGE_KEY_CARRITO ||
      event.key === STORAGE_KEY_NOTA ||
      event.key === ZONA_STORAGE_KEY ||
      event.key === MENSAJERIA_CACHE_KEY
    ) {
      resincronizarDesdeAlmacenamiento();
    }
  });

  window.DNDCarrito = {
    abrir,
    cerrar,
    agregar,
    cambiarCantidad,
    eliminar,
    vaciar,
    obtenerItems: () => carrito.slice(),
    copiarResumen
  };
})();
