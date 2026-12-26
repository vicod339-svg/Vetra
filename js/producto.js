const VISTOS_STORAGE_KEY = "dndGlowVistosV1";
const MAX_VISTOS_GUARDADOS = 6;
const MAX_VISTOS_MOSTRAR = 4;

function leerVistosIds() {
  try {
    const raw = localStorage.getItem(VISTOS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch (_) {
    return [];
  }
}

function registrarVistoReciente(idProducto) {
  const id = String(idProducto ?? "").trim();
  if (!id) return;

  const actual = leerVistosIds();
  const siguiente = [id, ...actual.filter((x) => x !== id)].slice(0, MAX_VISTOS_GUARDADOS);

  try {
    localStorage.setItem(VISTOS_STORAGE_KEY, JSON.stringify(siguiente));
  } catch (_) {}
}

function pintarVistosRecientes(idActual, idsCategoriasActivas = []) {
  const seccion = document.getElementById("vistos-recientemente");
  const grid = document.getElementById("grid-vistos-recientemente");
  if (!seccion || !grid || !Array.isArray(productos) || !productos.length) return;

  const actualStr = String(idActual ?? "");
  const ids = leerVistosIds();

  const recientes = ids
    .filter((id) => id !== actualStr)
    .map((id) => productos.find((item) => String(item.id) === id))
    .filter((item) => {
      if (!item) return false;
      if (idsCategoriasActivas.length && !idsCategoriasActivas.includes(item.categoria)) return false;
      return true;
    })
    .slice(0, MAX_VISTOS_MOSTRAR);

  if (!recientes.length) {
    seccion.style.display = "none";
    grid.innerHTML = "";
    return;
  }

  const esc = (txt) =>
    typeof escapeAtributoHTML === "function"
      ? escapeAtributoHTML(String(txt ?? ""))
      : String(txt ?? "")
          .replace(/&/g, "&amp;")
          .replace(/"/g, "&quot;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

  grid.innerHTML = recientes
    .map((item) => {
      const img =
        (Array.isArray(item.imgs) && item.imgs[0]) ||
        item.imagen ||
        "00Portada.jpg";
      const precioTxt = typeof formatearPrecio === "function" ? formatearPrecio(item) : "";
      return `
        <a href="producto.html?id=${encodeURIComponent(item.id)}" class="tarjeta-producto" style="display:block;text-decoration:none;color:inherit;">
          <img src="${esc(img)}" alt="${esc(item.nombre)}" loading="lazy" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:10px;">
          <div style="margin-top:.5rem;font-weight:600;">${esc(item.nombre)}</div>
          ${precioTxt ? `<div style="font-size:.9rem;opacity:.85;">${esc(precioTxt)}</div>` : ""}
        </a>
      `;
    })
    .join("");

  seccion.style.display = "block";
}

function actualizarMetaProducto(prod) {
  if (!prod) return;
  const precioTxt = typeof formatearPrecio === "function" ? formatearPrecio(prod) : "";
  const titulo = `${prod.nombre} — D&D Glow`;
  const desc = `${prod.descripcion || "Disponible en D&D Glow"}${precioTxt ? ` · ${precioTxt}` : ""}`;
  const img = (Array.isArray(prod.imgs) && prod.imgs[0]) || prod.imagen || "00Portada.jpg";

  document.title = titulo;

  const setMeta = (selector, attr, valor) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement("meta");
      const propMatch = selector.match(/property="([^"]+)"/);
      const nameMatch = selector.match(/name="([^"]+)"/);
      if (propMatch) el.setAttribute("property", propMatch[1]);
      if (nameMatch) el.setAttribute("name", nameMatch[1]);
      document.head.appendChild(el);
    }
    el.setAttribute(attr, valor);
  };

  setMeta('meta[name="description"]', "content", desc);
  setMeta('meta[property="og:title"]', "content", titulo);
  setMeta('meta[property="og:description"]', "content", desc);
  setMeta('meta[property="og:image"]', "content", img);
  setMeta('meta[property="og:url"]', "content", window.location.href);
}

