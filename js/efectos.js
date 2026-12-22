// ============================================
// EFECTOS VISUALES PREMIUM
// ============================================

document.addEventListener("DOMContentLoaded", () => {
  // 1. Scroll Reveal (Aparición suave)
  const observerOptions = { root: null, rootMargin: '0px', threshold: 0.1 };
  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  window.aplicarAnimacionesScroll = () => {
    const elementos = document.querySelectorAll('.card-categoria, .card-producto, .titulo-seccion');
    elementos.forEach(el => {
      el.classList.add('scroll-reveal');
      observer.observe(el);
    });
  };
  window.aplicarAnimacionesScroll();

  // 2. Efecto 3D Tilt en tarjetas (Solo PC)
  if (window.matchMedia("(hover: hover)").matches) {
    document.body.addEventListener('mousemove', (e) => {
      const card = e.target.closest('.card-producto');
      if (card) {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -4;
        const rotateY = ((x - centerX) / centerX) * 4;
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
      }
    });

    document.body.addEventListener('mouseout', (e) => {
      const card = e.target.closest('.card-producto');
      if (card) {
        card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)`;
      }
    });
  }

  // 3. Efecto Parallax en el Hero
  const hero = document.querySelector('.hero');
  if (hero) {
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const heroContent = hero.querySelector('.hero-content');
      if (heroContent && scrollY < window.innerHeight) {
        heroContent.style.transform = `translateY(${scrollY * 0.4}px)`;
        heroContent.style.opacity = 1 - (scrollY / 600);
      }
    });
  }

  // 4. Efecto "Latido" en el botón de Favoritos
  document.body.addEventListener('click', (e) => {
    const btnFav = e.target.closest('.btn-favorito');
    if (btnFav) {
      btnFav.classList.add('latido');
      setTimeout(() => btnFav.classList.remove('latido'), 300);
    }
  });
});

/* === Mensajería dentro del detalle de producto === */
(function () {
  const ZONAS_MENSAJERIA = [
    { zona: 'La Lisa', precio: 2000 },
    { zona: 'Marianao', precio: 2500 },
    { zona: 'Bauta', precio: 2500 },
    { zona: 'Playa', precio: 3000 },
    { zona: 'Cerro', precio: 3000 },
    { zona: 'San Miguel', precio: 3000 },
    { zona: 'Santa Fe', precio: 3000 },
    { zona: 'Caimito', precio: 3000 },
    { zona: 'Vedado o Nuevo Vedado', precio: 3500 },
    { zona: 'Centro Habana o Habana Vieja', precio: 3500 },
    { zona: 'Boyeros', precio: 3500 },
    { zona: 'Arroyo Naranjo', precio: 3500 },
    { zona: '10 de Octubre', precio: 3500 },
    { zona: 'Regla', precio: 4000 },
    { zona: 'Guanabacoa', precio: 4000 },
    { zona: 'Cotorro', precio: 4000 },
    { zona: 'Alamar', precio: 4500 }
  ];

  const WA_NUMERO = '5358568507';

  function parsearPrecio(texto) {
    if (!texto) return null;
    const limpio = texto.replace(/[^\d.,]/g, '').replace(/,/g, '');
    const num = Number(limpio);
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function formatearMonto(num) {
    return '$' + num.toLocaleString('en-US');
  }

  function iniciarMensajeriaEnProducto() {
    const infoContenedor = document.querySelector('.detalle .info');
    if (!infoContenedor || infoContenedor.querySelector('.bloque-mensajeria-producto')) {
      return;
    }

    const btnWa = infoContenedor.querySelector('.btn-wa');
    const tituloEl = infoContenedor.querySelector('h2');
    const precioEl = infoContenedor.querySelector('.precio');

    const bloque = document.createElement('div');
    bloque.className = 'bloque-mensajeria-producto';
    bloque.innerHTML = `
      <div class="mensajeria-badge">🚚 Servicio de mensajería disponible</div>
      <label for="selectMensajeriaProducto" class="mensajeria-label">
        Selecciona el lugar y su tarifa:
      </label>
      <select id="selectMensajeriaProducto" class="select-mensajeria-producto">
        <option value="">Sin mensajería / Coordinar recogida</option>
        ${ZONAS_MENSAJERIA.map(
          (z, i) => `<option value="${i}">${z.zona} — ${formatearMonto(z.precio)}</option>`
        ).join('')}
      </select>
      <p class="resumen-mensajeria-producto" id="resumenMensajeriaProducto">
        Pago al recibir · Elige tu zona para calcular el envío.
      </p>
    `;

    if (btnWa) {
      infoContenedor.insertBefore(bloque, btnWa);
    } else {
      infoContenedor.appendChild(bloque);
    }

    const selectEl = bloque.querySelector('#selectMensajeriaProducto');
    const resumenEl = bloque.querySelector('#resumenMensajeriaProducto');

    function actualizarEnlace() {
      const idx = selectEl.value;
      const zonaObj = idx !== '' ? ZONAS_MENSAJERIA[Number(idx)] : null;
      const nombreProducto = (tituloEl?.textContent || 'Producto').trim();
      const precioProducto = parsearPrecio(precioEl?.textContent || '');

      let textoWa = `Hola, me interesa: ${nombreProducto}`;
      if (zonaObj) {
        resumenEl.innerHTML = precioProducto
          ? `Envío a <strong>${zonaObj.zona}</strong>: <strong>${formatearMonto(zonaObj.precio)}</strong> · Total estimado: <strong>${formatearMonto(precioProducto + zonaObj.precio)}</strong>`
          : `Envío a <strong>${zonaObj.zona}</strong>: <strong>${formatearMonto(zonaObj.precio)}</strong> · Pago al recibir.`;
        textoWa += ` | Mensajería: ${zonaObj.zona} (${formatearMonto(zonaObj.precio)})`;
        if (precioProducto) {
          textoWa += ` | Total estimado: ${formatearMonto(precioProducto + zonaObj.precio)}`;
        }
      } else {
        resumenEl.textContent = 'Pago al recibir · Elige tu zona para calcular el envío.';
      }

      if (btnWa) {
        btnWa.href = `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(textoWa)}`;
        btnWa.target = '_blank';
      }
    }

    selectEl.addEventListener('change', actualizarEnlace);

    // Si tu detalle carga datos por JS de forma asíncrona, re-sincroniza al cambiar el DOM
    const observer = new MutationObserver(() => {
      if (!infoContenedor.contains(bloque)) {
        iniciarMensajeriaEnProducto();
      } else {
        actualizarEnlace();
      }
    });
    observer.observe(infoContenedor, { childList: true, subtree: true });

    actualizarEnlace();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarMensajeriaEnProducto);
  } else {
    iniciarMensajeriaEnProducto();
  }
})();
