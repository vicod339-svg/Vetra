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
  let mensajeriaSeleccionada = null;

  function formatearMonto(num) {
    return "$" + num.toLocaleString("en-US");
  }

  function obtenerPrecioBaseProducto(prod) {
    if (!prod) return null;
    if (typeof prod.precio === "number" && Number.isFinite(prod.precio) && prod.precio > 0) {
      return prod.precio;
    }
    const texto = typeof formatearPrecio === "function" ? formatearPrecio(prod) : String(prod.precio || "");
    const limpio = texto.replace(/[^\d.,]/g, "").replace(/,/g, "");
    const num = Number(limpio);
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function construirTextoExtra() {
    let textoExtra = "";
    if (tallaSeleccionada || colorSeleccionado) {
      textoExtra += " - ";
      if (tallaSeleccionada) textoExtra += `Talla: ${tallaSeleccionada} `;
      if (colorSeleccionado) textoExtra += `Color: ${colorSeleccionado}`;
    }
    if (mensajeriaSeleccionada) {
      const precioBase = obtenerPrecioBaseProducto(p);
      textoExtra += ` | Mensajería: ${mensajeriaSeleccionada.zona} (${formatearMonto(mensajeriaSeleccionada.precio)})`;
      if (precioBase) {
        textoExtra += ` | Total estimado: ${formatearMonto(precioBase + mensajeriaSeleccionada.precio)}`;
      }
    }
    return textoExtra.trim();
  }

  if (!esValido) {
    cont.innerHTML = "<p style='padding:3rem;text-align:center;font-size:1.2rem;'>Producto no encontrado o ya no está disponible.</p>";
  } else {
    let htmlVariantes = "";
    if (p.variantes) {
      if (p.variantes.tallas) {
        htmlVariantes += `
          <div class="grupo-variante">
            <p class="etiqueta-variante">Talla:</p>
            <div class="opciones-variante">
              ${p.variantes.tallas.map(t => `<button type="button" class="opcion-btn" data-tipo="talla" data-valor="${t}">${t}</button>`).join("")}
            </div>
          </div>
        `;
      }
      if (p.variantes.colores) {
        htmlVariantes += `
          <div class="grupo-variante">
            <p class="etiqueta-variante">Color:</p>
            <div class="opciones-variante">
              ${p.variantes.colores.map(c => `<button type="button" class="opcion-btn" data-tipo="color" data-valor="${c}">${c}</button>`).join("")}
            </div>
          </div>
        `;
      }
    }

    const htmlMensajeria = `
      <div class="bloque-mensajeria-producto">
        <div class="mensajeria-badge">🚚 Servicio de mensajería disponible</div>
        <label for="select-mensajeria-producto" class="mensajeria-label">
          Selecciona el lugar y su tarifa:
        </label>
        <select id="select-mensajeria-producto" class="select-mensajeria-producto">
          <option value="">Sin mensajería / Coordinar recogida</option>
          ${ZONAS_MENSAJERIA.map((z, i) => `
            <option value="${i}">${z.zona} — ${formatearMonto(z.precio)}</option>
          `).join("")}
        </select>
        <p id="resumen-mensajeria-producto" class="resumen-mensajeria-producto">
          Pago al recibir · Elige tu zona para calcular el envío.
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

    const msgInicial = escapeAtributoHTML(textoWhatsAppProducto(p));

    cont.innerHTML = `
      <div class="galeria-contenedor">
        <img src="${imgs[0] || "00Portada.jpg"}" id="img-principal" class="img-principal" alt="${p.nombre}">
        ${htmlMiniaturas}
      </div>
      
      <div class="info">
        <div class="titulo-con-favorito">
          <h2>${p.nombre}</h2>
        </div>
        <p class="precio">${formatearPrecio(p)}</p>
        <p class="estado ${claseStock(p)}">${textoStock(p)}</p>
        <p>${p.descripcion}</p>
        ${htmlVariantes}
        ${htmlMensajeria}
        ${p.disponible && p.stock > 0
          ? `<a href="${linkWhatsApp(p)}" id="btn-wa-dinamico" data-wa-mensaje="${msgInicial}" target="_blank" class="btn-wa grande">💬 Consultar por WhatsApp</a>`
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

    const botonesOpcion = document.querySelectorAll(".opcion-btn");
    const selectMensajeria = document.getElementById("select-mensajeria-producto");
    const resumenMensajeria = document.getElementById("resumen-mensajeria-producto");
    const btnWa = document.getElementById("btn-wa-dinamico");

    function actualizarWhatsAppYResumen() {
      const precioBase = obtenerPrecioBaseProducto(p);

      if (resumenMensajeria) {
        if (mensajeriaSeleccionada) {
          resumenMensajeria.innerHTML = precioBase
            ? `Envío a <strong>${mensajeriaSeleccionada.zona}</strong>: <strong>${formatearMonto(mensajeriaSeleccionada.precio)}</strong> · Total estimado: <strong>${formatearMonto(precioBase + mensajeriaSeleccionada.precio)}</strong>`
            : `Envío a <strong>${mensajeriaSeleccionada.zona}</strong>: <strong>${formatearMonto(mensajeriaSeleccionada.precio)}</strong> · Pago al recibir.`;
        } else {
          resumenMensajeria.textContent = "Pago al recibir · Elige tu zona para calcular el envío.";
        }
      }

      if (btnWa) {
        const textoExtra = construirTextoExtra();
        const msgActualizado = textoWhatsAppProducto(p, textoExtra ? " " + textoExtra : "");
        btnWa.href = linkWhatsApp(p, textoExtra ? " " + textoExtra : "");
        btnWa.setAttribute("data-wa-mensaje", msgActualizado);
      }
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
  }
});
