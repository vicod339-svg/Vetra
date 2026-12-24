document.addEventListener("productosListos", () => {
  const id = parseInt(new URLSearchParams(location.search).get("id"));
  const p = productos.find(x => x.id === id);
  const cont = document.getElementById("detalle");

  const idsCategoriasActivas = categorias.map(c => c.id);
  const esValido = p && idsCategoriasActivas.includes(p.categoria);

  const ZONAS_MENSAJERIA = [
    { zona: "La Lisa", precio: 2000 },
    { zona: "Marianao", precio: 2500 },
    { zona: "Bauta", precio: 2500 },
    { zona: "Playa", precio: 3000 },
    { zona: "Cerro", precio: 3000 },
    { zona: "San Miguel", precio: 3000 },
    { zona: "Santa Fe", precio: 3000 },
    { zona: "Caimito", precio: 3000 },
    { zona: "Vedado o Nuevo Vedado", precio: 3500 },
    { zona: "Centro Habana o Habana Vieja", precio: 3500 },
    { zona: "Boyeros", precio: 3500 },
    { zona: "Arroyo Naranjo", precio: 3500 },
    { zona: "10 de Octubre", precio: 3500 },
    { zona: "Regla", precio: 4000 },
    { zona: "Guanabacoa", precio: 4000 },
    { zona: "Cotorro", precio: 4000 },
    { zona: "Alamar", precio: 4500 }
  ];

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

  function formatearCUP(num) {
    return "$" + num.toLocaleString("en-US") + " CUP";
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
      const infoPrecio = obtenerInfoPrecioProducto(p);
      const tarifaCup = formatearCUP(mensajeriaSeleccionada.precio);
      textoExtra += ` | Mensajería: ${mensajeriaSeleccionada.zona} (${tarifaCup})`;

      if (infoPrecio.monto && infoPrecio.moneda === "CUP") {
        textoExtra += ` | Total estimado: ${formatearCUP(infoPrecio.monto + mensajeriaSeleccionada.precio)}`;
      }
    }
    return textoExtra.trim();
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
              const estadoCombo = stockCombo > 0 ? `${stockCombo} disp.` : "Agotado";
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
                  ${escaparTexto(etiqueta)} (${escaparTexto(estadoCombo)})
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

    const htmlMensajeria = `
      <div class="bloque-mensajeria-producto">
        <div class="mensajeria-badge">🏍️ Servicio de mensajería disponible</div>
        <label for="select-mensajeria-producto" class="mensajeria-label">
          Selecciona el lugar y su tarifa (en CUP):
        </label>
        <select id="select-mensajeria-producto" class="select-mensajeria-producto">
          <option value="">Sin mensajería / Coordinar recogida</option>
          ${ZONAS_MENSAJERIA.map((z, i) => `
            <option value="${i}">${z.zona} — ${formatearCUP(z.precio)}</option>
          `).join("")}
        </select>
        <p id="resumen-mensajeria-producto" class="resumen-mensajeria-producto">
          Pago al recibir · Mensajería en CUP · Elige tu zona para calcular el envío.
        </p>
      </div>
    `;

    const imgs = Array.isArray(p.imgs) ? p.imgs : [];
    let htmlMiniaturas = "";
    if (imgs.length > 1) {
      htmlMiniaturas = `
        <div class="galeria-miniaturas">
          ${imgs.map((img, index) => `
            <img src="${img}" class="miniatura ${index === 0 ? "activa" : ""}" data-index="${index}" alt="Miniatura ${index + 1}">
          `).join("")}
        </div>
      `;
    }

    const msgInicial = escaparTexto(textoWhatsAppProducto(p));

    cont.innerHTML = `
      <div class="galeria-contenedor">
        <img src="${imgs[0] || "00Portada.jpg"}" id="img-principal" class="img-principal" alt="${escaparTexto(p.nombre)}">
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
            <a href="${linkWhatsApp(p)}" id="btn-wa-dinamico" data-wa-mensaje="${msgInicial}" target="_blank" class="btn-wa grande">💬 Consultar por WhatsApp</a>
          `
          : `<button class="btn-deshabilitado" disabled>No disponible</button>`}
      </div>
    `;

    const imgPrincipal = document.getElementById("img-principal");
    const miniaturas = document.querySelectorAll(".miniatura");
    miniaturas.forEach(mini => {
      mini.addEventListener("click", (e) => {
        imgPrincipal.src = e.target.src;
        miniaturas.forEach(m => m.classList.remove("activa"));
        e.target.classList.add("activa");
      });
    });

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
        const descCombo = [combinacionSeleccionada.talla, combinacionSeleccionada.color].filter(Boolean).join(" · ");
        estadoStockEl.textContent = stockCombo > 0
          ? `✅ Disponible (${stockCombo} en ${descCombo})`
          : `Agotado (${descCombo})`;
      }

      if (resumenMensajeria) {
        if (mensajeriaSeleccionada) {
          const tarifaCup = formatearCUP(mensajeriaSeleccionada.precio);
          if (infoPrecio.monto && infoPrecio.moneda === "CUP") {
            const totalCup = formatearCUP(infoPrecio.monto + mensajeriaSeleccionada.precio);
            resumenMensajeria.innerHTML = `Envío a <strong>${mensajeriaSeleccionada.zona}</strong>: <strong>${tarifaCup}</strong> · Total estimado: <strong>${totalCup}</strong>`;
          } else {
            resumenMensajeria.innerHTML = `Envío a <strong>${mensajeriaSeleccionada.zona}</strong>: <strong>${tarifaCup}</strong> · Pago al recibir.`;
          }
        } else {
          resumenMensajeria.textContent = "Pago al recibir · Mensajería en CUP · Elige tu zona para calcular el envío.";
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
        const tipo = e.target.getAttribute("data-tipo");
        const valor = e.target.getAttribute("data-valor");
        const hermanos = e.target.parentElement.querySelectorAll(".opcion-btn");
        hermanos.forEach(h => h.classList.remove("activo"));
        e.target.classList.add("activo");

        if (tipo === "talla") tallaSeleccionada = valor;
        if (tipo === "color") colorSeleccionado = valor;

        actualizarWhatsAppYResumen();
      });
    });

    if (selectMensajeria) {
      selectMensajeria.addEventListener("change", (e) => {
        const idx = e.target.value;
        mensajeriaSeleccionada = idx !== "" ? ZONAS_MENSAJERIA[Number(idx)] : null;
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
