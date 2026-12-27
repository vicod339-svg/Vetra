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

  function obtenerFotosDetalle(prod) {
    if (typeof normalizarImagenesProducto === "function") {
      const normalizadas = normalizarImagenesProducto(prod);
      if (normalizadas.length) return normalizadas;
    }
    const base = Array.isArray(prod?.imgs) ? prod.imgs.filter(Boolean) : [];
    return base.length ? base : ["00Portada.jpg"];
  }

  if (!esValido) {
    cont.innerHTML = "<p style='padding:3rem;text-align:center;font-size:1.2rem;'>Producto no encontrado o ya no está disponible.</p>";
  } else {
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

    const imgs = obtenerFotosDetalle(p);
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

    const htmlIndicador = imgs.length > 1
      ? `<span id="indicador-foto" class="indicador-foto-esquina" aria-live="polite">1/${imgs.length}</span>`
      : "";

    const msgInicial = escaparTexto(textoWhatsAppProducto(p));

    cont.innerHTML = `
      <div class="galeria-contenedor">
        <div id="marco-foto-principal" class="marco-foto-principal">
          <img src="${escaparTexto(imgs[0])}" id="img-principal" class="img-principal" alt="${escaparTexto(p.nombre)}" draggable="false">
          ${htmlIndicador}
        </div>
        ${htmlMiniaturas}
      </div>

      <div class="info">
        <div class="titulo-con-favorito">
          <h2>${escaparTexto(p.nombre)}</h2>
        </div>
        <p class="precio">${formatearPrecio(p)}</p>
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

    const marcoFoto = document.getElementById("marco-foto-principal");
    const imgPrincipal = document.getElementById("img-principal");
    const indicadorFoto = document.getElementById("indicador-foto");
    const miniaturas = Array.from(document.querySelectorAll(".miniatura"));
    let indiceActual = 0;

    function mostrarFoto(nuevoIndice) {
      if (!imgs.length || !imgPrincipal) return;
      const total = imgs.length;
      indiceActual = ((nuevoIndice % total) + total) % total;
      imgPrincipal.src = imgs[indiceActual];

      if (indicadorFoto) {
        indicadorFoto.textContent = `${indiceActual + 1}/${total}`;
      }

      miniaturas.forEach((m, i) => {
        m.classList.toggle("activa", i === indiceActual);
      });
    }

    miniaturas.forEach((mini, i) => {
      mini.addEventListener("click", () => {
        const idx = Number(mini.getAttribute("data-index"));
        mostrarFoto(Number.isFinite(idx) ? idx : i);
      });
    });

    // Swipe táctil y arrastre horizontal sin carrusel automático
    if (marcoFoto && imgs.length > 1) {
      let inicioX = 0;
      let inicioY = 0;
      let arrastrando = false;
      let pointerIdActivo = null;
      const UMBRAL_SWIPE = 42;

      marcoFoto.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        inicioX = e.touches[0].clientX;
        inicioY = e.touches[0].clientY;
        arrastrando = true;
      }, { passive: true });

      marcoFoto.addEventListener("touchend", (e) => {
        if (!arrastrando || !e.changedTouches || !e.changedTouches.length) return;
        arrastrando = false;
        const dx = e.changedTouches[0].clientX - inicioX;
        const dy = e.changedTouches[0].clientY - inicioY;
        if (Math.abs(dx) > UMBRAL_SWIPE && Math.abs(dx) > Math.abs(dy) * 1.25) {
          mostrarFoto(dx < 0 ? indiceActual + 1 : indiceActual - 1);
        }
      }, { passive: true });

      marcoFoto.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") return;
        inicioX = e.clientX;
        inicioY = e.clientY;
        arrastrando = true;
        pointerIdActivo = e.pointerId;
      });

      marcoFoto.addEventListener("pointerup", (e) => {
        if (!arrastrando || e.pointerId !== pointerIdActivo) return;
        arrastrando = false;
        pointerIdActivo = null;
        const dx = e.clientX - inicioX;
        const dy = e.clientY - inicioY;
        if (Math.abs(dx) > UMBRAL_SWIPE && Math.abs(dx) > Math.abs(dy) * 1.25) {
          mostrarFoto(dx < 0 ? indiceActual + 1 : indiceActual - 1);
        }
      });

      marcoFoto.addEventListener("pointercancel", () => {
        arrastrando = false;
        pointerIdActivo = null;
      });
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
        if (tipo === "color") colorSeleccionado = valor;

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
