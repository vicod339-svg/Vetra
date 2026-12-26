(() => {
  const TASAS_JSON_URL = "data/tasas.json";
  const TASAS_CACHE_KEY = "dndGlowTasasCacheV1";
  const MONEDA_VISTA_KEY = "dndGlowMonedaVistaV1"; // "ORIGINAL" | "USD" | "CUP"

  let estadoTasas = leerCache() || {
    fuente: "elTOQUE (referencia)",
    actualizado: "",
    tasas: { USD: 970, EUR: 1010 }
  };

  function leerCache() {
    try {
      const raw = localStorage.getItem(TASAS_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function guardarCache(data) {
    try {
      localStorage.setItem(TASAS_CACHE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function normalizarTasas(raw) {
    const t = raw?.tasas || raw || {};
    const usd = Number(t.USD ?? t.usd);
    const eur = Number(t.EUR ?? t.eur);
    return {
      fuente: String(raw?.fuente || "elTOQUE (referencia)"),
      actualizado: String(raw?.actualizado || ""),
      tasas: {
        USD: Number.isFinite(usd) && usd > 0 ? usd : (estadoTasas.tasas.USD || 970),
        EUR: Number.isFinite(eur) && eur > 0 ? eur : (estadoTasas.tasas.EUR || 1010)
      }
    };
  }

  async function cargarTasas() {
    try {
      const resp = await fetch(TASAS_JSON_URL, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      estadoTasas = normalizarTasas(data);
      guardarCache(estadoTasas);
      document.dispatchEvent(new CustomEvent("tasasListas", { detail: estadoTasas }));
    } catch (_) {
      // Mantiene caché o valores por defecto sin romper la tienda
    }
  }

  function obtenerMonedaVista() {
    const v = localStorage.getItem(MONEDA_VISTA_KEY);
    return v === "USD" || v === "CUP" ? v : "ORIGINAL";
  }

  function setMonedaVista(modo) {
    const normal = modo === "USD" || modo === "CUP" ? modo : "ORIGINAL";
    localStorage.setItem(MONEDA_VISTA_KEY, normal);
    document.dispatchEvent(new CustomEvent("monedaVistaCambiada", { detail: normal }));
  }

  function convertir(monto, desde, hacia) {
    const n = Number(monto);
    if (!Number.isFinite(n)) return 0;
    const o = String(desde || "USD").toUpperCase();
    const d = String(hacia || "CUP").toUpperCase();
    if (o === d) return n;

    const usdCup = Number(estadoTasas.tasas.USD) || 970;
    const eurCup = Number(estadoTasas.tasas.EUR) || 1010;
    const aCup = (val, mon) => (mon === "CUP" ? val : mon === "EUR" ? val * eurCup : val * usdCup);
    const desdeCup = (cup, mon) => (mon === "CUP" ? cup : mon === "EUR" ? cup / eurCup : cup / usdCup);

    return desdeCup(aCup(n, o), d);
  }

  function formatearEquivalencia(monto, monedaOrigen) {
    const o = monedaOrigen === "CUP" ? "CUP" : "USD";
    const destino = o === "USD" ? "CUP" : "USD";
    const conv = convertir(monto, o, destino);
    return destino === "CUP"
      ? `≈ ${Math.round(conv).toLocaleString("es-CU")} CUP`
      : `≈ $${conv.toFixed(2)} USD`;
  }

  cargarTasas();

  window.DNDTasas = {
    obtener: () => ({ ...estadoTasas, tasas: { ...estadoTasas.tasas } }),
    convertir,
    formatearEquivalencia,
    obtenerMonedaVista,
    setMonedaVista,
    recargar: cargarTasas
  };
})();
