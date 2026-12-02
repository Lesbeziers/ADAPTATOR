// ============================================================
// PROJECT.JS — Guardar y abrir proyecto
// ============================================================

const Project = (() => {

  const VERSION = 2;

  // Todas las composiciones auto-generadas con su nombre oficial: las dos
  // propias (MUX4 y MOVIL) más las de COMPOSICIONES_TEXTO (state.js). Una sola
  // lista para guardar, sanear y pre-insertar: antes eran tres copias.
  const _COMPS_META = [
    { flag: 'isComposicion',       name: 'COMPOSICIÓN TÍTULO' },
    { flag: 'isComposicionMovil',  name: 'COMPOSICIÓN MOVIL TEXTO' },
    ...COMPOSICIONES_TEXTO.map(e => ({ flag: e.flag, name: e.nombre })),
  ];

  // ── BOTONES ───────────────────────────────────────────────
  // Los listeners de los botones reales (#btn-abrir, #btn-guardar) viven
  // en ui.js y llaman a Project.open() / Project.save() vía la API expuesta.

  function init() { /* no-op: bindings reales en ui.js */ }

  // ── MODAL DE GUARDADO ─────────────────────────────────────

  function _showSaveModal() {
    document.getElementById('project-save-modal')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'project-save-modal';
    overlay.style.cssText = `
      position:fixed;inset:0;background:rgba(0,0,0,0.75);
      z-index:99000;display:flex;align-items:center;justify-content:center;
    `;
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    const modal = document.createElement('div');
    modal.style.cssText = `
      background:#161616;border:1px solid #2e2e2e;border-radius:4px;
      width:360px;padding:0;overflow:hidden;
      box-shadow:0 16px 48px rgba(0,0,0,0.7);
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding:14px 16px;background:#111;border-bottom:1px solid #2e2e2e;
      font-family:var(--font);font-size:13px;font-weight:700;
      letter-spacing:0.12em;text-transform:uppercase;color:var(--col-yellow);
    `;
    header.textContent = 'GUARDAR PROYECTO';

    const body = document.createElement('div');
    body.style.cssText = 'padding:16px;display:flex;flex-direction:column;gap:8px;';

    const desc = document.createElement('p');
    desc.style.cssText = `
      font-family:var(--font);font-size:11px;color:#777;
      margin:0 0 8px;line-height:1.5;
    `;
    desc.textContent = 'Elige cómo quieres guardar el proyecto:';

    const nameLabel = document.createElement('div');
    nameLabel.style.cssText = `
      font-family:var(--font);font-size:10px;font-weight:700;
      letter-spacing:0.08em;text-transform:uppercase;color:#888;margin-bottom:2px;
    `;
    nameLabel.textContent = 'Nombre del archivo';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = State.projectName || 'proyecto';
    nameInput.style.cssText = `
      width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:6px;
      background:#1e1e1e;border:1px solid #2e2e2e;border-radius:3px;
      font-family:var(--font);font-size:12px;color:#ddd;outline:none;
    `;
    nameInput.addEventListener('focus', () => { nameInput.style.borderColor = '#555'; });
    nameInput.addEventListener('blur',  () => { nameInput.style.borderColor = '#2e2e2e'; });
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); btnZip.click(); }
      if (e.key === 'Escape') { e.preventDefault(); overlay.remove(); }
    });
    setTimeout(() => { nameInput.focus(); nameInput.select(); }, 0);

    const _getName = () => _sanitizeFilename(nameInput.value.trim()) || 'proyecto';

    const btnZip = _makeModalBtn(
      'Guardar todo el proyecto',
      'ZIP con imágenes + configuración',
      () => { overlay.remove(); _saveZip(_getName()); }
    );
    const btnJson = _makeModalBtn(
      'Guardar configuración',
      'Solo el JSON (mismas imágenes, distinta config)',
      () => { overlay.remove(); _saveJson(_getName()); }
    );
    const btnCancel = document.createElement('button');
    btnCancel.textContent = 'CANCELAR';
    btnCancel.style.cssText = `
      margin-top:4px;height:26px;padding:0 16px;border-radius:2px;
      font-family:var(--font);font-size:10px;font-weight:700;
      letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;
      background:transparent;border:1px solid #444;color:#777;
      transition:color 0.15s,border-color 0.15s;align-self:flex-end;
    `;
    btnCancel.addEventListener('mouseenter', () => { btnCancel.style.color='#ccc'; btnCancel.style.borderColor='#666'; });
    btnCancel.addEventListener('mouseleave', () => { btnCancel.style.color='#777'; btnCancel.style.borderColor='#444'; });
    btnCancel.addEventListener('click', () => overlay.remove());

    body.appendChild(desc);
    body.appendChild(nameLabel);
    body.appendChild(nameInput);
    body.appendChild(btnZip);
    body.appendChild(btnJson);
    body.appendChild(btnCancel);
    modal.appendChild(header);
    modal.appendChild(body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  function _makeModalBtn(title, subtitle, onClick) {
    const btn = document.createElement('div');
    btn.style.cssText = `
      padding:12px 14px;background:#1e1e1e;border:1px solid #2e2e2e;
      border-radius:3px;cursor:pointer;transition:border-color 0.12s,background 0.12s;
    `;
    const t = document.createElement('div');
    t.style.cssText = 'font-family:var(--font);font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#ccc;';
    t.textContent = title;
    const s = document.createElement('div');
    s.style.cssText = 'font-family:var(--font);font-size:10px;color:#555;margin-top:3px;';
    s.textContent = subtitle;
    btn.appendChild(t);
    btn.appendChild(s);
    btn.addEventListener('mouseenter', () => { btn.style.background='#252525'; btn.style.borderColor='#444'; });
    btn.addEventListener('mouseleave', () => { btn.style.background='#1e1e1e'; btn.style.borderColor='#2e2e2e'; });
    btn.addEventListener('click', onClick);
    return btn;
  }

  // ── SERIALIZAR ESTADO ─────────────────────────────────────

  // Quita claves de formato SINTÉTICAS (prefijo `__`, p. ej. el formato
  // fantasma `__FOCAL__` del modo encuadre) que nunca deben persistirse.
  // Protege contra fugas si la página se cierra a media sesión de encuadre.
  function _scrubSyntheticFormats(fp) {
    const out = {};
    Object.keys(fp || {}).forEach(fid => {
      if (fid.startsWith('__')) return;
      out[fid] = fp[fid];
    });
    return out;
  }

  function _serializeState(includeImages) {
    const compLayer = State.layers.find(l => l.isComposicion);
    const composicionParams = compLayer ? _extractCompParams(compLayer.id) : null;
    // IDs+params de TODAS las composiciones, para que al cargar conserven sus posiciones
    // y el regenerado encuentre la capa existente (no genere un ID nuevo y pierda los params).
    const _findComp = (flag) => State.layers.find(l => l[flag]);
    const _saveComp = (flag) => {
      const c = _findComp(flag);
      if (!c) return null;
      return { id: c.id, params: _extractCompParams(c.id) };
    };
    const composiciones = {};
    _COMPS_META.forEach(m => { composiciones[m.flag] = _saveComp(m.flag); });

    // Preservar orden exacto, excluir TODAS las capas auto-generadas:
    // - composiciones horneadas (MUX4, Movil, Amazon, TextoH, TextoV) — se regeneran
    // - marcas, molduras, máscaras — son sistémicas
    // (las capas con _layoutGenerated SÍ se guardan: se restaurarán y la maquetación
    //  no se re-aplica, así que sus posiciones manuales se conservan)
    const _usedFilenames = new Set();
    const _contentToFile = new Map(); // content (dataURL) → srcFilename, para deduplicar
    const layers = State.layers
      .filter(l => !esComposicionAuto(l)
                && !l.isMolduraFanart && !l.isMascaraBlur)
      .map(layer => {
        const l = { ...layer, params: { ...layer.params } };
        if (!l.src) return l;

        // Logos: guardar solo la ruta, no el dataURL
        if (l.isLogo) {
          l.srcType = 'path';
          l.src     = l.logoPath;
          return l;
        }

        // Assets de la PROPIA herramienta (el logo Colección M+ que la
        // maquetación de MOD N mete como capa): se referencian por ruta, no se
        // copian a imagenes/. Antes acababan en la carpeta del usuario como un
        // asset suyo —"coleccionM.png"— cuando no lo son y además ya viven
        // dentro de Adaptator. Mismo trato que los logos.
        if (l.systemPath) {
          l.srcType = 'path';
          l.src     = l.systemPath;
          return l;
        }

        // Capas sin dataURL: solo guardar referencia
        if (!l.src.startsWith('data:')) {
          l.srcType = 'path';
          return l;
        }

        // Imágenes importadas (dataURL)
        l.srcType = 'data';
        // Dedupe por CONTENIDO: si varias capas comparten la misma imagen (p.ej.
        // duplicados), todas apuntan al MISMO archivo → se guarda una sola vez.
        const _content = l.srcOriginal || l.src;
        if (_contentToFile.has(_content)) {
          l.srcFilename = _contentToFile.get(_content);
        } else {
          // Nombre ORIGINAL del archivo importado (no el de la capa). Dedupe de
          // NOMBRE para que dos imágenes DISTINTAS con el mismo nombre no colisionen.
          l.srcFilename = _uniqueFilename(
            l.originalFilename || (_sanitizeFilename(l.name) + '.' + _mimeToExt(l.originalMimeType)),
            _usedFilenames
          );
          _contentToFile.set(_content, l.srcFilename);
        }

        if (!includeImages) delete l.src;

        return l;
      });

    return {
      version:           VERSION,
      projectName:       State.projectName || 'Sin título',
      activeModality:    State.activeModality,
      activeFormat:      State.activeFormat,
      precioAfiliacion:  State.precioAfiliacion,
      formatOk:          State.formatOk          || {},
      formatParams:      _scrubSyntheticFormats(State.formatParams),
      formatMaskEnabled: State.formatMaskEnabled  || {},
      systemVisibility:  State.systemVisibility   || {},
      overlays:          State.overlays           ? { ...State.overlays } : null,
      layerRoles:        State.layerRoles         ? { ...State.layerRoles } : {},
      focalFrames:       State.focalFrames        ? { ...State.focalFrames } : {},
      composicionParams,
      composicionId:     compLayer?.id || null,
      composiciones, // ← NUEVO: IDs+params de todas las composiciones
      pastilla:          typeof Pastilla !== 'undefined' ? Pastilla.serialize() : null,
      pastillaFreemium:  typeof Pastilla !== 'undefined' ? Pastilla.serializeFreemium() : null,
      layout:            typeof Layout   !== 'undefined' ? Layout.serialize()   : null,
      formatTextVariant: State.formatTextVariant ? { ...State.formatTextVariant } : {},
      tituloFichaManual: !!State.tituloFichaManual,
      tituloFichaW:      State.formatSizes?.['TÍTULO FICHA']?.w || null,
      guides:            State.guides        ? { ...State.guides }        : {},
      guidesVisible:     State.guidesVisible ? { ...State.guidesVisible } : {},
      guidesLocked:      State.guidesLocked  ? { ...State.guidesLocked }  : {},
      snapEnabled:       !!State.snapEnabled,
      layers,
    };
  }

  function _extractCompParams(compId) {
    const result = {};
    Object.entries(State.formatParams || {}).forEach(([fid, params]) => {
      if (params[compId]) result[fid] = { ...params[compId] };
    });
    return result;
  }

  // Garantiza un nombre de archivo único dentro del ZIP: el primero conserva su
  // nombre original tal cual; si otro coincide, se le añade sufijo (_2, _3, …).
  // Evita que dos capas con el mismo nombre de origen colisionen en imagenes/ y
  // acaben compartiendo binario al reabrir.
  function _uniqueFilename(name, used) {
    if (!used.has(name)) { used.add(name); return name; }
    const dot  = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext  = dot > 0 ? name.slice(dot)    : '';
    let i = 2, candidate;
    do { candidate = `${base}_${i}${ext}`; i++; } while (used.has(candidate));
    used.add(candidate);
    return candidate;
  }

  function _mimeToExt(mime) {
    const map = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' };
    return map[mime] || 'png';
  }

  // ── GUARDAR ZIP ───────────────────────────────────────────

  async function _saveZip(filename) {
    if (typeof JSZip === 'undefined') {
      alert('JSZip no está cargado. Asegúrate de incluir assets/js/jszip.min.js');
      return;
    }

    try {
      const zip       = new JSZip();
      const data      = _serializeState(true);
      const imgFolder = zip.folder('imagenes');
      const baseName  = _sanitizeFilename(filename) || _sanitizeFilename(State.projectName) || 'proyecto';

      const _writtenFiles = new Set(); // evita escribir dos veces el mismo binario compartido
      for (const layer of data.layers) {
        if (layer.srcType === 'data' && layer.srcFilename) {
          // Ya escrito por otra capa con la misma imagen (dedupe por contenido):
          // no lo volvemos a meter, pero sí limpiamos su dataURL del JSON.
          if (_writtenFiles.has(layer.srcFilename)) {
            delete layer.src;
            delete layer.srcOriginal;
            continue;
          }
          // Siempre que exista, guardamos el original (4K). Si solo había proxy
          // — caso raro de proyecto cargado sin original — usamos lo que haya.
          const sourceUrl = layer.srcOriginal || layer.src;
          if (!sourceUrl) continue;
          try {
            const blob = await (await fetch(sourceUrl)).blob();
            imgFolder.file(layer.srcFilename, blob);
            _writtenFiles.add(layer.srcFilename);
            // El binario en imagenes/ es la fuente canónica; no duplicamos
            // base64 dentro del JSON (ahorra >20 MB por capa 4K).
            delete layer.src;
            delete layer.srcOriginal;
          } catch (e) {
            console.warn('[Project] No se pudo añadir al ZIP:', layer.srcFilename, e);
          }
        }
      }

      // El JSON dentro del ZIP usa el mismo nombre que el archivo descargado.
      // La carga lo localiza por el primer .json en la raíz del ZIP.
      zip.file(baseName + '.json', JSON.stringify(data, null, 2));

      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      _download(blob, baseName + '.adaptator.zip', 'application/zip');
    } catch (err) {
      console.error('[Project] Error al guardar ZIP:', err);
      alert('No se ha podido guardar el ZIP del proyecto.\n\n' + (err?.message || err));
    }
  }

  // ── GUARDAR JSON ──────────────────────────────────────────

  function _saveJson(filename) {
    try {
      const data = _serializeState(true); // siempre incluir dataURLs
      const baseName = _sanitizeFilename(filename) || _sanitizeFilename(State.projectName) || 'proyecto';
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      _download(blob, baseName + '.adaptator.json', 'application/json');
    } catch (err) {
      console.error('[Project] Error al guardar JSON:', err);
      alert('No se ha podido guardar el JSON del proyecto.\n\n' + (err?.message || err));
    }
  }

  // ── ABRIR PROYECTO ────────────────────────────────────────
  //
  // El flujo histórico: el usuario guarda como .adaptator.zip, lo descomprime
  // (macOS lo hace en automático con doble clic), y abre la CARPETA resultante.
  // Dentro hay un .json + subcarpeta `imagenes/`. Por eso usamos
  // `webkitdirectory`: así recibimos TODA la carpeta y podemos cargar el JSON
  // emparejando cada `srcFilename` con su binario en `imagenes/`.
  //
  // Es la ÚNICA vía de apertura desde la interfaz: el botón Abrir
  // (`btn-abrir` en ui.js) llama a `open()`, y el selector solo deja elegir
  // carpetas, nunca un fichero suelto.
  //
  // `openFile()` (ZIP sin descomprimir o JSON autosuficiente) sigue exportado
  // pero NINGÚN botón lo llama. Solo se alcanza por código, p. ej. desde un
  // harness de pruebas.

  function open() {
    const input = document.createElement('input');
    input.type = 'file';
    // Atributos para selección de carpeta — algunos navegadores requieren ambos
    input.webkitdirectory = true;
    input.directory = true;
    input.multiple = true;
    input.addEventListener('change', async e => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      await _loadFolder(files);
    });
    input.click();
  }

  // Apertura alternativa: archivo único (.zip o .json autosuficiente).
  // Sin botón en la interfaz; ver el comentario de `open()`.
  function openFile() {
    const input = document.createElement('input');
    input.type   = 'file';
    input.accept = '.adaptator,.zip,.json,.adaptator.json,.adaptator.zip';
    input.addEventListener('change', async e => {
      const file = e.target.files[0];
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.zip') || lower.endsWith('.adaptator')) {
        await _loadZip(file);
      } else {
        await _loadJson(file);
      }
    });
    input.click();
  }

  // ── CARGAR CARPETA DESCOMPRIMIDA ──────────────────────────

  async function _loadFolder(files) {
    // 1) Si la carpeta sólo contiene un ZIP, delegar a _loadZip
    const zipFile = files.find(f => /\.(zip|adaptator)$/i.test(f.name));
    const jsonFiles = files.filter(f => /\.json$/i.test(f.name));
    if (zipFile && jsonFiles.length === 0) {
      await _loadZip(zipFile);
      return;
    }

    // 2) Localizar el JSON del proyecto. Preferimos el de menor profundidad
    //    (típicamente está en la raíz de la carpeta seleccionada).
    if (jsonFiles.length === 0) {
      alert('No se ha encontrado ningún archivo .json en la carpeta.');
      return;
    }
    jsonFiles.sort((a, b) => {
      const da = (a.webkitRelativePath || a.name).split('/').length;
      const db = (b.webkitRelativePath || b.name).split('/').length;
      return da - db;
    });
    const jsonFile = jsonFiles[0];

    let data;
    try {
      data = JSON.parse(await jsonFile.text());
    } catch (err) {
      console.error('[Project] JSON malformado:', err);
      alert('El archivo .json contiene datos inválidos.');
      return;
    }

    // 3) Indexar imágenes por nombre. Buscamos en `imagenes/` (caso normal) y
    //    también en cualquier subruta por si el usuario reorganizó la carpeta.
    const imageByName = new Map();
    for (const f of files) {
      const rel = (f.webkitRelativePath || f.name).toLowerCase();
      if (rel.endsWith('.json')) continue;
      // Indexar por nombre simple — el JSON referencia `srcFilename` sin ruta.
      const base = f.name;
      if (!imageByName.has(base)) imageByName.set(base, f);
    }

    // 4) Convertir cada imagen referenciada a dataURL
    const faltantes = [];
    for (const layer of (data.layers || [])) {
      if (layer.srcType === 'data' && layer.srcFilename && !layer.src) {
        const f = imageByName.get(layer.srcFilename);
        if (!f) { faltantes.push(layer.srcFilename); continue; }
        try {
          const buf = await f.arrayBuffer();
          const mime = layer.originalMimeType || f.type || _extToMime(f.name);
          // Convertir a base64 sin pasar por FileReader (más rápido y predecible)
          let bin = '';
          const bytes = new Uint8Array(buf);
          for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          layer.src = `data:${mime};base64,${btoa(bin)}`;
        } catch (err) {
          console.warn('[Project] No se pudo leer', f.name, err);
          faltantes.push(layer.srcFilename);
        }
      }
    }

    if (faltantes.length > 0) {
      console.warn('[Project] Imágenes no encontradas en la carpeta:', faltantes);
      alert(
        `No se han encontrado ${faltantes.length} imagen(es) referenciada(s) por el proyecto.\n\n` +
        `Las capas afectadas se cargarán sin imagen. Verifica que la subcarpeta "imagenes/" está dentro de la carpeta seleccionada.`
      );
    }

    _applyState(data);
  }

  // ── CARGAR ZIP ────────────────────────────────────────────

  async function _loadZip(file) {
    if (typeof JSZip === 'undefined') {
      alert('JSZip no está cargado.');
      return;
    }

    let zip;
    try {
      zip = await JSZip.loadAsync(file);
    } catch (err) {
      console.error('[Project] ZIP corrupto:', err);
      alert('No se ha podido leer el ZIP. El archivo puede estar corrupto.');
      return;
    }

    // Localizar el JSON del proyecto en la raíz del ZIP. Aceptamos tanto el
    // nombre estable 'proyecto.json' (formato actual) como cualquier .json en
    // raíz (proyectos guardados antes con ${projectName}.json).
    const rootJsonFiles = zip.file(/\.json$/i).filter(f => !f.name.includes('/'));
    const jsonFile = zip.file('proyecto.json') || rootJsonFiles[0] || null;
    if (!jsonFile) { alert('ZIP inválido: no contiene un .json de proyecto.'); return; }

    let data;
    try {
      data = JSON.parse(await jsonFile.async('string'));
    } catch (err) {
      console.error('[Project] JSON malformado:', err);
      alert('El archivo de proyecto contiene un JSON inválido.');
      return;
    }

    // Restaurar imágenes desde el ZIP usando el MIME real (no asumimos PNG)
    for (const layer of (data.layers || [])) {
      if (layer.srcType === 'data' && layer.srcFilename) {
        const imgFile = zip.file('imagenes/' + layer.srcFilename);
        if (imgFile) {
          const b64  = await imgFile.async('base64');
          const mime = layer.originalMimeType || _extToMime(layer.srcFilename);
          layer.src = `data:${mime};base64,${b64}`;
        }
      }
      // Logos (srcType === 'path'): layer.src ya está como ruta relativa
    }

    _applyState(data);
  }

  // ── CARGAR JSON ───────────────────────────────────────────

  async function _loadJson(file) {
    let text;
    try {
      text = await file.text();
    } catch (err) {
      console.error('[Project] No se pudo leer el archivo:', err);
      alert('No se ha podido leer el archivo de proyecto.');
      return;
    }
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      console.error('[Project] JSON malformado:', err);
      alert('El archivo no es un JSON de proyecto válido.');
      return;
    }

    // Si el JSON viene del INTERIOR de un .adaptator.zip descomprimido y se
    // abrió como archivo suelto (no como carpeta), las imágenes están aparte
    // y no se pueden recuperar. Aviso y dejo continuar con capas vacías.
    const sinImagenes = (data.layers || []).filter(l =>
      l.srcType === 'data' && l.srcFilename && !l.src
    );
    if (sinImagenes.length > 0) {
      const seguir = confirm(
        `Faltan ${sinImagenes.length} imagen(es) en este JSON.\n\n` +
        `Si el JSON estaba dentro de una carpeta descomprimida con subcarpeta "imagenes/", ` +
        `usa el botón "Abrir proyecto" y selecciona la CARPETA, no el .json suelto.\n\n` +
        `¿Continuar de todos modos? Las capas afectadas quedarán sin imagen.`
      );
      if (!seguir) return;
    }

    _applyState(data);
  }

  function _extToMime(filename) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    const map = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
    return map[ext] || 'image/png';
  }

  // ── APLICAR ESTADO ────────────────────────────────────────

  function _applyState(data) {
    if (!data || typeof data !== 'object') {
      alert('El archivo no contiene datos de proyecto válidos.');
      return;
    }

    // Versionado: si el archivo viene con una versión superior a la que conoce
    // este editor, avisamos antes de continuar (puede faltar/sobrar info).
    const fileVersion = Number(data.version) || 1;
    if (fileVersion > VERSION) {
      const seguir = confirm(
        `Este proyecto fue guardado con una versión más reciente (v${fileVersion}) ` +
        `que el editor actual (v${VERSION}). Es posible que algunos datos no se ` +
        `restauren correctamente. ¿Quieres continuar de todos modos?`
      );
      if (!seguir) return;
    }

    // ── Estado base ──────────────────────────────────────────
    State.projectName    = data.projectName    ?? 'Sin título';
    State.activeModality = data.activeModality ?? null;
    State.activeFormat   = data.activeFormat   ?? null;
    State.precioAfiliacion = data.precioAfiliacion ?? '999';
    // Proyectos de antes de la reorganización del 2026-11-30: Módulos Dobles + N
    // se fundió en BOB (id 'dispositivos') y PERFIL pasó de Otros a BOB. La
    // modalidad guardada puede no existir ya o no contener el formato activo:
    // manda la modalidad a la que pertenece HOY el formato.
    const modDelFormato = State.modalities.find(m => m.formats.includes(State.activeFormat));
    if (modDelFormato) State.activeModality = modDelFormato.id;
    else if (State.activeModality === 'modulos_dobles') State.activeModality = 'dispositivos';
    State.formatOk       = data.formatOk       ?? {};
    State.formatParams   = data.formatParams   ?? {};
    State.formatMaskEnabled = data.formatMaskEnabled ?? {};

    // ── Reset de campos que NO deben heredarse del proyecto previo ──
    // Selección, origins de multi-drag y roles que no estén en el archivo.
    State.selectedLayerId  = null;
    State.selectedLayerIds = [];
    State._multiOrigins    = {};
    State.layerRoles       = data.layerRoles       ?? {};
    State.focalFrames      = data.focalFrames      ?? {};   // proyectos antiguos → {} → fallback genérico
    State.systemVisibility = data.systemVisibility ?? {};
    State.overlays         = data.overlays         ?? { mockup: true, txt: true, foco: false };
    State.formatTextVariant = data.formatTextVariant ?? {};
    State.tituloFichaManual = !!data.tituloFichaManual;
    if (State.tituloFichaManual && data.tituloFichaW && State.formatSizes['TÍTULO FICHA']) {
      State.formatSizes['TÍTULO FICHA'].w = data.tituloFichaW;
    }
    State.guides        = data.guides        ?? {};
    State.guidesVisible = data.guidesVisible ?? {};
    State.guidesLocked  = data.guidesLocked  ?? {};
    State.snapEnabled   = !!data.snapEnabled;
    State.dirty            = false;

    // Restaurar pastilla
    if (typeof Pastilla !== 'undefined') {
      Pastilla.restore(data.pastilla);
      Pastilla.restoreFreemium(data.pastillaFreemium);
    }

    // Restaurar maquetación automática
    if (typeof Layout !== 'undefined') Layout.restore(data.layout);

    // Saneamiento defensivo: en JSONs viejos hay capas que heredaron flags de
    // composición por el bug de duplicado (p. ej. una "sombra" con isComposicionTextoH).
    // Si el flag está pero el nombre NO es el oficial → limpiar el flag para
    // que la capa sobreviva como imagen normal.
    const _OFFICIAL_COMP_NAMES = Object.fromEntries(_COMPS_META.map(m => [m.flag, m.name]));
    (data.layers || []).forEach(l => {
      Object.entries(_OFFICIAL_COMP_NAMES).forEach(([flag, officialName]) => {
        if (l[flag] && l.name !== officialName) delete l[flag];
      });
    });

    // Cargar capas en orden exacto guardado, sin composicion ni capas auto-generadas.
    // Las composiciones oficiales se regenerarán limpias al final de _applyState.
    State.layers = (data.layers ?? []).filter(l =>
      !esComposicionAuto(l)
      && !l.isMolduraFanart && !l.isMascaraBlur);
    // Limpiar src corruptos guardados como string "undefined"
    State.layers.forEach(l => { if (l.src === 'undefined') l.src = null; });

    // Logos: reconvertir a dataURL para que el tint (mask-image) funcione
    const logoPromises = State.layers.filter(l => l.isLogo && l.logoPath).map(layer => {
      return new Promise(res => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const cv = document.createElement('canvas');
          cv.width  = img.naturalWidth  || 200;
          cv.height = img.naturalHeight || 200;
          cv.getContext('2d').drawImage(img, 0, 0);
          try { layer.src = cv.toDataURL('image/png'); } catch(e) { layer.src = layer.logoPath; }
          res();
        };
        img.onerror = () => { layer.src = layer.logoPath; res(); };
        img.src = layer.logoPath;
      });
    });

    // Pre-cargar el resto de imágenes: así, cuando el Canvas las inserte en el
    // DOM con el mismo src, el navegador las sirve de caché y naturalWidth/Height
    // están disponibles inmediatamente. Esto sustituye al antiguo setTimeout(300)
    // que era frágil con imágenes pesadas o redes lentas.
    //
    // Además, si la imagen cargada es grande y la capa todavía no tiene proxy
    // (proyectos antiguos o cargas desde ZIP donde el binario es el original),
    // generamos el proxy y conmutamos layer.src → proxy / layer.srcOriginal → 4K.
    const otherImgPromises = State.layers
      .filter(l => !l.isLogo && l.src && typeof l.src === 'string')
      .map(layer => new Promise(res => {
        const img = new Image();
        img.onload  = () => {
          if (!layer.srcOriginal && typeof Layers !== 'undefined' && Layers.makeProxy) {
            const mime  = layer.originalMimeType || 'image/png';
            const proxy = Layers.makeProxy(img, mime);
            if (proxy) {
              layer.srcOriginal = layer.src;
              layer.src         = proxy;
            }
          }
          res();
        };
        img.onerror = () => res(); // resolvemos siempre para no bloquear la carga
        img.src = layer.src;
      }));

    // Restaurar visual del selector de modalidad
    if (State.activeModality) {
      const optionsEl = document.getElementById('modality-options');
      const valueEl   = document.getElementById('modality-value');
      if (optionsEl && valueEl) {
        const opt = optionsEl.querySelector(`[data-id="${State.activeModality}"]`);
        if (opt) {
          optionsEl.querySelectorAll('.custom-select-option').forEach(o => o.classList.remove('selected'));
          opt.classList.add('selected');
          valueEl.textContent = opt.textContent;
        }
      }
    }

    // Invalidar caché de capas de sistema para forzar redibujo con el proyecto nuevo
    if (typeof SystemLayers !== 'undefined' && typeof SystemLayers.invalidate === 'function') {
      SystemLayers.invalidate();
    }

    if (typeof Formats !== 'undefined') Formats.setActiveFormat(State.activeFormat);
    if (typeof Layers  !== 'undefined') Layers.render();
    if (typeof Canvas  !== 'undefined') Canvas.render();
    if (typeof UI      !== 'undefined') UI.updateSliders();

    // Pre-insertar TODAS las composiciones con sus IDs guardados, para que al
    // regenerarse el sistema encuentre la capa existente y no genere un ID nuevo
    // que dejaría huérfanos los formatParams.
    const _preInsertComp = (flag, name, id, params) => {
      if (!id) return;
      const comp = {
        id,
        name,
        [flag]: true,
        visible: true,
        naturalWidth: 0,
        naturalHeight: 0,
        params: { opacity: 100, blur: 0, noise: 0, brightness: 0, contrast: 0, saturation: 0 },
      };
      State.layers.unshift(comp);
      if (params) {
        Object.entries(params).forEach(([fid, p]) => {
          if (!State.formatParams[fid]) State.formatParams[fid] = {};
          State.formatParams[fid][comp.id] = { ...p };
        });
      }
    };

    // Formato nuevo (composiciones): TODAS pre-insertadas con su ID
    if (data.composiciones) {
      _COMPS_META.forEach(meta => {
        const c = data.composiciones[meta.flag];
        if (c?.id) _preInsertComp(meta.flag, meta.name, c.id, c.params);
      });
    } else if (data.composicionParams && data.composicionId) {
      // Formato antiguo (compatibilidad con proyectos previos): solo MUX4
      _preInsertComp('isComposicion', 'COMPOSICIÓN TÍTULO', data.composicionId, data.composicionParams);
    }

    // Regenerar TODAS las composiciones (no solo la del formato activo).
    // Esto pinta el contenido de las capas pre-insertadas.
    Promise.all([...logoPromises, ...otherImgPromises]).then(() => {
      // Re-inicializar capas auto-generadas que no se guardan en el JSON (marcas, etc.)
      if (typeof Canvas !== 'undefined') Canvas.reinitAutoLayers();
      // Encajar el título en Tittle 1x1 si el proyecto es anterior a ese lienzo
      // y no trae posición para él. Solo rellena ese hueco y va ANTES de
      // hornear, para que la composición de POLARIS salga ya con el título
      // encajado.
      //
      // OJO, a propósito SOLO Tittle 1x1: con los proyectos anteriores a COM
      // TITULO H pasa lo mismo (el título queda al 100 % sin encajar), pero
      // rellenarlo cambiaría lo que exportan proyectos ya existentes en
      // COMERCIAL. Medido el 2026-11-20 con EL SER QUERIDO. Es una decisión
      // pendiente del diseñador, no se cambia de rebote.
      if (typeof Layers !== 'undefined' && Layers.applyTitleFitZones) {
        State.layers.filter(l => l.isTitleLayer)
          .forEach(l => Layers.applyTitleFitZones(l, { soloEnFaltantes: ['Tittle 1x1'] }));
      }
      const tasks = [];
      if (typeof Composicion       !== 'undefined') tasks.push(Composicion.generate());
      if (typeof ComposicionMovil  !== 'undefined') tasks.push(ComposicionMovil.generate());
      if (typeof ComposicionTexto  !== 'undefined') tasks.push(ComposicionTexto.generarTodas());
      Promise.all(tasks).then(() => {
        // Posiciones fijas (Tittle 1x1 en POLARIS): mandan sobre lo guardado.
        if (typeof AutoLayout !== 'undefined' && AutoLayout.aplicarPosicionesFijas) AutoLayout.aplicarPosicionesFijas();
        if (typeof Canvas !== 'undefined') Canvas.render();
        if (typeof Layers !== 'undefined') Layers.render();
      });
    });
  }

  // ── HELPERS ───────────────────────────────────────────────

  function _sanitizeFilename(name) {
    return (name || 'imagen').replace(/[^a-zA-Z0-9_\-áéíóúüñÁÉÍÓÚÜÑ]/g, '_').slice(0, 40);
  }

  function _download(blob, filename, type) {
    const url = URL.createObjectURL(blob);
    const a   = Object.assign(document.createElement('a'), { href: url, download: filename });
    a.click();
    URL.revokeObjectURL(url);
  }

  return { init, save: _showSaveModal, open, openFile };
})();
