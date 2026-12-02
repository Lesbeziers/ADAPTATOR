// ============================================================
// FALDONES.JS — Faldón comercial de AFILIACIONES
// ============================================================
//
// Cada formato de AFILIACIONES lleva encima de todo un faldón comercial de
// diseño fijo. El diseñador lo entrega como PNG del tamaño EXACTO de la pieza
// (transparente salvo el faldón), así que se pinta en (0,0) a tamaño completo:
// no hay coordenadas que mantener. El rediseño (un par de veces al año) es
// sustituir los PNG con el mismo nombre.
//
// Reglas (decididas con el diseñador, 2026-12-02):
//  · Va SIEMPRE encima de todo, en el editor, en VER TODAS y en lo exportado.
//  · Bloqueado: no se selecciona ni se mueve; los clics lo atraviesan y
//    seleccionan lo que hay debajo (pointer-events: none).
//  · El precio es UNO por proyecto (State.precioAfiliacion: '999' o '499') y
//    cambia el faldón de todos los formatos a la vez. Los formatos sin precio
//    (NATIVE ADS) tienen un único PNG y el precio no les afecta.
//
// Qué formato lleva qué PNG: tabla AFILIACIONES (state.js), un único sitio.

const Faldones = (() => {

  const DIR = 'assets/img/faldones/';
  const PRECIOS = [
    { value: '999', label: '9,99' },
    { value: '499', label: '4,99' },
  ];

  function _def(formatName) {
    return (typeof AFILIACIONES !== 'undefined')
      ? AFILIACIONES.find(f => f.id === formatName) || null
      : null;
  }

  function tiene(formatName) { return !!_def(formatName); }

  function precio() {
    const p = State.precioAfiliacion;
    return PRECIOS.some(x => x.value === p) ? p : PRECIOS[0].value;
  }

  function setPrecio(p) {
    if (!PRECIOS.some(x => x.value === p) || p === State.precioAfiliacion) return;
    State.precioAfiliacion = p;
    State.dirty = true;
  }

  function src(formatName) {
    const d = _def(formatName);
    if (!d) return null;
    return DIR + (d.precio ? d.faldon + precio() : d.faldon) + '.png';
  }

  // Imágenes cacheadas por ruta: el mismo faldón se pinta en VER TODAS y en
  // cada exportación sin volver a decodificarlo.
  const _cache = new Map();
  function _img(s) {
    if (!_cache.has(s)) {
      _cache.set(s, new Promise(res => {
        const im = new Image();
        im.onload  = () => res(im);
        im.onerror = () => { console.warn('[Faldones] no se pudo cargar', s); _cache.delete(s); res(null); };
        im.src = s;
      }));
    }
    return _cache.get(s);
  }

  // Exportación y VER TODAS: pintar el faldón encima de lo ya dibujado.
  async function pintar(ctx, formatName, W, H) {
    const s = src(formatName);
    if (!s) return;
    const im = await _img(s);
    if (im) ctx.drawImage(im, 0, 0, W, H);
  }

  // Editor: <img> sobre el lienzo, a tamaño completo y sin eventos de ratón.
  // z-index 7900: por encima de todas las capas y de la pastilla (7500-7600),
  // por debajo de las capas de sistema (8000+), las guías y los tiradores de
  // selección, para que se pueda seguir viendo y moviendo lo que hay debajo.
  function renderEditor(lienzo) {
    if (!lienzo) return;
    let el = lienzo.querySelector('#canvas-faldon');
    const s = src(State.activeFormat);
    if (!s) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('img');
      el.id = 'canvas-faldon';
      el.alt = '';
      el.draggable = false;
      el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;' +
                         'pointer-events:none;user-select:none;z-index:7900;';
      lienzo.appendChild(el);
    }
    if (el.getAttribute('src') !== s) {
      // Al cambiar de formato, el <img> seguía mostrando el faldón ANTERIOR
      // estirado al tamaño del nuevo hasta que cargaba el bueno (medio segundo
      // de faldón deformado). Se oculta hasta que el nuevo está decodificado.
      el.style.visibility = 'hidden';
      el.onload = () => { if (el.getAttribute('src') === s) el.style.visibility = ''; };
      el.setAttribute('src', s);
      if (el.complete && el.naturalWidth) el.style.visibility = '';
    }
    _precargar();
  }

  // Precarga los faldones de AFILIACIONES del precio activo, para que al pasar
  // de un formato a otro el nuevo aparezca al instante y no tras medio segundo.
  let _precargado = null;
  function _precargar() {
    const p = precio();
    if (_precargado === p || typeof AFILIACIONES === 'undefined') return;
    _precargado = p;
    AFILIACIONES.forEach(f => _img(src(f.id)));
  }

  // Interruptor de precio del panel de Modalidades (solo en AFILIACIONES).
  function renderSelector(container, onChange) {
    if (!container) return;
    container.innerHTML = '';
    const lab = document.createElement('span');
    lab.className = 'precio-afiliacion-label';
    lab.textContent = 'Precio';
    container.appendChild(lab);
    PRECIOS.forEach(p => {
      const b = document.createElement('button');
      b.className = 'btn-precio' + (precio() === p.value ? ' active' : '');
      b.textContent = p.label;
      b.dataset.precio = p.value;
      b.addEventListener('click', () => {
        if (precio() === p.value) return;
        // Sin History.push: el historial no guarda el precio y deshacer
        // devolvería el resto del estado con el faldón cambiado.
        setPrecio(p.value);
        renderSelector(container, onChange);
        if (onChange) onChange(p.value);
      });
      container.appendChild(b);
    });
  }

  return { tiene, precio, setPrecio, src, pintar, renderEditor, renderSelector, PRECIOS };
})();
