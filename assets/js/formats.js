// ============================================================
// FORMATS.JS — Gestión de modalidades, formatos y parámetros
// ============================================================

const Formats = (() => {

  // Composiciones de título que el auto-layout coloca vía _applyTitle en muchos
  // formatos. Si el usuario las ajusta a mano en un receptor, ese formato queda
  // "bloqueado" (titleManual) frente al re-encaje automático.
  const _AUTO_TITLE_FLAGS = [
    'isComposicion', 'isComposicionMovil',
    'isComposicionTextoH', 'isComposicionTextoV',
    'isTitleLayerH', 'isTitleLayerV',
  ];
  // Formatos MAESTROS donde se edita el texto (no son receptores): ahí no se
  // marca el candado manual.
  const _TITLE_MASTER_FORMATS = TEXT_MASTER_FORMATS;

  function init() {
    _buildDropdown();
    _bindDropdown();
  }

  // ── DROPDOWN CUSTOM ───────────────────────────────────────

  function _buildDropdown() {
    const optionsEl = document.getElementById('modality-options');
    if (!optionsEl) return;
    optionsEl.innerHTML = '';

    State.modalities.forEach(m => {
      const opt = document.createElement('div');
      opt.className = 'custom-select-option' + (m.id === 'selecciona' ? ' placeholder' : '');
      opt.textContent = m.label;
      opt.dataset.id = m.id;
      optionsEl.appendChild(opt);
    });
  }

  function _bindDropdown() {
    const dropdown  = document.getElementById('modality-dropdown');
    const trigger   = dropdown?.querySelector('.custom-select-trigger');
    const optionsEl = document.getElementById('modality-options');
    const valueEl   = document.getElementById('modality-value');
    if (!dropdown || !trigger || !optionsEl) return;

    // Abrir/cerrar
    trigger.addEventListener('click', () => {
      dropdown.classList.toggle('open');
    });

    // Cerrar al hacer click fuera
    document.addEventListener('click', e => {
      if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
    });

    // Seleccionar opción
    optionsEl.addEventListener('click', e => {
      const opt = e.target.closest('.custom-select-option');
      if (!opt || opt.classList.contains('placeholder')) return;

      const id = opt.dataset.id;
      // Actualizar visual
      optionsEl.querySelectorAll('.custom-select-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      valueEl.textContent = opt.textContent;
      dropdown.classList.remove('open');

      // Actualizar estado
      State.activeModality = id;
      State.activeFormat   = null;
      _renderFormatGrid();

      // Activar el primer formato de la nueva modalidad
      const modality = State.modalities.find(m => m.id === id);
      if (modality?.formats?.length > 0) {
        setActiveFormat(modality.formats[0]);
      }
    });
  }

  // ── GRID DE FORMATOS ──────────────────────────────────────

  // ── ETIQUETAS VISIBLES ────────────────────────────────────
  // Nombre que ve el usuario. La clave INTERNA del formato no cambia (evita romper refs).
  const DISPLAY_LABELS = {
    // ── TEXTOS (validado 2026-12-01) ─────────────────────────
    'MOVIL TXT':    'SMARTPHONE TEXTO',
    'MUX4 TXT':     'MUX4 TEXTO',
    'COM TITULO H': 'WC SLIDER TÍTULO',
    'Tittle 1x1':   'TITLE 1x1',

    // ── OTROS (validado 2026-12-01) ──────────────────────────
    'XIAOMI BANNER': 'PARTNERS XIAOMI',
    // Sin la coletilla "PUBLI" desde el 2026-11-30, a petición del diseñador.
    'WEB PUBLI': 'WEB',
    'WOW PUBLI': 'WOW',

    // ── BOB (validado 2026-11-30) ────────────────────────────
    'MOD DEST 1':        'DESTACADO 1',
    'MOD DEST 1 SIL':    'DESTACADO 1 SIL',
    'DEST. DOBLE 1':     'DEST DOBLE 1',
    'DEST. DOBLE 1 SIL': 'DEST DOBLE 1 SIL',
    'MOD DEST 2':        'DESTACADO 2',
    'MOD DEST 2 SIL':    'DESTACADO 2 SIL',
    'DEST. DOBLE 2':     'DEST DOBLE 2',
    'DEST. DOBLE 2 SIL': 'DEST DOBLE 2 SIL',
    'MOD DEST 3':        'DESTACADO 3',
    'MOD DEST 3 SIL':    'DESTACADO 3 SIL',
    'DEST. DOBLE 4':     'DEST DOBLE 4',
    'DEST. DOBLE 4 SIL': 'DEST DOBLE 4 SIL',
    'FANART DEST.':      'FANART DESTACADO',
    'FANART MOD N':      'FANART COLECCIÓN',

    // ── COMERCIAL ────────────────────────────────────────────
    // Abreviadas para que quepan en el botón; el nombre completo sale en el
    // tooltip al pasar el ratón. No hace falta repetir "Comercial": ya lo dice
    // el desplegable de modalidad.
    // Validado por el diseñador el 2026-11-30.
    'Mosaico-Horizontal':                 'MOSAICO HOR.',
    'Mosaico-Vertical':                   'MOSAICO VER.',
    'Modulo-Escritorio':                  'MÓDULO ESCRITORIO',
    'Modulo-Movil':                       'MÓDULO MÓVIL',
    'Cabecera-Detalle-Escritorio':        'CAB. DETALLE ESCRIT.',
    'Cabecera-Detalle-Movil':             'CAB. DETALLE MÓVIL',
    'Carrusel-Vertical':                  'CARRUSEL VER.',
    'Carrusel-Horizontal':                'CARRUSEL HOR.',
    'Cabecera-Slider-Escritorio':         'CAB. SLIDER ESCRIT.',
    'Cabecera-Slider-Movil':              'CAB. SLIDER MÓVIL',
    'Cabecera-Slider-Mediano-Escritorio': 'CAB. SLIDER MED. ESCRIT.',
    'Slider-Mediano-Escritorio':          'SLIDER MED. ESCRIT.',
    'Cabecera-Slider-Mediano-Movil':      'CAB. SLIDER MED. MÓVIL',
    'Slider-Mediano-Movil':               'SLIDER MED. MÓVIL',

    // ── POLARIS ──────────────────────────────────────────────
    // La clave interna "Tittle 1x1" lleva doble t porque así venía en la
    // especificación; el nombre visible (en TEXTOS, arriba) ya va con una.
    'Background 16x6':      'BACKGROUND 16x6',
    'Portrait 2x3':         'PORTRAIT 2x3',
    'Landscape Art 16x9':   'LANDSCAPE ART 16x9',
    'Small Background 7x5': 'SMALL BACKGROUND 7x5',

    // ── AFILIACIONES: `corto` de la tabla AFILIACIONES (state.js) ──
    ...Object.fromEntries(AFILIACIONES.map(f => [f.id, f.corto])),
  };
  function displayLabel(name) { return DISPLAY_LABELS[name] || name; }

  // ── NOMBRES COMPLETOS ─────────────────────────────────────
  // Nombre oficial de cada formato, según la nueva especificación. Sale en el
  // tooltip de la pastilla y en el título sobre el lienzo. Igual que las
  // etiquetas, es SOLO texto visible: la clave interna no cambia (va guardada
  // en los proyectos). Se rellena por bloques, según el diseñador los valida.
  // Un formato que aún no está aquí cae a su etiqueta de pastilla.
  const NOMBRES_COMPLETOS = {
    // ── GRÁFICA OFICIAL (validado 2026-11-30) ───────────────
    'CARÁTULA H':    'GRÁFICA CARÁTULA HORIZONTAL',
    'CARÁTULA V':    'GRÁFICA CARÁTULA VERTICAL',
    'CARTEL COM. H': 'GRÁFICA CARTEL COMUNICACIÓN HORIZONTAL',
    'CARTEL COM. V': 'GRÁFICA CARTEL COMUNICACIÓN VERTICAL',
    'FANART':        'GRÁFICA FANART',
    'FANART MÓVIL':  'GRÁFICA FANART MÓVIL',

    // ── BOB (validado 2026-11-30) ────────────────────────────
    'MUX4 FONDO':        'BOB MUX4 FONDO',
    'MOVIL MUX FONDO':   'BOB SMARTPHONE MUX FONDO',
    'MOD DEST 1':        'BOB MOD DESTACADO 1',
    'MOD DEST 1 SIL':    'BOB MOD DESTACADO 1 SILUETA',
    'DEST. DOBLE 1':     'BOB MOD DESTACADO DOBLE 1',
    'DEST. DOBLE 1 SIL': 'BOB MOD DESTACADO DOBLE 1 SILUETA',
    'MOD DEST 2':        'BOB MOD DESTACADO 2',
    'MOD DEST 2 SIL':    'BOB MOD DESTACADO 2 SILUETA',
    'DEST. DOBLE 2':     'BOB MOD DESTACADO DOBLE 2',
    'DEST. DOBLE 2 SIL': 'BOB MOD DESTACADO DOBLE 2 SILUETA',
    'MOD DEST 3':        'BOB MOD DESTACADO 3',
    'MOD DEST 3 SIL':    'BOB MOD DESTACADO 3 SILUETA',
    'DEST. DOBLE 4':     'BOB MOD DESTACADO DOBLE 4',
    'DEST. DOBLE 4 SIL': 'BOB MOD DESTACADO DOBLE 4 SILUETA',
    'FANART DEST.':      'BOB FANART DESTACADO',
    'FANART MOD N':      'BOB FANART COLECCIÓN',
    'MOD N':             'BOB MOD N',
    'MOD N SIL':         'BOB MOD N SILUETA',
    'AD PAUSE':          'BOB AD PAUSE',
    'WEB PUBLI':         'BOB WEB PUBLICIDAD',
    'WOW PUBLI':         'BOB WOW PUBLICIDAD',
    'PERFIL':            'BOB PERFIL',
    'TÍTULO FICHA':      'BOB TÍTULO FICHA',

    // ── COMERCIAL (corregido por el diseñador 2026-12-01) ───
    'Mosaico-Horizontal':                 'WEB COMERCIAL MOSAICO PIEZA HORIZONTAL',
    'Mosaico-Vertical':                   'WEB COMERCIAL MOSAICO PIEZA VERTICAL',
    'Modulo-Escritorio':                  'WEB COMERCIAL MÓDULO DESTACADO ESCRITORIO',
    'Modulo-Movil':                       'WEB COMERCIAL MÓDULO DESTACADO MÓVIL',
    'Cabecera-Detalle-Escritorio':        'WEB COMERCIAL CABECERA ESCRITORIO',
    'Cabecera-Detalle-Movil':             'WEB COMERCIAL CABECERA MÓVIL',
    'Carrusel-Vertical':                  'WEB COMERCIAL CARÁTULA CARRUSEL VERTICAL',
    'Carrusel-Horizontal':                'WEB COMERCIAL CARÁTULA CARRUSEL HORIZONTAL',
    'Cabecera-Slider-Escritorio':         'WEB COMERCIAL SLIDER HOME ESCRITORIO',
    'Cabecera-Slider-Movil':              'WEB COMERCIAL SLIDER HOME MÓVIL',
    'Cabecera-Slider-Mediano-Escritorio': 'WEB COMERCIAL CABECERA SLIDER MEDIANO ESCRITORIO',
    'Slider-Mediano-Escritorio':          'WEB COMERCIAL SLIDER MEDIANO ESCRITORIO',
    'Cabecera-Slider-Mediano-Movil':      'WEB COMERCIAL CABECERA SLIDER MEDIANO MÓVIL',
    'Slider-Mediano-Movil':               'WEB COMERCIAL SLIDER MEDIANO MÓVIL',

    // ── POLARIS (validado 2026-12-01) ────────────────────────
    // Las pastillas no cambian.
    'Background 16x6':      'POLARIS BACKGROUND 16:6',
    'Portrait 2x3':         'POLARIS PORTRAIT ART 2:3',
    'Landscape Art 16x9':   'POLARIS LANDSCAPE ART 16:9',
    'Small Background 7x5': 'POLARIS SMALL BACKGROUND',

    // ── TEXTOS (validado 2026-12-01) ─────────────────────────
    'TEXTO HORIZONTAL': 'TEXTO HORIZONTAL',
    'TEXTO VERTICAL':   'TEXTO VERTICAL',
    'MUX4 TXT':         'BOB MUX4 TEXTO',
    'MOVIL TXT':        'BOB SMARTPHONE MUX TEXTO',
    'COM TITULO H':     'WEB COMERCIAL SLIDER TÍTULO',
    'Tittle 1x1':       'POLARIS EXTRA 1:1',

    // ── OTROS (validado 2026-12-01) ──────────────────────────
    'XIAOMI BANNER':    'PARTNERS XIAOMI',

    // ── AFILIACIONES: `largo` de la tabla AFILIACIONES (state.js) ──
    ...Object.fromEntries(AFILIACIONES.map(f => [f.id, f.largo])),
  };
  function fullName(name) { return NOMBRES_COMPLETOS[name] || null; }

  // Modalidades con nombres de formato largos: TODOS sus botones van a doble
  // ancho (2 por fila). Se hace por modalidad y no formato a formato porque
  // mezclar anchos deja la rejilla descuadrada; así todos los botones miden
  // igual y las filas quedan alineadas.
  //
  // Medido con la fuente real (Apercu Movistar 10px bold): un botón ancho deja
  // 141 px útiles, unos 22–24 caracteres según las letras. La etiqueta más larga
  // ("CAB. SLIDER MED. ESCRIT.", 24) cabe a 10 px; la que no quepa baja sola a
  // 9 px (ver _ajustarPastillas), donde caben unos 25–27.
  const WIDE_MODALITIES = ['comercial', 'polaris', 'afiliaciones'];

  // ── MODO IMAGEN BIG ───────────────────────────────────────
  // Hay formatos que NO se pueden producir a partir de una creatividad plana,
  // así que desaparecen de la rejilla mientras haya una capa IMAGEN BIG:
  //
  //  · Los SIL: su gracia es que el sujeto se salga del marco, y aquí no hay
  //    sujeto que recortar. Se detectan por GEOMETRÍA, no por nombre, con la
  //    misma regla que ya usan export.js, canvas.js y ver-todas.js: maskRect
  //    sin maskCircle. Por eso PERFIL no cae por esta vía (lleva maskCircle, y
  //    de hecho un recorte circular sí saldría de una imagen plana); se excluye
  //    aparte, por el motivo de abajo.
  //
  //  · PERFIL: maquetación ad-hoc que exige un sujeto recortado
  //    (`layers.find(l => roles[l.id]==='subject'); if (!subject) return;`), y
  //    cuya gracia —autocentrar la cara— no tiene sentido sobre una creatividad
  //    ya resuelta.
  //
  // MOD N ESTUVO AQUÍ y salió el 2026-11-04. Se excluyó por el mismo motivo que
  // PERFIL, pero el equipo de diseño acabó mandando marca BIG para él. La
  // solución no fue parchear su layout: en modo BIG se salta el atajo de
  // _applyModN (ver auto-layout.js) y el formato se comporta como cualquier
  // otro, gobernado por BIG_LAYOUT. Su parafernalia de "Colección M+"
  // —degradados, sólido, blur, logo y capa de título— es propia de ese tipo de
  // módulo y no aplica a una creatividad ya resuelta en Photoshop.
  // El camino tradicional de tres imágenes NO cambia en nada.
  //
  // No hace falta filtrar además la exportación: solo se marca OK el formato
  // ACTIVO, y solo puede activarse un formato presente en esta rejilla.
  const BIG_HIDDEN_FORMATS = ['PERFIL'];

  function _isSilFormat(fid) {
    const s = State.formatSizes?.[fid];
    return !!(s && s.maskRect && !s.maskCircle);
  }

  // Se mira sobre las CAPAS vivas y no sobre State.layerRoles: así, al borrar
  // la capa BIG, los formatos reaparecen solos (layerRoles puede conservar
  // entradas de capas ya eliminadas).
  function isBigMode() {
    return (State.layers || []).some(l => State.layerRoles?.[l.id] === 'imagen_big');
  }

  function _hiddenInBigMode(fid) {
    return _isSilFormat(fid) || BIG_HIDDEN_FORMATS.includes(fid);
  }

  function _renderFormatGrid() {
    const grid = document.getElementById('formats-grid');
    if (!grid) return;
    grid.innerHTML = '';

    _renderSelectorPrecio(grid);
    if (!State.activeModality) return;

    const modality = State.modalities.find(m => m.id === State.activeModality);
    if (!modality) return;

    // Los maestros de texto se muestran anchos (2 por fila)
    const WIDE_FORMATS = TEXT_MASTER_FORMATS;

    const bigMode  = isBigMode();
    const visibles = modality.formats.filter(f => !(bigMode && _hiddenInBigMode(f)));

    // Si el formato activo acaba de desaparecer (estabas en un SIL y se importa
    // una IMAGEN BIG), saltamos al primero que quede. Se difiere porque
    // setActiveFormat() vuelve a pintar esta rejilla y entraríamos en recursión.
    if (State.activeFormat && visibles.length &&
        !visibles.includes(State.activeFormat) &&
        modality.formats.includes(State.activeFormat)) {
      setTimeout(() => setActiveFormat(visibles[0]), 0);
    }

    visibles.forEach(formatName => {
      const btn = document.createElement('button');
      btn.className = 'btn-format';
      if (WIDE_MODALITIES.includes(modality.id) || WIDE_FORMATS.includes(formatName)) {
        btn.classList.add('btn-format--wide');
      }
      const label = displayLabel(formatName);
      btn.textContent = label;
      // Nombre completo al pasar el ratón (tooltip gestionado por ui.js vía
      // [data-tooltip], en amarillo para las pastillas): el nombre oficial si
      // ya lo tiene; si no, la clave interna cuando la etiqueta está abreviada.
      // Una etiqueta que es la clave con palabras QUITADAS al final (WEB PUBLI →
      // WEB) no es una abreviatura: es un nombre retirado, y enseñarlo en el
      // tooltip lo resucitaría.
      const retirado = formatName.startsWith(label + ' ');
      const completo = fullName(formatName) || (label !== formatName && !retirado ? formatName : null);
      if (completo) btn.dataset.tooltip = completo;
      btn.dataset.format = formatName;
      if (State.activeFormat === formatName) btn.classList.add('active');
      if (State.formatOk[formatName])        btn.classList.add('done');
      btn.addEventListener('click', () => setActiveFormat(formatName));
      grid.appendChild(btn);
    });
    _ajustarPastillas();
  }

  // Interruptor de precio de AFILIACIONES, entre el desplegable y las pastillas.
  // Solo existe en esa modalidad: el precio es uno por proyecto y cambia el
  // faldón de todos sus formatos a la vez (faldones.js).
  function _renderSelectorPrecio(grid) {
    let box = document.getElementById('precio-afiliacion');
    if (State.activeModality !== 'afiliaciones' || typeof Faldones === 'undefined') {
      if (box) box.remove();
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.id = 'precio-afiliacion';
      grid.parentNode.insertBefore(box, grid);
    }
    Faldones.renderSelector(box, () => {
      if (typeof Canvas !== 'undefined') Canvas.render();
    });
  }

  // Las pastillas van a 10 px; solo la que no cabe baja a 9 px (clase
  // .btn-format--ajustada). Se MIDE en vez de contar caracteres porque el ancho
  // depende de las letras: "MOVIL MUX FONDO" tiene 15 y ya no cabía a 10 px.
  // Se repite cada vez que cambia el ancho de la rejilla (p. ej. al volver de
  // VER TODAS, donde el panel mide 0 y todo parecería desbordar).
  function _ajustarPastillas() {
    const grid = document.getElementById('formats-grid');
    if (!grid) return;
    grid.querySelectorAll('.btn-format').forEach(btn => {
      btn.classList.remove('btn-format--ajustada');
      if (btn.clientWidth > 0 && btn.scrollWidth > btn.clientWidth) {
        btn.classList.add('btn-format--ajustada');
      }
    });
  }
  if (typeof ResizeObserver !== 'undefined') {
    const _vigilar = () => {
      const grid = document.getElementById('formats-grid');
      if (grid) new ResizeObserver(_ajustarPastillas).observe(grid);
      // Y al terminar de cargar la tipografía: medida con la de reserva, el
      // ancho no es el real.
      if (document.fonts) document.fonts.ready.then(_ajustarPastillas);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _vigilar);
    else _vigilar();
  }

  // ── FORMATO ACTIVO ────────────────────────────────────────

  function setActiveFormat(formatName) {
    const previous = State.activeFormat;
    State.activeFormat = formatName;

    // Sincronizar modalidad — buscar a qué modalidad pertenece el formato
    const targetModality = State.modalities.find(m => m.formats?.includes(formatName));
    if (targetModality && targetModality.id !== State.activeModality && targetModality.id !== 'selecciona') {
      State.activeModality = targetModality.id;
      // Actualizar el selector de modalidad en el panel
      const valueEl   = document.getElementById('modality-value');
      const optionsEl = document.getElementById('modality-options');
      if (valueEl) valueEl.textContent = targetModality.label;
      if (optionsEl) {
        // Usar la clase real que crea _buildDropdown — antes apuntaba a una
        // clase inexistente (.modality-option) y el highlight nunca cambiaba.
        optionsEl.querySelectorAll('.custom-select-option').forEach(opt => {
          opt.classList.toggle('selected', opt.dataset.id === targetModality.id);
        });
      }
    }

    if (typeof GradientLayers !== 'undefined') GradientLayers.stopPickMode();
    if (typeof SystemLayers   !== 'undefined') SystemLayers.invalidate();

    _renderFormatGrid();

    // Al salir de MUX4 TXT, generar la composición título
    if (previous === 'MUX4 TXT' && formatName !== 'MUX4 TXT') {
      if (typeof Composicion !== 'undefined') Composicion.generate();
    }

    // Al salir de MOVIL TXT, generar la composición móvil
    if (previous === 'MOVIL TXT' && formatName !== 'MOVIL TXT') {
      if (typeof ComposicionMovil !== 'undefined') ComposicionMovil.generate();
    }

    // Al salir de un lienzo de composición de texto (TEXTO HORIZONTAL, TEXTO
    // VERTICAL, COM TITULO H, Tittle 1x1…), hornear su composición Y
    // RE-ENCAJARLA en los formatos que la usan. Lo segundo es imprescindible:
    // si el diseñador encoge el título o lo mueve dentro del maestro, el lienzo
    // sigue midiendo lo mismo y la CAJA en el formato receptor no cambia — pero
    // el píxel sí se ha movido dentro de ella, así que el título aparecería
    // desplazado. La lista de lienzos vive en COMPOSICIONES_TEXTO (state.js).
    const _compSaliente = (typeof ComposicionTexto !== 'undefined' && previous !== formatName)
      ? ComposicionTexto.deMaestro(previous) : null;
    if (_compSaliente) {
      ComposicionTexto.regenerar(_compSaliente).then(() => {
        if (typeof Canvas !== 'undefined') Canvas.render();
      });
    }

    if (typeof Canvas !== 'undefined') Canvas.render();
    if (typeof Layers !== 'undefined') Layers.render();
    // Refrescar el panel Transformar (sliders por-formato + toggle Exclusivo).
    if (typeof UI !== 'undefined' && UI.updateSliders) UI.updateSliders();
  }

  function toggleOk(formatName) {
    if (typeof History !== 'undefined') History.push();
    State.formatOk[formatName] = !State.formatOk[formatName];
    _renderFormatGrid();
  }

  // ── PARÁMETROS POR CAPA/FORMATO ───────────────────────────

  function getLayerParams(formatId, layerId) {
    return State.formatParams?.[formatId]?.[layerId] ?? _defaultParams();
  }

  function setLayerParam(formatId, layerId, key, value) {
    // Anti-NaN: nunca escribir valores no-finitos en params numéricos. Una capa con
    // x/y en NaN queda INMÓVIL (NaN + cualquier delta = NaN → ni arrastre ni flechas).
    if (['x','y','scaleX','scaleY','rotation'].includes(key) && !Number.isFinite(value)) return;
    if (!State.formatParams[formatId]) State.formatParams[formatId] = {};
    if (!State.formatParams[formatId][layerId]) State.formatParams[formatId][layerId] = _defaultParams();

    // Modo ENCUADRE FOCAL: los gestos se aplican sobre el formato fantasma
    // `__FOCAL__` y NO deben propagarse (ni a título, ni a link-groups, ni a
    // máscaras) — el sujeto se está encuadrando de forma aislada. Escribir y salir.
    if (typeof Canvas !== 'undefined' && Canvas.isFraming && Canvas.isFraming()) {
      State.formatParams[formatId][layerId][key] = value;
      State.dirty = true;
      return;
    }

    // Calcular delta antes de aplicar (para propagación a capas enlazadas)
    const prevValue = State.formatParams[formatId][layerId][key] ?? _defaultParams()[key] ?? 0;
    const delta = value - prevValue;

    State.formatParams[formatId][layerId][key] = value;
    State.dirty = true;

    // Propagación para capas de título
    const layer = State.layers.find(l => l.id === layerId);
    if (layer?.isTitleLayer) {
      _propagateTitleParam(formatId, layerId, key, value);
    }

    // "Candado manual" del título/composición: si el diseñador ajusta a mano
    // (mover/escalar/rotar) una composición de título en un formato RECEPTOR,
    // ese formato pasa a ser suyo: ni la edición del texto maestro
    // (repositionTextComp) ni una importación posterior (applyToFormat) vuelven
    // a re-encajarlo automáticamente. Solo el botón AUTO (resetFormat) suelta el
    // candado y re-coloca. El flag vive en formatParams → se guarda y restaura solo.
    if (['x','y','scaleX','scaleY','rotation'].includes(key)
        && layer && _AUTO_TITLE_FLAGS.some(f => layer[f])
        && !_TITLE_MASTER_FORMATS.includes(formatId)) {
      State.formatParams[formatId][layerId].titleManual = true;
    }

    // Propagación para capas enlazadas (solo x, y, scaleX, scaleY, rotation)
    if (layer?.linkGroupId && ['x', 'y', 'scaleX', 'scaleY', 'rotation'].includes(key) && delta !== 0) {
      _propagateLinkGroup(formatId, layerId, layer.linkGroupId, key, delta);
    }

    // MÁSCARAS — modelo "semilla única, luego independiente":
    // La máscara se siembra a TODOS los formatos UNA sola vez, al asignarla
    // (Formats.syncMaskAcrossFormats). A partir de ahí NO se vuelve a propagar
    // ni auto-sigue a su cliente: cada formato edita su máscara (posición,
    // escala, rotación y blur) de forma independiente. Por eso aquí ya no se
    // propaga nada al editar una máscara ni al mover su capa cliente.
  }

  // Pública: sincroniza los params de una máscara desde `sourceFormat` a todos
  // los demás formatos (con ajuste de ratio). Llamado al convertir una capa
  // en máscara y al asignarle el primer cliente, para que el efecto quede
  // consistente en todos los formatos desde el primer momento.
  function syncMaskAcrossFormats(layerId, sourceFormat) {
    _propagateMaskParam(sourceFormat, layerId, '', 0);
  }

  // Pública: recalcula los params de UNA máscara en UN formato concreto,
  // tomando como referencia la relación máscara↔cliente de cualquier OTRO
  // formato donde existan params completos. Útil cuando auto-layout modifica
  // las capas en un formato y la máscara queda obsoleta (la cliente cambió
  // de posición/escala y la máscara debe seguir su nueva posición).
  function recomputeMaskForFormat(maskLayerId, targetFormat) {
    const maskLayer = State.layers.find(l => l.id === maskLayerId);
    if (!maskLayer?.isMask) return;
    const primaryClient = State.layers.find(l => l.maskLayerId === maskLayerId);
    if (!primaryClient) return;
    const clientT = State.formatParams[targetFormat]?.[primaryClient.id];
    if (!clientT) return;
    // Buscar un formato fuente distinto al target con params completos en
    // ambas capas (máscara y cliente principal).
    const allFormats = Object.keys(State.formatSizes || {});
    const sourceFormat = allFormats.find(f => {
      if (f === targetFormat) return false;
      const mp = State.formatParams[f]?.[maskLayerId];
      const cp = State.formatParams[f]?.[primaryClient.id];
      return mp && typeof mp.x === 'number' && cp && typeof cp.x === 'number';
    });
    if (!sourceFormat) return;
    const maskS = State.formatParams[sourceFormat][maskLayerId];
    const clientS = State.formatParams[sourceFormat][primaryClient.id];
    const cxS = clientS.x ?? 0, cyS = clientS.y ?? 0;
    const csxS = clientS.scaleX ?? 100, csyS = clientS.scaleY ?? 100;
    const mxS = maskS.x ?? 0, myS = maskS.y ?? 0;
    const msxS = maskS.scaleX ?? 100, msyS = maskS.scaleY ?? 100;
    const dx = mxS - cxS, dy = myS - cyS;
    const cxT = clientT.x ?? 0, cyT = clientT.y ?? 0;
    const csxT = clientT.scaleX ?? 100, csyT = clientT.scaleY ?? 100;
    const xRatio = csxS !== 0 ? csxT / csxS : 1;
    const yRatio = csyS !== 0 ? csyT / csyS : 1;
    if (!State.formatParams[targetFormat][maskLayerId]) State.formatParams[targetFormat][maskLayerId] = _defaultParams();
    const target = State.formatParams[targetFormat][maskLayerId];
    target.x = cxT + dx * xRatio;
    target.y = cyT + dy * yRatio;
    target.scaleX = msxS * xRatio;
    target.scaleY = msyS * yRatio;
    Object.keys(maskS).forEach(k => {
      if (['x','y','scaleX','scaleY'].includes(k)) return;
      target[k] = maskS[k];
    });
  }

  function _propagateMaskParam(sourceFormat, layerId, _key, _value) {
    // Propaga los params de la máscara a todos los formatos.
    //
    // Hay DOS modos:
    //
    // 1) "Cliente-relativo" (preferido): si la máscara tiene clientes
    //    asignadas, usamos la PRIMERA cliente (orden Z, top del panel) como
    //    referencia. La máscara mantiene su offset/escala RELATIVOS a la
    //    cliente — así envuelve la imagen igual aunque ésta esté en otra
    //    posición en cada formato. Funciona como una pre-comp de After
    //    Effects: máscara + imagen forman un "grupo virtual" que se mueve
    //    junto al cambiar de formato.
    //
    // 2) "Lienzo-relativo" (fallback): si la máscara aún no tiene clientes
    //    o la cliente principal no tiene params en alguno de los formatos,
    //    propagamos respecto al lienzo con ajuste de ratio (comportamiento
    //    original). Esto cubre el caso de máscara recién creada antes de
    //    asignar clientes.

    const allFormats = Object.keys(State.formatSizes || {});
    const sourceSize = State.formatSizes[sourceFormat];
    const sourceParams = State.formatParams[sourceFormat]?.[layerId];
    if (!sourceParams) return;

    // Cliente principal: la primera capa (en orden Z) que apunta a esta máscara.
    const primaryClient = State.layers.find(l => l.maskLayerId === layerId);
    const clientSourceP = primaryClient ? State.formatParams[sourceFormat]?.[primaryClient.id] : null;

    allFormats.forEach(fid => {
      if (fid === sourceFormat) return;
      if (!State.formatParams[fid]) State.formatParams[fid] = {};
      if (!State.formatParams[fid][layerId]) State.formatParams[fid][layerId] = _defaultParams();
      const target = State.formatParams[fid][layerId];
      const targetSize = State.formatSizes[fid];
      const clientTargetP = primaryClient ? State.formatParams[fid]?.[primaryClient.id] : null;

      const useClientRelative = clientSourceP && clientTargetP;

      if (useClientRelative) {
        // Offset de la máscara respecto al centro de la cliente en source.
        const cxS = clientSourceP.x ?? 0;
        const cyS = clientSourceP.y ?? 0;
        const csxS = clientSourceP.scaleX ?? 100;
        const csyS = clientSourceP.scaleY ?? 100;
        const cxT = clientTargetP.x ?? 0;
        const cyT = clientTargetP.y ?? 0;
        const csxT = clientTargetP.scaleX ?? 100;
        const csyT = clientTargetP.scaleY ?? 100;
        const mxS = sourceParams.x ?? 0;
        const myS = sourceParams.y ?? 0;
        const msxS = sourceParams.scaleX ?? 100;
        const msyS = sourceParams.scaleY ?? 100;
        const dx = mxS - cxS;
        const dy = myS - cyS;
        // Ratio de escala cliente: la máscara crece/encoge proporcionalmente.
        const xRatio = csxS !== 0 ? csxT / csxS : 1;
        const yRatio = csyS !== 0 ? csyT / csyS : 1;
        target.x = cxT + dx * xRatio;
        target.y = cyT + dy * yRatio;
        target.scaleX = msxS * xRatio;
        target.scaleY = msyS * yRatio;
        // Resto de campos se copian tal cual (rotation, visible, opacity…)
        Object.keys(sourceParams).forEach(k => {
          if (k === 'x' || k === 'y' || k === 'scaleX' || k === 'scaleY') return;
          target[k] = sourceParams[k];
        });
      } else {
        // Fallback lienzo-relativo (ratio de dimensiones del formato).
        Object.keys(sourceParams).forEach(k => {
          const v = sourceParams[k];
          let adjusted = v;
          if (sourceSize && targetSize && typeof v === 'number') {
            if (k === 'x' || k === 'scaleX') {
              adjusted = v * (targetSize.w / sourceSize.w);
            } else if (k === 'y' || k === 'scaleY') {
              adjusted = v * (targetSize.h / sourceSize.h);
            }
          }
          target[k] = adjusted;
        });
      }
    });
  }

  function _propagateLinkGroup(formatId, sourceLayerId, groupId, key, delta) {
    State.layers
      .filter(l => l.linkGroupId === groupId && l.id !== sourceLayerId)
      .forEach(l => {
        if (!State.formatParams[formatId]) State.formatParams[formatId] = {};
        if (!State.formatParams[formatId][l.id]) State.formatParams[formatId][l.id] = _defaultParams();
        const current = State.formatParams[formatId][l.id][key] ?? _defaultParams()[key] ?? 0;
        State.formatParams[formatId][l.id][key] = current + delta;
      });
  }

  // ── GESTIÓN DE GRUPOS DE ENLACE ───────────────────────────

  function linkLayers(layerIds) {
    if (!layerIds || layerIds.length < 2) return;
    // Buscar si alguna ya tiene grupo
    const existingGroup = layerIds
      .map(id => State.layers.find(l => l.id === id)?.linkGroupId)
      .find(g => g);
    const groupId = existingGroup || ('link_' + Date.now());
    layerIds.forEach(id => {
      const layer = State.layers.find(l => l.id === id);
      if (layer) layer.linkGroupId = groupId;
    });
  }

  function unlinkLayer(layerId) {
    const layer = State.layers.find(l => l.id === layerId);
    if (!layer?.linkGroupId) return;
    const groupId = layer.linkGroupId;
    delete layer.linkGroupId;
    // Si solo queda una capa en el grupo, disolver el grupo
    const remaining = State.layers.filter(l => l.linkGroupId === groupId);
    if (remaining.length === 1) delete remaining[0].linkGroupId;
  }

  function _propagateTitleParam(masterFormat, layerId, key, value) {
    const allFormats = Object.keys(State.formatSizes || {});

    if (masterFormat === 'MUX4 TXT') {
      // Propagar a todos excepto MOVIL MUX FONDO y MOVIL TXT
      allFormats.forEach(fid => {
        if (fid === masterFormat) return;
        if (fid === 'MOVIL MUX FONDO') return;
        if (fid === 'MOVIL TXT') return;
        if (!State.formatParams[fid]) State.formatParams[fid] = {};
        if (!State.formatParams[fid][layerId]) State.formatParams[fid][layerId] = _defaultParams();
        State.formatParams[fid][layerId][key] = value;
      });
    } else if (masterFormat === 'MOVIL TXT') {
      // Propagar solo a MOVIL MUX FONDO
      const fid = 'MOVIL MUX FONDO';
      if (!State.formatParams[fid]) State.formatParams[fid] = {};
      if (!State.formatParams[fid][layerId]) State.formatParams[fid][layerId] = _defaultParams();
      State.formatParams[fid][layerId][key] = value;
    }
  }

  function _defaultParams() {
    return { scaleX: 100, scaleY: 100, rotation: 0, x: 0, y: 0 };
  }

  // ── ATRIBUTOS VISUALES: PROPAGACIÓN vs FORMATO EXCLUSIVO ──
  // Modelo: por defecto los atributos visuales (opacidad, desenfoque, ruido,
  // brillo, contraste, saturación, tinte y MODO DE CAPA) son GLOBALES → se
  // propagan a todos los formatos. Si una capa se marca "exclusiva" en un
  // formato (formatParams[fmt][layerId].visualExclusive = true), en ESE formato
  // usa sus propios overrides (congelados al activar) y deja de propagar.
  const VISUAL_DEFAULTS = { opacity: 100, blur: 0, noise: 0, brightness: 0, contrast: 0, saturation: 0, tintAmount: 0, tintColor: '#000000' };
  const VISUAL_KEYS = Object.keys(VISUAL_DEFAULTS);

  function isVisualExclusive(formatId, layerId) {
    return !!State.formatParams?.[formatId]?.[layerId]?.visualExclusive;
  }

  // Valor visual efectivo. Si la capa NO es exclusiva en ese formato → global
  // (propagación). Si es exclusiva → sus overrides por-formato (fallback global).
  function resolveVisual(formatId, layer) {
    const out = { ...VISUAL_DEFAULTS, ...(layer && layer.params ? layer.params : {}) };
    out.blendMode = (layer && layer.blendMode) || null;
    const pf = (formatId && layer) ? State.formatParams?.[formatId]?.[layer.id] : null;
    if (pf && pf.visualExclusive) {
      VISUAL_KEYS.forEach(k => { if (pf[k] !== undefined) out[k] = pf[k]; });
      if (pf.blendMode !== undefined) out.blendMode = pf.blendMode;
    }
    return out;
  }

  // Activa/desactiva la exclusividad visual de una capa en un formato.
  // Al ACTIVAR: congela (snapshot) los valores actuales (globales) como overrides
  // → la capa queda protegida e independiente en ese formato.
  // Al DESACTIVAR: suelta los overrides → vuelve a propagar (global).
  function setVisualExclusive(formatId, layerId, on) {
    if (!formatId || !layerId) return;
    const layer = State.layers.find(l => l.id === layerId);
    if (!State.formatParams[formatId]) State.formatParams[formatId] = {};
    if (!State.formatParams[formatId][layerId]) State.formatParams[formatId][layerId] = _defaultParams();
    const pf = State.formatParams[formatId][layerId];
    if (on) {
      const cur = resolveVisual(formatId, layer); // = global (aún sin override)
      VISUAL_KEYS.forEach(k => { pf[k] = cur[k]; });
      pf.blendMode = cur.blendMode ?? null;
      pf.visualExclusive = true;
    } else {
      VISUAL_KEYS.forEach(k => { delete pf[k]; });
      delete pf.blendMode;
      delete pf.visualExclusive;
    }
    State.dirty = true;
  }

  // ── VARIANTE DE TEXTO POR FORMATO ─────────────────────────
  // Defaults por orientación. El lapicero escribe overrides en State.formatTextVariant.
  // Formatos que muestran la IMAGEN DE TÍTULO CRUDA por defecto (en vez de composición):
  const TEXT_VARIANT_TITLE_H_DEFAULT = [
    'Tittle 1x1',
    'CARÁTULA H', 'CARTEL COM. H', 'XIAOMI BANNER',
    'DEST. DOBLE 1', 'DEST. DOBLE 1 SIL', 'DEST. DOBLE 2', 'DEST. DOBLE 2 SIL', 'MOD N SIL',
  ];
  const TEXT_VARIANT_TITLE_V_DEFAULT = [
    'CARÁTULA V', 'CARTEL COM. V', 'DEST. DOBLE 4', 'DEST. DOBLE 4 SIL',
  ];
  // Formatos con composición horneada VERTICAL por defecto (los que quedan en vertical)
  const TEXT_VARIANT_V_DEFAULT = [];
  // COMERCIAL usa su propio asset de título. El pack entregado lo confirma: el
  // bloque "original M+ / TÍTULO" que llevan estas piezas es el mismo archivo
  // que se entrega suelto para los Slider (1156x348). TEXTO HORIZONTAL no vale
  // aquí: es otro lienzo, con otra composición y centrado.
  // (Cabecera-Slider-TT se retiró: no era una pieza, era este mismo título
  //  duplicado en la rejilla de COMERCIAL.)
  const TEXT_VARIANT_COM_H_DEFAULT = [
    'Mosaico-Horizontal', 'Mosaico-Vertical', 'Modulo-Escritorio', 'Modulo-Movil',
    'Cabecera-Detalle-Escritorio', 'Cabecera-Detalle-Movil',
    'Carrusel-Vertical', 'Carrusel-Horizontal',
    'Cabecera-Slider-Escritorio', 'Cabecera-Slider-Movil',
  ];
  // Lienzos maestros que SÍ eligen variante: en vez de un título fijo, el
  // diseñador escoge con el lápiz cuál de los dos títulos crudos (H o V)
  // alimenta el lienzo. Tittle 1x1 parte del horizontal.
  const HOSTS_CON_TITULO_ELEGIBLE = ['Tittle 1x1'];

  // Formatos que NO reciben texto (sin variante): la familia FANART/BG, más
  // TODOS los anfitriones — en un lienzo de composición no se elige variante,
  // porque el lienzo ES la composición.
  //
  // Y los dos Mediano Escritorio, que son de otra naturaleza: sí son piezas,
  // pero el diseñador decidió que NO llevan título de ninguna clase.
  // Sin variante, la composición no se pinta en el lienzo (canvas.js pide
  // que la variante sea la suya, ver varianteExclusivaDe) ni se exporta (_isLayerVisible, misma condición). No es
  // "apagar el ojo de la capa": es que ahí no existe.
  const TEXT_VARIANT_NONE = ['FANART', 'FANART MÓVIL', 'FANART DEST.', 'FANART MOD N', 'MOD N', 'PERFIL',
                             'MUX4 FONDO', 'MOVIL MUX FONDO',
                             'Cabecera-Slider-Mediano-Escritorio', 'Slider-Mediano-Escritorio',
                             'Cabecera-Slider-Mediano-Movil', 'Slider-Mediano-Movil',
                             ...TEXT_HOST_FORMATS.filter(f => !HOSTS_CON_TITULO_ELEGIBLE.includes(f))];

  // POLARIS lleva la composición Tittle 1x1. Se lee de la propia modalidad, no
  // de una lista copiada aquí.
  function _esPolaris(fid) {
    return !!State.modalities.find(m => m.id === 'polaris')?.formats.includes(fid);
  }

  function _defaultTextVariant(fid) {
    if (TEXT_VARIANT_NONE.includes(fid)) return null;
    if (TEXT_VARIANT_COM_H_DEFAULT.includes(fid)) return 'COM_H';
    if (_esPolaris(fid)) return 'TTL_1X1';
    if (TEXT_VARIANT_TITLE_H_DEFAULT.includes(fid)) return 'TITLE_H';
    if (TEXT_VARIANT_TITLE_V_DEFAULT.includes(fid)) return 'TITLE_V';
    return TEXT_VARIANT_V_DEFAULT.includes(fid) ? 'V' : 'H';
  }

  // Opciones del lápiz: 4 composiciones horneadas + 2 imágenes de título crudas.
  // value = variante · flag = propiedad de la capa a mostrar · label = texto visible.
  const TEXT_VARIANT_OPTIONS = [
    { value: 'H',       label: 'TEXTO HORIZONTAL',     flag: 'isComposicionTextoH' },
    { value: 'V',       label: 'TEXTO VERTICAL',       flag: 'isComposicionTextoV' },
    { value: 'MUX4',    label: 'MUX4 TEXT',            flag: 'isComposicion'       },
    { value: 'MOVIL',   label: 'Smartphone TEXT',      flag: 'isComposicionMovil'  },
    { value: 'COM_H',   label: 'COM. TÍTULO H',        flag: 'isComposicionComTituloH' },
    { value: 'TTL_1X1', label: 'TITTLE 1x1',           flag: 'isComposicionTittle1x1' },
    { value: 'TITLE_H', label: 'TÍTULO ORIGINAL HOR',  flag: 'isTitleLayerH'       },
    { value: 'TITLE_V', label: 'TÍTULO ORIGINAL VER',  flag: 'isTitleLayerV'       },
  ];
  const TEXT_VARIANT_VALUES = TEXT_VARIANT_OPTIONS.map(o => o.value);

  // Devuelve la variante de un formato: 'H' | 'V' | 'MUX4' | 'MOVIL' | null (override del usuario o default)
  function getTextVariant(fid) {
    // Formatos "sin texto" (MOD N, FANART, PERFIL…): NUNCA muestran composición de
    // texto, ignorando cualquier variante que hubiera quedado guardada.
    if (TEXT_VARIANT_NONE.includes(fid)) return null;
    const v = State.formatTextVariant?.[fid];
    if (TEXT_VARIANT_VALUES.includes(v)) return v;
    return _defaultTextVariant(fid);
  }

  // En un lienzo que elige su título solo tienen sentido los dos títulos
  // crudos: meter ahí una composición sería hornear una composición dentro de otra.
  function getTextVariantOptions(fid) {
    if (HOSTS_CON_TITULO_ELEGIBLE.includes(fid)) {
      return TEXT_VARIANT_OPTIONS.filter(o => o.value === 'TITLE_H' || o.value === 'TITLE_V');
    }
    return TEXT_VARIANT_OPTIONS;
  }

  function setTextVariant(fid, variant) {
    if (typeof History !== 'undefined') History.push();
    // Guardar la composición que estaba activa ANTES del cambio, para
    // preservar su posición Z al mostrar la nueva. Sin esto, si el usuario
    // movió la composición vieja a una posición concreta (p. ej. encima de
    // una máscara para que cubra el recorte), la composición nueva se ve
    // donde acabó al crearse hace tiempo (posición Z arbitraria).
    const _oldVariant = getTextVariant(fid);
    const _oldOpt = TEXT_VARIANT_OPTIONS.find(o => o.value === _oldVariant);
    const _oldComp = _oldOpt && State.layers.find(l => l[_oldOpt.flag]);

    State.formatTextVariant[fid] = variant;
    State.dirty = true;

    const opt = TEXT_VARIANT_OPTIONS.find(o => o.value === variant);

    const _finish = () => {
      const comp = opt && State.layers.find(l => l[opt.flag]);
      // Mover la nueva composición a la posición Z que ocupaba la vieja.
      if (comp && _oldComp && comp !== _oldComp) {
        const oldIdx = State.layers.indexOf(_oldComp);
        const newIdx = State.layers.indexOf(comp);
        if (oldIdx >= 0 && newIdx >= 0 && oldIdx !== newIdx) {
          State.layers.splice(newIdx, 1);
          const insertAt = newIdx < oldIdx ? oldIdx - 1 : oldIdx;
          State.layers.splice(insertAt, 0, comp);
        }
      }
      if (comp && typeof AutoLayout !== 'undefined' && AutoLayout.repositionTextComp) {
        AutoLayout.repositionTextComp(comp, variant);
      }
      // En modo IMAGEN BIG el título tiene colocación medida POR VARIANTE, así
      // que al cambiarla hay que re-estamparla. Va después de
      // repositionTextComp a propósito: esa acaba de re-encajar el título y
      // pisaría los valores buenos. Si esa variante no está medida, no hace
      // nada y queda el encaje automático.
      if (isBigMode() && typeof AutoLayout !== 'undefined' && AutoLayout.applyBigTitle) {
        AutoLayout.applyBigTitle(fid);
      }
      if (typeof Canvas !== 'undefined') Canvas.render();
      if (typeof Layers !== 'undefined') Layers.render();
      // Si este formato es un LIENZO que elige su título (Tittle 1x1), cambiar
      // de título cambia lo que se hornea: re-hornear su composición para que
      // los receptores (POLARIS) no se queden con el título anterior.
      const _ctMaestro = typeof ComposicionTexto !== 'undefined' ? ComposicionTexto.deMaestro(fid) : null;
      if (_ctMaestro) {
        ComposicionTexto.regenerar(_ctMaestro).then(() => {
          if (typeof Canvas !== 'undefined') Canvas.render();
        });
      }
    };

    // Si la composición elegida aún no existe (sin contenido), generarla VACÍA para que su
    // capa siga apareciendo en el panel (con su lápiz) y se pueda volver a cambiar o rellenar.
    const exists = opt && State.layers.find(l => l[opt.flag]);
    if (opt && !exists) {
      let p = null;
      const _ct = typeof ComposicionTexto !== 'undefined' ? ComposicionTexto.deVariante(variant) : null;
      if (_ct)
        p = ComposicionTexto.generar(_ct);
      else if (variant === 'MUX4' && typeof Composicion !== 'undefined')
        p = Composicion.generate();
      else if (variant === 'MOVIL' && typeof ComposicionMovil !== 'undefined')
        p = ComposicionMovil.generate();
      if (p && typeof p.then === 'function') { p.then(_finish); return; }
    }
    _finish();
  }

  // ── COPIAR ATRIBUTOS ENTRE PARES DE TEXTO ─────────────────
  // HORIZONTAL ⇄ MUX4 TXT · VERTICAL ⇄ MOVIL TXT
  const TEXT_PAIRS = {
    'TEXTO HORIZONTAL': 'MUX4 TXT',
    'MUX4 TXT':         'TEXTO HORIZONTAL',
    'TEXTO VERTICAL':   'MOVIL TXT',
    'MOVIL TXT':        'TEXTO VERTICAL',
  };
  function getTextPair(fid) { return TEXT_PAIRS[fid] || null; }

  // ── ROL FANART ────────────────────────────────────────────
  const FANART_FORMATS = ['FANART', 'FANART MÓVIL', 'FANART DEST.', 'FANART MOD N'];
  function isFanartFormat(fid) { return FANART_FORMATS.includes(fid); }

  // ── ELEGIR TÍTULO ACTIVO POR FORMATO ──────────────────────
  // Devuelve la capa de título (isTitleLayerH/V) que debe mostrarse en este formato.
  // Con fallback: si solo hay uno, se usa para los dos.
  function _formatNeedsTitleOrient(fid) {
    if (fid === 'MUX4 TXT' || fid === 'TEXTO HORIZONTAL' || fid === 'COM TITULO H' || fid === 'TÍTULO FICHA') return 'H';
    if (fid === 'MOVIL TXT' || fid === 'TEXTO VERTICAL') return 'V';
    // Receptores no-maestros: según la variante de texto que tengan
    const v = getTextVariant(fid);
    if (v === 'H' || v === 'MUX4' || v === 'TITLE_H' || v === 'COM_H') return 'H';
    if (v === 'V' || v === 'MOVIL' || v === 'TITLE_V') return 'V';
    return null;
  }
  function getActiveTitleForFormat(fid) {
    const orient = _formatNeedsTitleOrient(fid);
    if (!orient) return null;
    const titleH = State.layers.find(l => l.isTitleLayerH);
    const titleV = State.layers.find(l => l.isTitleLayerV);
    if (orient === 'H') return titleH || titleV || null;
    if (orient === 'V') return titleV || titleH || null;
    return null;
  }
  // Devuelve la lista de orientaciones que necesita un formato (para visibilidad)
  function isActiveTitleForFormat(layer, fid) {
    return getActiveTitleForFormat(fid) === layer;
  }

  // ── GUÍAS DE COMPOSICIÓN ──────────────────────────────────
  function getGuides(fid) { return State.guides[fid] || []; }
  function hasGuides(fid) { return getGuides(fid).length > 0; }
  function areGuidesVisible(fid) {
    const v = State.guidesVisible?.[fid];
    return v === undefined ? true : !!v;
  }
  function areGuidesLocked(fid) { return !!State.guidesLocked?.[fid]; }
  function isSnapEnabled() { return !!State.snapEnabled; }

  function _refreshUI() {
    if (typeof Canvas !== 'undefined' && Canvas.render) Canvas.render();
    if (typeof Layers !== 'undefined' && Layers.render) Layers.render();
  }
  function addGuide(fid, orient, pos) {
    if (areGuidesLocked(fid)) return null;
    if (typeof History !== 'undefined') History.push();
    if (!State.guides[fid]) State.guides[fid] = [];
    const guide = { id: 'guide_' + Date.now() + '_' + Math.random().toString(36).slice(2), orient, pos: Math.round(pos) };
    State.guides[fid].push(guide);
    State.dirty = true;
    _refreshUI();
    return guide;
  }
  function moveGuide(fid, guideId, pos) {
    if (areGuidesLocked(fid)) return;
    const g = (State.guides[fid] || []).find(x => x.id === guideId);
    if (!g) return;
    g.pos = Math.round(pos);
    State.dirty = true;
    _refreshUI();
  }
  function deleteGuide(fid, guideId) {
    if (areGuidesLocked(fid)) return;
    if (typeof History !== 'undefined') History.push();
    State.guides[fid] = (State.guides[fid] || []).filter(g => g.id !== guideId);
    State.dirty = true;
    _refreshUI();
  }
  function toggleGuidesVisible(fid) {
    if (typeof History !== 'undefined') History.push();
    State.guidesVisible[fid] = !areGuidesVisible(fid);
    State.dirty = true;
    _refreshUI();
  }
  function toggleGuidesLocked(fid) {
    if (typeof History !== 'undefined') History.push();
    State.guidesLocked[fid] = !areGuidesLocked(fid);
    State.dirty = true;
    _refreshUI();
  }
  function toggleSnap() {
    if (typeof History !== 'undefined') History.push();
    State.snapEnabled = !State.snapEnabled;
    State.dirty = true;
    _refreshUI();
  }

  // Visibilidad por rol fanart. Devuelve: true (mostrar), false (ocultar) o null (no aplica).
  function fanartRoleVisibility(layerId, formatName) {
    const role = State.layerRoles?.[layerId];
    const isF  = FANART_FORMATS.includes(formatName);
    if (role === 'fanart') return isF;  // el fanart solo se ve en formatos FANART
    // Regla del diseñador: si llega un FANART, ESA imagen sustituye al montaje.
    // `imagen_big` entra aquí por lo mismo que subject y background: en modo BIG
    // la creatividad completa también queda tapada por el fanart. auto-layout.js
    // ya lo daba por hecho al maquetar ("tapados por el fanart"), pero la
    // visibilidad no lo contemplaba y la capa BIG se seguía PINTANDO encima.
    if (isF && (role === 'subject' || role === 'background' || role === 'imagen_big')) {
      const hasFanart = State.layers.some(l => State.layerRoles?.[l.id] === 'fanart');
      if (hasFanart) return false;      // subject / fondo / BIG tapados por el fanart
    }
    return null;                         // no aplica regla fanart
  }

  function _cloneLayerToFormat(layer, destFormat, fy) {
    const c = { ...layer };
    c.id = 'layer_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    c.exclusiveFormat = destFormat;
    if (layer.params)         c.params = { ...layer.params };
    if (layer.solidParams)    c.solidParams = { ...layer.solidParams };
    if (layer.gradientParams) c.gradientParams = { ...layer.gradientParams };
    if (layer.textParams) {
      c.textParams = { ...layer.textParams, runs: (layer.textParams.runs || []).map(r => ({ ...r })) };
      if (typeof c.textParams.size === 'number') c.textParams.size = Math.round(c.textParams.size * fy);
      c.textParams.runs.forEach(r => { if (typeof r.size === 'number') r.size = Math.round(r.size * fy); });
    }
    return c;
  }

  function _scaleParamsForCopy(p, isText, fx, fy) {
    // scaleX/scaleY usan UN ÚNICO factor uniforme (mín) → no deforma capas.
    const fScale = Math.min(fx, fy);
    const out = {
      x: Math.round((p.x ?? 0) * fx),
      y: Math.round((p.y ?? 0) * fy),
      rotation: p.rotation ?? 0,
      scaleX: isText ? (p.scaleX ?? 100) : Math.round((p.scaleX ?? 100) * fScale * 10) / 10,
      scaleY: isText ? (p.scaleY ?? 100) : Math.round((p.scaleY ?? 100) * fScale * 10) / 10,
    };
    if (p.visible !== undefined) out.visible = p.visible;
    return out;
  }

  // Copia TODOS los atributos del formato actual a su pareja, reescalados a su tamaño.
  function propagateTextAttributes(source) {
    const dest = TEXT_PAIRS[source];
    if (!dest) return;
    const srcSize = State.formatSizes[source], destSize = State.formatSizes[dest];
    if (!srcSize || !destSize) return;
    if (typeof History !== 'undefined') History.push();

    const fx = destSize.w / srcSize.w;
    const fy = destSize.h / srcSize.h;

    // 1. Maquetación
    if (State.layoutConfig[source]) State.layoutConfig[dest] = { ...State.layoutConfig[source] };
    else delete State.layoutConfig[dest];

    // 2. Quitar capas exclusivas actuales del destino y sus params
    const removed = State.layers.filter(l => l.exclusiveFormat === dest).map(l => l.id);
    State.layers = State.layers.filter(l => l.exclusiveFormat !== dest);
    if (State.formatParams[dest]) removed.forEach(id => { delete State.formatParams[dest][id]; });

    // 3. Punto de inserción (tras sistema / composiciones / título)
    let insertIdx = 0;
    while (insertIdx < State.layers.length && (
      State.layers[insertIdx].isComposicion || State.layers[insertIdx].isComposicionMovil ||
      State.layers[insertIdx].isComposicionTextoH ||
      State.layers[insertIdx].isComposicionTextoV || State.layers[insertIdx].isTitleLayer
    )) insertIdx++;

    // 4. Clonar capas exclusivas del origen → destino (escaladas), conservando el orden
    if (!State.formatParams[dest]) State.formatParams[dest] = {};
    const srcLayers = State.layers.filter(l => l.exclusiveFormat === source);
    [...srcLayers].reverse().forEach(srcLayer => {
      const clone = _cloneLayerToFormat(srcLayer, dest, fy);
      State.layers.splice(insertIdx, 0, clone);
      const sp = State.formatParams[source]?.[srcLayer.id] || _defaultParams();
      State.formatParams[dest][clone.id] = _scaleParamsForCopy(sp, srcLayer.type === 'text', fx, fy);
    });

    // 5. Imagen de título (capa compartida): copiar sus params escalados
    const titleLayer = State.layers.find(l => l.isTitleLayer);
    if (titleLayer) {
      const sp = State.formatParams[source]?.[titleLayer.id];
      if (sp) State.formatParams[dest][titleLayer.id] = _scaleParamsForCopy(sp, false, fx, fy);
    }
    State.dirty = true;

    // 6. Regenerar la composición del destino y refrescar
    const _done = () => {
      if (typeof Canvas !== 'undefined') Canvas.render();
      if (typeof Layers !== 'undefined') Layers.render();
    };
    let p = null;
    if (dest === 'MUX4 TXT' && typeof Composicion !== 'undefined') p = Composicion.generate();
    else if (dest === 'MOVIL TXT' && typeof ComposicionMovil !== 'undefined') p = ComposicionMovil.generate();
    else if (dest === 'TEXTO HORIZONTAL' && typeof ComposicionTexto !== 'undefined') p = ComposicionTexto.generate('TEXTO HORIZONTAL', 'COMPOSICIÓN TEXTO HORIZONTAL', 'isComposicionTextoH');
    else if (dest === 'TEXTO VERTICAL' && typeof ComposicionTexto !== 'undefined') p = ComposicionTexto.generate('TEXTO VERTICAL', 'COMPOSICIÓN TEXTO VERTICAL', 'isComposicionTextoV');
    if (p && typeof p.then === 'function') p.then(_done); else _done();
  }

  return { init, setActiveFormat, toggleOk, getLayerParams, setLayerParam, resolveVisual, isVisualExclusive, setVisualExclusive, linkLayers, unlinkLayer, refreshGrid: _renderFormatGrid, getTextVariant, setTextVariant, getTextVariantOptions, displayLabel, fullName, getTextPair, propagateTextAttributes, isFanartFormat, fanartRoleVisibility, syncMaskAcrossFormats, recomputeMaskForFormat,
    isBigMode,
    getActiveTitleForFormat, isActiveTitleForFormat,
    getGuides, hasGuides, areGuidesVisible, areGuidesLocked, isSnapEnabled,
    addGuide, moveGuide, deleteGuide, toggleGuidesVisible, toggleGuidesLocked, toggleSnap };
})();
