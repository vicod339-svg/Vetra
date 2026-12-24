(() => {
  const CARRITO_STORAGE_KEY = "dndGlowCarritoV1";
  const ENVIO_STORAGE_KEY = "dndGlowEnvioZonaV1";
  const ENVIO_ACTIVO_KEY = "dndGlowEnvioActivoV1";
  const MENSAJERIA_JSON_URL = "data/mensajeria.json";

  // Respaldo de tarifas de mensajería en CUP para D&D Glow
  const ZONAS_ENVIO_FALLBACK = [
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

  let zonasEnvio = [...ZONAS_ENVIO_FALLBACK];
  let cargandoMensajeria = false;

  function normalizarZonas(raw) {
    const lista = Array.isArray(raw?.mensajeria) ? raw.mensajeria : (Array.isArray(raw) ? raw : []);
    const limpias = lista
      .filter((z) => z && z.activo !== false && String(z.lugar || z.zona || "").trim())
      .map((z, i) => ({
        id: String(z.id || i),
        lugar: String(z.lugar || z.zona).trim(),
        precio: Math.max(0, Number(z.precio ?? z.tarifa) || 0),
        moneda: z.moneda === "USD" ? "USD" : "CUP",
        activo: true
      }));
    return limpias.length ? limpias : [...ZONAS_ENVIO_FALLBACK];
  }

  async function cargarMensajeriaRemota(forzarRender = false) {
    if (cargandoMensajeria) return;
    cargandoMensajeria = true;
    try {
      const resp = await fetch(MENSAJERIA_JSON_URL, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      zonasEnvio = normalizarZonas(data);
      if (forzarRender) {
        renderPanelCarrito();
      }
    } catch (_) {
      // Mantiene el respaldo local
    } finally {
      cargandoMensajeria = false;
    }
  }

  function leerCarrito() {
    try {
      const raw = localStorage.getItem(CARRITO_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function guardarCarrito(items) {
    localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(items));
    actualizarContadorUI();
    actualizarContadoresPorProducto();
    renderPanelCarrito();
  }

  function leerZonaEnvio() {
    const guardada = localStorage.getItem(ENVIO_STORAGE_KEY);
    if (guardada && zonasEnvio.some((z) => z.lugar === guardada)) {
      return guardada;
    }
    return zonasEnvio[0].lugar;
  }

  function leerQuiereMensajeria() {
    const raw = localStorage.getItem(ENVIO_ACTIVO_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return false;
  }

  function guardarQuiereMensajeria(activa) {
    localStorage.setItem(ENVIO_ACTIVO_KEY, activa ? "1" : "0");
  }

  function obtenerCantidadProductoEnCarrito(productoId) {
    const target = String(productoId ?? "").trim();
    if (!target) return 0;
    return leerCarrito().reduce((sum, item) => {
      if (String(item.id ?? "").trim() === target) {
        return sum + (Number(item.cantidad) || 0);
      }
      return sum;
    }, 0);
  }

  function normalizarVariantes(variantes) {
    if (!variantes || typeof variantes !== "object") return "";
    const partes = [];
    const talla = String(variantes.talla || "").trim();
    const color = String(variantes.color || "").trim();
    if (talla) partes.push(`Talla: ${talla}`);
    if (color) partes.push(`Color: ${color}`);
    return partes.join(" · ");
  }

  function construirClaveItem(producto, variantes) {
    const vText = normalizarVariantes(variantes);
    return `${producto.id}__${vText}`;
  }

  function obtenerImagenSafe(producto) {
    if (Array.isArray(producto?.imgs) && producto.imgs[0]) return producto.imgs[0];
    if (Array.isArray(producto?.imagenes) && producto.imagenes[0]) return producto.imagenes[0];
    return producto?.imagen || producto?.foto || producto?.img || "00Portada.jpg";
  }

  function agregarAlCarrito(producto, opciones = {}) {
    if (!producto || producto.disponible === false || Number(producto.stock) === 0) return;

    const cantidad = Math.max(1, Number(opciones.cantidad || 1));
    const variantes = opciones.variantes || null;
    const clave = construirClaveItem(producto, variantes);
    const items = leerCarrito();
    const existente = items.find((i) => i.clave === clave);

    if (existente) {
      existente.cantidad += cantidad;
    } else {
      items.push({
        clave,
        id: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio) || 0,
        moneda: producto.moneda === "CUP" ? "CUP" : "USD",
        imagen: obtenerImagenSafe(producto),
        variantes,
        cantidad
      });
    }

    guardarCarrito(items);
    const totalProd = obtenerCantidadProductoEnCarrito(producto.id);
    mostrarToastCarrito(`Añadido: ${producto.nombre} (${totalProd} en carrito)`);
  }

  function cambiarCantidad(clave, delta) {
    const items = leerCarrito();
    const idx = items.findIndex((i) => i.clave === clave);
    if (idx === -1) return;

    items[idx].cantidad += delta;
    if (items[idx].cantidad <= 0) {
      items.splice(idx, 1);
    }
    guardarCarrito(items);
  }

  function eliminarItem(clave) {
    const items = leerCarrito().filter((i) => i.clave !== clave);
    guardarCarrito(items);
  }

  function vaciarCarrito() {
    guardarCarrito([]);
  }

  function calcularTotales(items) {
    let subtotalUSD = 0;
    let subtotalCUP = 0;
    let totalUnidades = 0;

    for (const item of items) {
      const cant = Number(item.cantidad) || 0;
      const precio = Number(item.precio) || 0;
      totalUnidades += cant;
      if (item.moneda === "CUP") {
        subtotalCUP += precio * cant;
      } else {
        subtotalUSD += precio * cant;
      }
    }

    const quiereMensajeria = items.length > 0 && leerQuiereMensajeria();
    const zonaNombre = leerZonaEnvio();
    const zonaObj = zonasEnvio.find((z) => z.lugar === zonaNombre) || zonasEnvio[0];
    const envioMoneda = zonaObj.moneda === "USD" ? "USD" : "CUP";
    const envioMonto = quiereMensajeria ? zonaObj.precio : 0;
    const envioCUP = envioMoneda === "CUP" ? envioMonto : 0;
    const envioUSD = envioMoneda === "USD" ? envioMonto : 0;

    return {
      totalUnidades,
      subtotalUSD,
      subtotalCUP,
      quiereMensajeria,
      zonaNombre: zonaObj.lugar,
      envioMoneda,
      envioMonto,
      envioCUP,
      envioUSD,
      totalCUPConEnvio: subtotalCUP + envioCUP,
      totalUSDConEnvio: subtotalUSD + envioUSD
    };
  }

  function agruparItemsParaMensaje(items) {
    const grupos = new Map();

    for (const item of items) {
      const moneda = item.moneda === "CUP" ? "CUP" : "USD";
      const idKey = `${String(item.id ?? item.nombre).trim()}__${moneda}`;
      const cant = Number(item.cantidad) || 0;
      const precio = Number(item.precio) || 0;
      const vText = normalizarVariantes(item.variantes);

      if (!grupos.has(idKey)) {
        grupos.set(idKey, {
          nombre: item.nombre,
          moneda,
          cantidadTotal: 0,
          subtotal: 0,
          variantesMap: new Map()
        });
      }

      const grupo = grupos.get(idKey);
      grupo.cantidadTotal += cant;
      grupo.subtotal += precio * cant;

      const vKey = vText || "__SIN_ESPECIFICAR__";
      grupo.variantesMap.set(vKey, (grupo.variantesMap.get(vKey) || 0) + cant);
    }

    return Array.from(grupos.values());
  }

  function armarMensajePedido(items, totales) {
    const grupos = agruparItemsParaMensaje(items);
    const sep = "━━━━━━━━━━━━━━";

    const lineas = grupos.map((g, idx) => {
      const entradas = Array.from(g.variantesMap.entries());
      const soloSinEspecificar = entradas.length === 1 && entradas[0][0] === "__SIN_ESPECIFICAR__";
      const soloUnaVariante = entradas.length === 1 && entradas[0][0] !== "__SIN_ESPECIFICAR__";

      let variantesTexto = "";
      if (soloUnaVariante) {
        variantesTexto = `\n   └ ${entradas[0][0]}`;
      } else if (!soloSinEspecificar) {
        const partes = entradas.map(([vKey, cant]) =>
          vKey === "__SIN_ESPECIFICAR__" ? `${cant}x sin especificar` : `${cant}x ${vKey}`
        );
        variantesTexto = `\n   └ ${partes.join(" · ")}`;
      }

      return `${idx + 1}. *${g.cantidadTotal}x ${g.nombre}* — $${g.subtotal.toFixed(2)} ${g.moneda}${variantesTexto}`;
    });

    const tieneUSD = totales.subtotalUSD > 0;
    const tieneCUP = totales.subtotalCUP > 0;

    const mensaje = [
      "✨ *D&D Glow* 🇨🇺 — Nuevo pedido",
      sep,
      `📦 *Total de piezas:* ${totales.totalUnidades}`,
      "🛍️ *Productos:*",
      ...lineas,
      "",
      sep
    ];

    if (totales.quiereMensajeria) {
      mensaje.push(`🏍️ *Mensajería:* Sí (${totales.zonaNombre}) — $${totales.envioMonto} ${totales.envioMoneda}`);
      mensaje.push("");
      mensaje.push("💳 *Resumen de totales:*");
      if (totales.envioMoneda === "CUP") {
        if (tieneCUP) {
          mensaje.push(`• Subtotal CUP: $${totales.subtotalCUP.toFixed(2)} CUP`);
          mensaje.push(`• *Total CUP (con envío): $${totales.totalCUPConEnvio.toFixed(2)} CUP*`);
        } else {
          mensaje.push(`• *Envío CUP: $${totales.envioCUP.toFixed(2)} CUP*`);
        }
        if (tieneUSD) {
          mensaje.push(`• *Total USD: $${totales.subtotalUSD.toFixed(2)} USD*`);
        }
      } else {
        if (tieneUSD) {
          mensaje.push(`• Subtotal USD: $${totales.subtotalUSD.toFixed(2)} USD`);
          mensaje.push(`• *Total USD (con envío): $${totales.totalUSDConEnvio.toFixed(2)} USD*`);
        } else {
          mensaje.push(`• *Envío USD: $${totales.envioUSD.toFixed(2)} USD*`);
        }
        if (tieneCUP) {
          mensaje.push(`• *Total CUP: $${totales.subtotalCUP.toFixed(2)} CUP*`);
        }
      }
    } else {
      mensaje.push("📍 *Entrega:* Coordinar recogida / sin mensajería");
      mensaje.push("");
      mensaje.push("💳 *Resumen de totales:*");
      if (tieneUSD) mensaje.push(`• *Total USD: $${totales.subtotalUSD.toFixed(2)} USD*`);
      if (tieneCUP) mensaje.push(`• *Total CUP: $${totales.subtotalCUP.toFixed(2)} CUP*`);
    }

    mensaje.push(
      sep,
      "¿Me confirman disponibilidad y coordinamos el pago/entrega? Gracias."
    );

    return mensaje.join("\n");
  }

  function esc(str) {
    return typeof escapeAtributoHTML === "function"
      ? escapeAtributoHTML(str)
      : String(str ?? "")
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
  }

  function actualizarContadorUI() {
    const items = leerCarrito();
    const total = items.reduce((acc, i) => acc + (Number(i.cantidad) || 0), 0);
    document.querySelectorAll("[data-carrito-contador]").forEach((el) => {
      el.textContent = String(total);
      el.style.display = total > 0 ? "inline-flex" : "none";
    });
  }

  function actualizarContadoresPorProducto() {
    document.querySelectorAll("[data-dnd-prod-id]").forEach((btn) => {
      const id = btn.getAttribute("data-dnd-prod-id");
      const cant = obtenerCantidadProductoEnCarrito(id);
      if (cant > 0) {
        btn.innerHTML = `🛒 Añadir al carrito <span class="dnd-prod-badge" style="margin-left:.35rem;padding:.1rem .45rem;border-radius:999px;background:rgba(0,0,0,.22);font-weight:700;">${cant}</span>`;
        btn.classList.add("en-carrito");
      } else {
        btn.textContent = "🛒 Añadir al carrito";
        btn.classList.remove("en-carrito");
      }
    });
  }

  function mostrarToastCarrito(texto) {
    let toast = document.getElementById("dnd-carrito-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "dnd-carrito-toast";
      toast.className = "dnd-carrito-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = texto;
    toast.classList.add("visible");
    clearTimeout(mostrarToastCarrito._timer);
    mostrarToastCarrito._timer = setTimeout(() => {
      toast.classList.remove("visible");
    }, 2000);
  }

  function asegurarShellCarrito() {
    if (!document.getElementById("dnd-carrito-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "dnd-carrito-btn";
      btn.className = "dnd-carrito-btn";
      btn.setAttribute("aria-label", "Abrir carrito de compras");
      btn.innerHTML = `🛒 <span class="dnd-carrito-badge" data-carrito-contador>0</span>`;
      btn.addEventListener("click", abrirPanelCarrito);
      document.body.appendChild(btn);
    }

    if (!document.getElementById("dnd-carrito-backdrop")) {
      const backdrop = document.createElement("div");
      backdrop.id = "dnd-carrito-backdrop";
      backdrop.className = "dnd-carrito-backdrop";
      backdrop.addEventListener("click", cerrarPanelCarrito);
      document.body.appendChild(backdrop);
    }

    if (!document.getElementById("dnd-carrito-drawer")) {
      const drawer = document.createElement("aside");
      drawer.id = "dnd-carrito-drawer";
      drawer.className = "dnd-carrito-drawer";
      drawer.setAttribute("aria-label", "Carrito de compras");
      drawer.innerHTML = `
        <div class="dnd-carrito-header">
          <h3>Tu carrito · D&amp;D Glow</h3>
          <button type="button" id="dnd-carrito-cerrar" class="dnd-carrito-cerrar" aria-label="Cerrar">✕</button>
        </div>
        <div id="dnd-carrito-items" class="dnd-carrito-items"></div>
        <div id="dnd-carrito-footer" class="dnd-carrito-footer"></div>
      `;
      document.body.appendChild(drawer);
      drawer.querySelector("#dnd-carrito-cerrar").addEventListener("click", cerrarPanelCarrito);
    }
  }

  function abrirPanelCarrito() {
    asegurarShellCarrito();
    renderPanelCarrito();
    cargarMensajeriaRemota(true);
    document.getElementById("dnd-carrito-backdrop").classList.add("abierto");
    document.getElementById("dnd-carrito-drawer").classList.add("abierto");
  }

  function cerrarPanelCarrito() {
    document.getElementById("dnd-carrito-backdrop")?.classList.remove("abierto");
    document.getElementById("dnd-carrito-drawer")?.classList.remove("abierto");
  }

  function renderTotalesHTML(totales) {
    const tieneUSD = totales.subtotalUSD > 0;
    const tieneCUP = totales.subtotalCUP > 0;
    const filas = [];

    if (totales.quiereMensajeria) {
      if (totales.envioMoneda === "CUP") {
        if (tieneCUP) {
          filas.push(`<div><span>Subtotal CUP</span><strong>$${totales.subtotalCUP.toFixed(2)} CUP</strong></div>`);
          filas.push(`<div><span>Mensajería (${esc(totales.zonaNombre)})</span><strong>$${totales.envioCUP} CUP</strong></div>`);
          filas.push(`<div class="total-destacado"><span>Total CUP (con envío)</span><strong>$${totales.totalCUPConEnvio.toFixed(2)} CUP</strong></div>`);
          if (tieneUSD) {
            filas.push(`<div class="total-destacado"><span>Total USD</span><strong>$${totales.subtotalUSD.toFixed(2)} USD</strong></div>`);
          }
        } else if (tieneUSD) {
          filas.push(`<div><span>Subtotal USD</span><strong>$${totales.subtotalUSD.toFixed(2)} USD</strong></div>`);
          filas.push(`<div><span>Mensajería (${esc(totales.zonaNombre)})</span><strong>$${totales.envioCUP} CUP</strong></div>`);
          filas.push(`<div class="total-destacado"><span>Total USD</span><strong>$${totales.subtotalUSD.toFixed(2)} USD</strong></div>`);
        }
      } else {
        if (tieneUSD) {
          filas.push(`<div><span>Subtotal USD</span><strong>$${totales.subtotalUSD.toFixed(2)} USD</strong></div>`);
          filas.push(`<div><span>Mensajería (${esc(totales.zonaNombre)})</span><strong>$${totales.envioUSD} USD</strong></div>`);
          filas.push(`<div class="total-destacado"><span>Total USD (con envío)</span><strong>$${totales.totalUSDConEnvio.toFixed(2)} USD</strong></div>`);
        }
        if (tieneCUP) {
          filas.push(`<div class="total-destacado"><span>Total CUP</span><strong>$${totales.subtotalCUP.toFixed(2)} CUP</strong></div>`);
        }
      }
    } else {
      if (tieneUSD) {
        filas.push(`<div class="total-destacado"><span>Total USD</span><strong>$${totales.subtotalUSD.toFixed(2)} USD</strong></div>`);
      }
      if (tieneCUP) {
        filas.push(`<div class="total-destacado"><span>Total CUP</span><strong>$${totales.subtotalCUP.toFixed(2)} CUP</strong></div>`);
      }
    }

    return filas.join("");
  }

  function renderPanelCarrito() {
    const itemsCont = document.getElementById("dnd-carrito-items");
    const footCont = document.getElementById("dnd-carrito-footer");
    if (!itemsCont || !footCont) return;

    const items = leerCarrito();
    if (!items.length) {
      itemsCont.innerHTML = `<p class="dnd-carrito-vacio">Tu carrito está vacío. Agrega productos desde el catálogo o el detalle.</p>`;
      footCont.innerHTML = "";
      return;
    }

    itemsCont.innerHTML = items.map((item) => {
      const vText = normalizarVariantes(item.variantes);
      return `
        <div class="dnd-carrito-item" data-clave="${esc(item.clave)}">
          <img src="${esc(item.imagen)}" alt="${esc(item.nombre)}">
          <div class="dnd-carrito-info">
            <h4>${esc(item.nombre)}</h4>
            <small>${esc(vText || "Sin talla/color especificado")}</small>
            <div class="dnd-carrito-precio">$${Number(item.precio).toFixed(2)} ${esc(item.moneda)}</div>
            <div class="dnd-carrito-controles">
              <button type="button" data-accion="menos">−</button>
              <span>${item.cantidad}</span>
              <button type="button" data-accion="mas">+</button>
              <button type="button" class="quitar" data-accion="quitar">Quitar</button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    const totales = calcularTotales(items);
    const zonaActual = leerZonaEnvio();
    const opcionesZona = zonasEnvio.map(
      (z) => `<option value="${esc(z.lugar)}" ${z.lugar === zonaActual ? "selected" : ""}>${esc(z.lugar)} (+$${z.precio} ${esc(z.moneda)})</option>`
    ).join("");

    footCont.innerHTML = `
      <div class="dnd-envio-box" style="margin-bottom:.75rem;">
        <label class="dnd-envio-label" style="display:flex;align-items:center;gap:.45rem;cursor:pointer;">
          <input type="checkbox" id="dnd-check-mensajeria" ${totales.quiereMensajeria ? "checked" : ""}>
          <span>🏍️ Solicitar mensajería (aplica a cualquier pedido)</span>
        </label>
        ${totales.quiereMensajeria ? `
          <label class="dnd-envio-label" for="dnd-select-zona" style="display:block;margin-top:.45rem;">Destino de entrega:</label>
          <select id="dnd-select-zona" class="dnd-select-zona">${opcionesZona}</select>
        ` : ""}
      </div>
      <div class="dnd-totales">
        ${renderTotalesHTML(totales)}
      </div>
      <button type="button" id="dnd-enviar-wa" class="dnd-btn-enviar-wa">💬 Enviar pedido por WhatsApp</button>
      <button type="button" id="dnd-vaciar-carrito" class="dnd-btn-vaciar">Vaciar carrito</button>
    `;

    footCont.querySelector("#dnd-check-mensajeria")?.addEventListener("change", (e) => {
      guardarQuiereMensajeria(e.target.checked);
      renderPanelCarrito();
    });

    footCont.querySelector("#dnd-select-zona")?.addEventListener("change", (e) => {
      localStorage.setItem(ENVIO_STORAGE_KEY, e.target.value);
      renderPanelCarrito();
    });

    footCont.querySelector("#dnd-enviar-wa").addEventListener("click", () => {
      const msg = armarMensajePedido(items, calcularTotales(items));
      if (typeof abrirSelectorWhatsApp === "function") {
        abrirSelectorWhatsApp(msg);
      } else if (typeof WHATSAPP !== "undefined") {
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      }
    });

    footCont.querySelector("#dnd-vaciar-carrito").addEventListener("click", vaciarCarrito);
  }

  function inyectarBotonesEnTarjetas() {
    if (!Array.isArray(productos) || !productos.length) return;
    const mapa = new Map(productos.map((p) => [String(p.id).trim(), p]));

    document.querySelectorAll(".card-producto, [data-producto-id]").forEach((card) => {
      if (card.querySelector(".dnd-btn-add-card")) return;

      let id = card.getAttribute("data-producto-id") || card.dataset.id || "";
      if (!id) {
        const enlace = card.querySelector('a[href*="id="], a[href*="producto.html"]');
        if (enlace) {
          try {
            const url = new URL(enlace.getAttribute("href"), window.location.href);
            id = url.searchParams.get("id") || "";
          } catch (_) {}
        }
      }

      const prod = mapa.get(String(id).trim());
      if (!prod || prod.disponible === false || Number(prod.stock) === 0) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dnd-btn-add-card";
      btn.setAttribute("data-dnd-prod-id", String(prod.id));
      btn.textContent = "🛒 Añadir al carrito";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        agregarAlCarrito(prod, { cantidad: 1 });
      });

      const btnWa = card.querySelector(".btn-wa, [data-wa-mensaje]");
      if (btnWa && btnWa.parentNode === card) {
        card.insertBefore(btn, btnWa);
      } else {
        card.appendChild(btn);
      }
    });
  }

  function inyectarBotonEnDetalle() {
    const detalle = document.getElementById("detalle");
    if (!detalle || detalle.querySelector(".dnd-btn-add-detalle")) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!id || !Array.isArray(productos)) return;
    const prod = productos.find((p) => String(p.id).trim() === String(id).trim());
    if (!prod || prod.disponible === false || Number(prod.stock) === 0) return;

    const ancla = detalle.querySelector(".btn-wa.grande") || detalle.querySelector(".bloque-mensajeria-producto") || detalle.querySelector(".info");
    if (!ancla) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dnd-btn-add-detalle";
    btn.setAttribute("data-dnd-prod-id", String(prod.id));
    btn.textContent = "🛒 Añadir al carrito";
    btn.addEventListener("click", () => {
      const tallaActiva =
        detalle.querySelector('.opcion-btn[data-tipo="talla"].activo')?.getAttribute("data-valor") ||
        detalle.querySelector('[data-variante="talla"].activo, .opcion-btn[data-talla].activo')?.textContent?.trim() ||
        "";
      const colorActiva =
        detalle.querySelector('.opcion-btn[data-tipo="color"].activo')?.getAttribute("data-valor") ||
        detalle.querySelector('[data-variante="color"].activo, .opcion-btn[data-color].activo')?.textContent?.trim() ||
        "";
      const variantes = (tallaActiva || colorActiva) ? { talla: tallaActiva, color: colorActiva } : null;
      agregarAlCarrito(prod, { cantidad: 1, variantes });
    });

    if (ancla.classList.contains("btn-wa") && ancla.parentNode) {
      ancla.parentNode.insertBefore(btn, ancla);
    } else {
      ancla.appendChild(btn);
    }
  }

  document.addEventListener("click", (e) => {
    const itemEl = e.target.closest(".dnd-carrito-item");
    const accionBtn = e.target.closest("[data-accion]");
    if (!itemEl || !accionBtn) return;
    const clave = itemEl.getAttribute("data-clave");
    const accion = accionBtn.getAttribute("data-accion");
    if (accion === "mas") cambiarCantidad(clave, 1);
    if (accion === "menos") cambiarCantidad(clave, -1);
    if (accion === "quitar") eliminarItem(clave);
  });

  let refrescoProgramado = null;
  function refrescarIntegraciones() {
    clearTimeout(refrescoProgramado);
    refrescoProgramado = setTimeout(() => {
      inyectarBotonesEnTarjetas();
      inyectarBotonEnDetalle();
      actualizarContadoresPorProducto();
      actualizarContadorUI();
    }, 50);
  }

  function sincronizarDesdeStorage() {
    actualizarContadorUI();
    actualizarContadoresPorProducto();
    const drawerAbierto = document.getElementById("dnd-carrito-drawer")?.classList.contains("abierto");
    if (drawerAbierto) {
      renderPanelCarrito();
    }
    refrescarIntegraciones();
  }

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      asegurarShellCarrito();
    }
    sincronizarDesdeStorage();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      sincronizarDesdeStorage();
    }
  });

  window.addEventListener("storage", (event) => {
    if (
      event.key === CARRITO_STORAGE_KEY ||
      event.key === ENVIO_STORAGE_KEY ||
      event.key === ENVIO_ACTIVO_KEY
    ) {
      sincronizarDesdeStorage();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    asegurarShellCarrito();
    cargarMensajeriaRemota(true);
    refrescarIntegraciones();
    setTimeout(refrescarIntegraciones, 250);

    document.querySelectorAll("#catalogo, #destacados").forEach((grid) => {
      const obs = new MutationObserver(() => refrescarIntegraciones());
      obs.observe(grid, { childList: true, subtree: true });
    });
  });

  document.addEventListener("productosListos", refrescarIntegraciones);

  window.DNDCarrito = {
    agregar: agregarAlCarrito,
    abrir: abrirPanelCarrito,
    cerrar: cerrarPanelCarrito,
    vaciar: vaciarCarrito,
    items: leerCarrito,
    recargarMensajeria: () => cargarMensajeriaRemota(true)
  };
})();