function resolverImagenPorColor(prod, color) {
  if (!prod || !color) return "";
  const colorNorm = String(color).trim().toLowerCase();

  if (prod.fotosPorColor && typeof prod.fotosPorColor === "object") {
    for (const [clave, valor] of Object.entries(prod.fotosPorColor)) {
      if (String(clave).trim().toLowerCase() === colorNorm) {
        if (Array.isArray(valor) && valor[0]) return String(valor[0]);
        if (typeof valor === "string" && valor.trim()) return valor.trim();
      }
    }
  }

  const imgs = Array.isArray(prod.imgs) ? prod.imgs : [];
  const match = imgs.find((src) => String(src).toLowerCase().includes(colorNorm));
  return match || "";
}

document.addEventListener("productosListos", async () => {
  const id = parseInt(new URLSearchParams(location.search).get("id"), 10);
  const p = productos.find(x => Number(x.id) === id);
  const cont = document.getElementById("detalle");
  if (!cont) return;

  const idsCategoriasActivas = categorias.map(c => c.id);
  const esValido = p && idsCategoriasActivas.includes(p.categoria);

  const MENSAJERIA_JSON_URL = "data/mensajeria.json";
  const MENSAJERIA_CACHE_KEY = "dndGlowMensajeriaCacheV1";

  function normalizarZonas(raw) {
    const lista = Array.isArray(raw?.mensajeria) ? raw.mensajeria : (Array.isArray(raw) ? raw : []);
    return lista
      .filter(z => z && z.activo !== false && String(z.lugar || z.zona || "").trim())
      .map((z, i) => ({
        id: String(z.id || i),
        lugar: String(z.lugar || z.zona).trim(),
        precio: Math.max(0, Number(z.precio ?? z.tarifa) || 0),
        moneda: z.moneda === "USD" ? "USD" : "CUP",
        activo: true
      }));
  }

  async function cargarZonasMensajeria() {
    try {
      const resp = await fetch(MENSAJERIA_JSON_URL, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const zonas = normalizarZonas(data);
      try {
        localStorage.setItem(MENSAJERIA_CACHE_KEY, JSON.stringify({ mensajeria: zonas }));
      } catch (_) {}
      return zonas;
    } catch (_) {
      try {
        const raw = localStorage.getItem(MENSAJERIA_CACHE_KEY);
        if (!raw) return [];
        return normalizarZonas(JSON.parse(raw));
      } catch (_) {
        return [];
      }
    }
  }

  const zonasMensajeria = await cargarZonasMensajeria();

  let tallaSeleccionada = "";
  let colorSeleccionado = "";
  let combinacionSeleccionada = null;
  let mensajeriaSeleccionada = null;

  function escaparTexto(texto) {
    if (typeof escapeAtributoHTML === "function") {
      return escapeAtributoHTML(String(texto));
    }
    return String(texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatearDescripcionHTML(texto) {
    if (!texto) return "";
    const escapado = escaparTexto(texto);

    const conSaltos = escapado
      .replace(/\\n/g, "\n")
      .replace(/\r\n/g, "\n")
      .replace(/:\s*-/g, ":\n- ")
      .replace(/\s+-(?=[A-Za-zÁÉÍÓÚáéíóúÑñ])/g, "\n- ");

    const lineas = conSaltos
      .split("\n")
      .map(l => l.trim())
      .filter(Boolean);

    const tieneVinetas = lineas.some(l => /^[-•*]\s*/.test(l));
    if (tieneVinetas) {
      const items = [];
      let cabecera = "";
      for (const l of lineas) {
        if (/^[-•*]\s*/.test(l)) {
          items.push(`<li>${l.replace(/^[-•*]\s*/, "")}</li>`);
        } else if (items.length === 0) {
          cabecera += (cabecera ? "<br>" : "") + l;
        } else {
          items[items.length - 1] = items[items.length - 1].replace(
            /<\/li>$/,
            `<br>${l}</li>`
          );
        }
      }
      return `${cabecera ? `<p class="desc-cabecera">${cabecera}</p>` : ""}<ul class="lista-descripcion">${items.join("")}</ul>`;
    }

    return `<p class="descripcion-producto">${conSaltos.replace(/\n/g, "<br>")}</p>`;
  }

  function formatearMonto(num, moneda = "CUP") {
    return "$" + Number(num || 0).toLocaleString("en-US") + ` ${moneda === "USD" ? "USD" : "CUP"}`;
  }

  function obtenerInfoPrecioProducto(prod) {
    if (!prod) return { monto: null, moneda: null, textoOriginal: "" };

    const textoFormateado = typeof formatearPrecio === "function" ? formatearPrecio(prod) : "";
    const textoCrudo = String(prod.moneda || prod.divisa || textoFormateado || prod.precio || "");
    const upper = textoCrudo.toUpperCase();

    let moneda = "CUP";
    if (upper.includes("USD") || upper.includes("US$") || upper.includes("CUC")) {
      moneda = "USD";
    } else if (upper.includes("CUP") || upper.includes("MN")) {
      moneda = "CUP";
    }

    let monto = null;
    if (typeof prod.precio === "number" && Number.isFinite(prod.precio) && prod.precio > 0) {
      monto = prod.precio;
    } else {
      const fuente = textoFormateado || String(prod.precio || "");
      const limpio = fuente.replace(/[^\d.,]/g, "").replace(/,/g, "");
      const num = Number(limpio);
      monto = Number.isFinite(num) && num > 0 ? num : null;
    }

    const textoOriginal = textoFormateado || (monto ? `$${monto.toLocaleString("en-US")} ${moneda}` : "");
    return { monto, moneda, textoOriginal };
  }

  function construirTextoExtra() {
    let textoExtra = "";
    if (tallaSeleccionada || colorSeleccionado) {
      textoExtra += " - ";
      if (tallaSeleccionada) textoExtra += `Talla: ${tallaSeleccionada} `;
      if (colorSeleccionado) textoExtra += `Color: ${colorSeleccionado}`;
    }
    if (mensajeriaSeleccionada) {
      const monedaEnvio = mensajeriaSeleccionada.moneda === "USD" ? "USD" : "CUP";
      const infoPrecio = obtenerInfoPrecioProducto(p);
      const tarifaTexto = formatearMonto(mensajeriaSeleccionada.precio, monedaEnvio);
      textoExtra += ` | Mensajería: ${mensajeriaSeleccionada.lugar} (${tarifaTexto})`;

      if (infoPrecio.monto && infoPrecio.moneda === monedaEnvio) {
        textoExtra += ` | Total estimado: ${formatearMonto(infoPrecio.monto + mensajeriaSeleccionada.precio, monedaEnvio)}`;
      }
    }
    return textoExtra.trim();
  }

  if (!esValido) {
    cont.innerHTML = "<p style='padding:3rem;text-align:center;font-size:1.2rem;'>Producto no encontrado o ya no está disponible.</p>";
    pintarVistosRecientes(id, idsCategoriasActivas);
  } else {
    registrarVistoReciente(p.id);
    actualizarMetaProducto(p);
    pintarVistosRecientes(p.id, idsCategoriasActivas);

    const combinaciones = Array.isArray(p.variantes?.combinaciones)
      ? p.variantes.combinaciones
      : [];

    let htmlVariantes = "";
    if (combinaciones.length > 0) {
      htmlVariantes += `
        <div class="grupo-variante">
          <p class="etiqueta-variante">Combinaciones disponibles:</p>
          <div class="opciones-variante" style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            ${combinaciones.map((c, idx) => {
              const stockCombo = Math.max(0, Number(c.stock) || 0);
              const etiqueta = [c.talla, c.color].filter(Boolean).join(" · ") || "Estándar";
              return `
                <button
                  type="button"
                  class="opcion-btn opcion-combo"
                  data-combo-index="${idx}"
                  data-talla="${escaparTexto(c.talla || "")}"
                  data-color="${escaparTexto(c.color || "")}"
                  data-stock="${stockCombo}"
                  ${stockCombo <= 0 ? "disabled" : ""}
                >
                  ${escaparTexto(etiqueta)}${stockCombo <= 0 ? " (Agotado)" : ""}
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `;
    } else if (p.variantes) {
      if (p.variantes.tallas) {
        htmlVariantes += `
          <div class="grupo-variante">
            <p class="etiqueta-variante">Talla:</p>
            <div class="opciones-variante">
              ${p.variantes.tallas.map(t => `<button type="button" class="opcion-btn" data-tipo="talla" data-valor="${escaparTexto(t)}">${escaparTexto(t)}</button>`).join("")}
            </div>
          </div>
        `;
      }
      if (p.variantes.colores) {
        htmlVariantes += `
          <div class="grupo-variante">
            <p class="etiqueta-variante">Color:</p>
            <div class="opciones-variante">
              ${p.variantes.colores.map(c => `<button type="button" class="opcion-btn" data-tipo="color" data-valor="${escaparTexto(c)}">${escaparTexto(c)}</button>`).join("")}
            </div>
          </div>
        `;
      }
    }

    const tieneZonas = zonasMensajeria.length > 0;
    const htmlMensajeria = `
      <div class="bloque-mensajeria-producto">
        <div class="mensajeria-badge">🏍️ Servicio de mensajería disponible</div>
        <label for="select-mensajeria-producto" class="mensajeria-label">
          Selecciona el lugar y su tarifa:
        </label>
        <select id="select-mensajeria-producto" class="select-mensajeria-producto" ${tieneZonas ? "" : "disabled"}>
          <option value="">${tieneZonas ? "Sin mensajería / Coordinar recogida" : "Zonas no disponibles temporalmente"}</option>
          ${zonasMensajeria.map((z, i) => `
            <option value="${i}">${escaparTexto(z.lugar)} — ${formatearMonto(z.precio, z.moneda)}</option>
          `).join("")}
        </select>
        <p id="resumen-mensajeria-producto" class="resumen-mensajeria-producto">
          ${tieneZonas ? "Pago al recibir · Elige tu zona para calcular el envío." : "Consulta la tarifa de envío por WhatsApp."}
        </p>
      </div>
    `;

    const imgs = Array.isArray(p.imgs) ? p.imgs : [];
    let htmlMiniaturas = "";
    if (imgs.length > 1) {
      htmlMiniaturas = `
        <div class="galeria-miniaturas">
          ${imgs.map((img, index) => `
            <img src="${escaparTexto(img)}" class="miniatura ${index === 0 ? "activa" : ""}" data-index="${index}" alt="Miniatura ${index + 1}">
          `).join("")}
        </div>
      `;
    }

    const oferta = typeof obtenerInfoOferta === "function"
      ? obtenerInfoOferta(p)
      : { enOferta: false, anteriorFmt: "", porcentaje: 0 };

    const htmlPrecioDetalle = oferta.enOferta
      ? `<div class="bloque-precio-oferta">
           <span class="badge-oferta">-${oferta.porcentaje}%</span>
           <p class="precio">${formatearPrecio(p)}</p>
           <del class="precio-anterior">${escaparTexto(oferta.anteriorFmt)}</del>
         </div>`
      : `<p class="precio">${formatearPrecio(p)}</p>`;

    const msgInicial = escaparTexto(textoWhatsAppProducto(p));

    cont.innerHTML = `
      <div class="galeria-contenedor">
        <img src="${escaparTexto(imgs[0] || "00Portada.jpg")}" id="img-principal" class="img-principal" alt="${escaparTexto(p.nombre)}">
        ${htmlMiniaturas}
      </div>

      <div class="info">
        <div class="titulo-con-favorito">
          <h2>${escaparTexto(p.nombre)}</h2>
        </div>
        ${htmlPrecioDetalle}
        <p id="estado-stock-producto" class="estado ${claseStock(p)}">${textoStock(p)}</p>
        <div class="descripcion-producto">${formatearDescripcionHTML(p.descripcion)}</div>
        ${htmlVariantes}
        ${htmlMensajeria}
        ${p.disponible && p.stock > 0
          ? `
            <button type="button" id="btn-add-carrito-detalle" class="dnd-btn-add-detalle" data-dnd-prod-id="${escaparTexto(p.id)}">🛒 Añadir al carrito</button>
            <a href="${linkWhatsApp(p)}" id="btn-wa-dinamico" data-wa-mensaje="${msgInicial}" target="_blank" rel="noopener" class="btn-wa grande">💬 Consultar por WhatsApp</a>
          `
          : `<button class="btn-deshabilitado" disabled>No disponible</button>`}
      </div>
    `;

    const imgPrincipal = document.getElementById("img-principal");
    const miniaturas = document.querySelectorAll(".miniatura");
    let indiceFotoActual = 0;

    function seleccionarFotoPorSrc(src) {
      if (!imgPrincipal || !src) return;
      imgPrincipal.src = src;
      const idx = imgs.findIndex((x) => String(x) === String(src));
      if (idx >= 0) indiceFotoActual = idx;
      miniaturas.forEach((m, i) => m.classList.toggle("activa", i === indiceFotoActual));
    }

    miniaturas.forEach(mini => {
      mini.addEventListener("click", (e) => {
        const idx = Number(e.currentTarget.getAttribute("data-index")) || 0;
        seleccionarFotoPorSrc(imgs[idx] || e.currentTarget.src);
      });
    });

    if (imgPrincipal && imgs.length > 1) {
      let touchStartX = 0;
      imgPrincipal.addEventListener("touchstart", (e) => {
        touchStartX = e.changedTouches?.[0]?.clientX || 0;
      }, { passive: true });
      imgPrincipal.addEventListener("touchend", (e) => {
        const touchEndX = e.changedTouches?.[0]?.clientX || 0;
        const delta = touchEndX - touchStartX;
        if (Math.abs(delta) < 35) return;
        const siguiente = delta < 0
          ? (indiceFotoActual + 1) % imgs.length
          : (indiceFotoActual - 1 + imgs.length) % imgs.length;
        seleccionarFotoPorSrc(imgs[siguiente]);
      }, { passive: true });
    }

    const botonesCombo = document.querySelectorAll(".opcion-combo");
    const botonesOpcion = document.querySelectorAll(".opcion-btn:not(.opcion-combo)");
    const estadoStockEl = document.getElementById("estado-stock-producto");
    const selectMensajeria = document.getElementById("select-mensajeria-producto");
    const resumenMensajeria = document.getElementById("resumen-mensajeria-producto");
    const btnWa = document.getElementById("btn-wa-dinamico");
    const btnAddCarrito = document.getElementById("btn-add-carrito-detalle");

    function actualizarWhatsAppYResumen() {
      const infoPrecio = obtenerInfoPrecioProducto(p);

      if (estadoStockEl && combinacionSeleccionada) {
        const stockCombo = Math.max(0, Number(combinacionSeleccionada.stock) || 0);
        if (stockCombo <= 0) {
          estadoStockEl.textContent = "❌ Agotado";
          estadoStockEl.className = "estado agotado";
        } else if (stockCombo <= 5) {
          estadoStockEl.textContent = `🔥 ¡Solo quedan ${stockCombo} en esta combinación!`;
          estadoStockEl.className = "estado poco-stock";
        } else {
          estadoStockEl.textContent = "✅ Disponible";
          estadoStockEl.className = "estado disponible";
        }
      }

      if (resumenMensajeria) {
        if (mensajeriaSeleccionada) {
          const monedaEnvio = mensajeriaSeleccionada.moneda === "USD" ? "USD" : "CUP";
          const tarifaTexto = formatearMonto(mensajeriaSeleccionada.precio, monedaEnvio);
          if (infoPrecio.monto && infoPrecio.moneda === monedaEnvio) {
            const totalTexto = formatearMonto(infoPrecio.monto + mensajeriaSeleccionada.precio, monedaEnvio);
            resumenMensajeria.innerHTML = `Envío a <strong>${escaparTexto(mensajeriaSeleccionada.lugar)}</strong>: <strong>${tarifaTexto}</strong> · Total estimado: <strong>${totalTexto}</strong>`;
          } else {
            resumenMensajeria.innerHTML = `Envío a <strong>${escaparTexto(mensajeriaSeleccionada.lugar)}</strong>: <strong>${tarifaTexto}</strong> · Pago al recibir.`;
          }
        } else {
          resumenMensajeria.textContent = tieneZonas
            ? "Pago al recibir · Elige tu zona para calcular el envío."
            : "Consulta la tarifa de envío por WhatsApp.";
        }
      }

      if (btnWa) {
        const textoExtra = construirTextoExtra();
        const msgActualizado = textoWhatsAppProducto(p, textoExtra ? " " + textoExtra : "");
        btnWa.href = linkWhatsApp(p, textoExtra ? " " + textoExtra : "");
        btnWa.setAttribute("data-wa-mensaje", msgActualizado);
      }
    }

    botonesCombo.forEach(btn => {
      btn.addEventListener("click", (e) => {
        const idx = Number(e.currentTarget.getAttribute("data-combo-index"));
        const combo = combinaciones[idx];
        if (!combo || (Number(combo.stock) || 0) <= 0) return;

        botonesCombo.forEach(b => b.classList.remove("activo"));
        e.currentTarget.classList.add("activo");

        combinacionSeleccionada = combo;
        tallaSeleccionada = combo.talla || "";
        colorSeleccionado = combo.color || "";

        const fotoColor = resolverImagenPorColor(p, colorSeleccionado);
        if (fotoColor) seleccionarFotoPorSrc(fotoColor);

        actualizarWhatsAppYResumen();
      });
    });

    if (botonesCombo.length > 0) {
      const primerDisponible = Array.from(botonesCombo).find(b => !b.disabled);
      if (primerDisponible) primerDisponible.click();
    }

    botonesOpcion.forEach(btn => {
      btn.addEventListener("click", (e) => {
        const el = e.currentTarget;
        const tipo = el.getAttribute("data-tipo");
        const valor = el.getAttribute("data-valor");
        const hermanos = el.parentElement.querySelectorAll(".opcion-btn");
        hermanos.forEach(h => h.classList.remove("activo"));
        el.classList.add("activo");

        if (tipo === "talla") tallaSeleccionada = valor;
        if (tipo === "color") {
          colorSeleccionado = valor;
          const fotoColor = resolverImagenPorColor(p, colorSeleccionado);
          if (fotoColor) seleccionarFotoPorSrc(fotoColor);
        }

        actualizarWhatsAppYResumen();
      });
    });

    if (selectMensajeria) {
      selectMensajeria.addEventListener("change", (e) => {
        const idx = e.target.value;
        mensajeriaSeleccionada = idx !== "" ? zonasMensajeria[Number(idx)] : null;
        actualizarWhatsAppYResumen();
      });
    }

    if (btnAddCarrito) {
      btnAddCarrito.addEventListener("click", () => {
        const variantes = (tallaSeleccionada || colorSeleccionado)
          ? {
              talla: tallaSeleccionada,
              color: colorSeleccionado,
              ...(combinacionSeleccionada ? { stockCombinacion: Number(combinacionSeleccionada.stock) || 0 } : {})
            }
          : null;

        if (window.DNDCarrito && typeof window.DNDCarrito.agregar === "function") {
          window.DNDCarrito.agregar(p, { cantidad: 1, variantes });
        }
      });
    }

    document.dispatchEvent(new Event("detalleProductoListo"));
  }
});
