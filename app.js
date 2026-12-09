import { firebaseConfig, CAFE_ID } from './firebase-config.js';

/* =================== Ajustes generales =================== */
const VERSION = '1.0';
const FB_VER = '10.12.2';
const MODO = (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) ? 'nube' : 'prueba';
const LS_KEY = `stockcafe_${MODO}_${CAFE_ID}`;
const LS_NOMBRE = 'stockcafe_nombre';

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin espacio o bloqueado */ } },
};

const UNIDADES = {
  unidades:   { abbr: 'u', g: 'u', f: 1 },
  cajas:      { abbr: 'cajas', g: 'cajas', f: 1 },
  porciones:  { abbr: 'porc.', g: 'porciones', f: 1 },
  botellas:   { abbr: 'bot.', g: 'botellas', f: 1 },
  gramos:     { abbr: 'g', g: 'm', f: 1 },
  kilos:      { abbr: 'kg', g: 'm', f: 1000 },
  mililitros: { abbr: 'ml', g: 'v', f: 1 },
  litros:     { abbr: 'L', g: 'v', f: 1000 },
};
const UNI_PROD = ['unidades', 'cajas', 'porciones', 'botellas', 'kilos', 'litros'];
const UNI_INS = ['unidades', 'gramos', 'kilos', 'litros', 'mililitros'];
const ORDEN_CAT = {
  producto: ['Empanadas', 'Café', 'Bebidas alcohólicas', 'Dulces', 'Bebidas'],
  insumo: ['Frescos', 'Secos', 'Café'],
};
const TXT_EST = { rojo: 'Sin stock', ambar: 'Bajo', verde: 'OK' };
const TXT_MOV = { entrada: 'Entrada', salida: 'Salida', produccion: 'Producción', ajuste: 'Ajuste', alta: 'Nuevo', baja: 'Eliminado' };

/* =================== Datos iniciales =================== */
const SEED_PROD = [
  ['Empanadas', 'Empanadas', 'cajas'],
  ['Café', 'Café', 'unidades'],
  ['Cerveza', 'Bebidas alcohólicas', 'unidades'],
  ['Vino blanco', 'Bebidas alcohólicas', 'botellas'],
  ['Vino tinto', 'Bebidas alcohólicas', 'botellas'],
  ['Tarta de coco', 'Dulces', 'porciones'],
  ['Pastafrola', 'Dulces', 'porciones'],
  ['Croissant grande', 'Dulces', 'unidades'],
  ['Croissant pequeño', 'Dulces', 'unidades'],
  ['Brownie', 'Dulces', 'unidades'],
  ['Alfajores de maizena', 'Dulces', 'unidades'],
  ['Coca-Cola normal', 'Bebidas', 'unidades'],
  ['Coca-Cola Zero', 'Bebidas', 'unidades'],
  ['Agua', 'Bebidas', 'unidades'],
  ['Água das Pedras normal', 'Bebidas', 'unidades'],
  ['Água das Pedras limón', 'Bebidas', 'unidades'],
  ['Água das Pedras frutos rojos', 'Bebidas', 'unidades'],
  ['Compal naranja', 'Bebidas', 'unidades'],
  ['Compal mango y naranja', 'Bebidas', 'unidades'],
  ['Compal frutos rojos', 'Bebidas', 'unidades'],
  ['Compal manzana', 'Bebidas', 'unidades'],
  ['Compal durazno', 'Bebidas', 'unidades'],
  ['Compal maracuyá', 'Bebidas', 'unidades'],
  ['Fuze Tea', 'Bebidas', 'unidades'],
];
const SEED_INS = [
  ['Huevos', 'Frescos', 'unidades', 1],
  ['Manteca', 'Frescos', 'gramos', 1000],
  ['Leche', 'Frescos', 'litros', 1],
  ['Azúcar', 'Secos', 'gramos', 1000],
  ['Cacao', 'Secos', 'gramos', 1000],
  ['Harina', 'Secos', 'gramos', 1000],
  ['Café en grano / molido', 'Café', 'gramos', 1000],
];

function slug(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function semilla() {
  const t = Date.now();
  const p = SEED_PROD.map(([nombre, categoria, unidad], i) => ({
    id: 'p-' + slug(nombre), tipo: 'producto', nombre, categoria, unidad, stock: 0, minimo: 0, paso: 1,
    esDulce: categoria === 'Dulces', receta: null, orden: i, creado: t,
  }));
  const s = SEED_INS.map(([nombre, categoria, unidad, paso], i) => ({
    id: 'i-' + slug(nombre), tipo: 'insumo', nombre, categoria, unidad, stock: 0, minimo: 0, paso,
    esDulce: false, receta: null, orden: i, creado: t,
  }));
  return [...p, ...s];
}

/* =================== Utilidades =================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const r3 = n => Math.round((Number(n) || 0) * 1000) / 1000;
const nf = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const parseNum = s => { const n = parseFloat(String(s ?? '').trim().replace(',', '.')); return isFinite(n) ? n : NaN; };
const abbr = u => (UNIDADES[u] || { abbr: u }).abbr;

function partes(n, unidad) {
  n = r3(n);
  if (unidad === 'gramos' && Math.abs(n) >= 1000) return [nf.format(n / 1000), 'kg'];
  if (unidad === 'mililitros' && Math.abs(n) >= 1000) return [nf.format(n / 1000), 'L'];
  if (unidad === 'kilos' && n && Math.abs(n) < 1) return [nf.format(r3(n * 1000)), 'g'];
  if (unidad === 'litros' && n && Math.abs(n) < 1) return [nf.format(r3(n * 1000)), 'ml'];
  return [nf.format(n), abbr(unidad)];
}
const fmtCant = (n, u) => partes(n, u).join(' ');
const fmtPaso = (p, u) => { const [a, b] = partes(p, u); return (u === 'gramos' || u === 'mililitros' || u === 'kilos' || u === 'litros') ? a + b : a; };

function convertir(c, de, a) {
  const U1 = UNIDADES[de], U2 = UNIDADES[a];
  if (!U1 || !U2 || de === a || U1.g !== U2.g) return c;
  return c * U1.f / U2.f;
}
function unidadesCompatibles(u) {
  const g = (UNIDADES[u] || {}).g;
  const lista = Object.keys(UNIDADES).filter(k => UNIDADES[k].g === g);
  return lista.length ? lista : [u];
}
function estadoDe(it) {
  const s = r3(it.stock);
  if (s <= 0) return 'rojo';
  if ((it.minimo || 0) > 0 && s <= it.minimo) return 'ambar';
  return 'verde';
}
const tieneReceta = it => !!(it.receta && it.receta.rinde > 0 && it.receta.lineas && it.receta.lineas.length);
const nombreUsuario = () => ls.get(LS_NOMBRE) || '';
function vibrar(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }

function fechaHora(ts) {
  return new Date(ts).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function hora(ts) { return new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }
function etiquetaDia(ts) {
  const d = new Date(ts); const hoy = new Date(); const ayer = new Date(); ayer.setDate(hoy.getDate() - 1);
  const mismo = (a, b) => a.toDateString() === b.toDateString();
  if (mismo(d, hoy)) return 'Hoy';
  if (mismo(d, ayer)) return 'Ayer';
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

/* =================== Estado y almacenamiento =================== */
const state = { items: new Map(), movs: [] };
const conexion = { est: MODO === 'prueba' ? 'prueba' : 'conectando', pend: false, msg: '' };

function cargarJSON(raw) {
  try {
    const d = JSON.parse(raw);
    state.items = new Map((d.items || []).map(i => [i.id, i]));
    state.movs = (d.movs || []).sort((a, b) => b.ts - a.ts);
    return true;
  } catch (e) { return false; }
}
function guardarLocal() {
  ls.set(LS_KEY, JSON.stringify({ items: [...state.items.values()], movs: state.movs.slice(0, 500), t: Date.now() }));
}
function aplicarOps(ops) {
  for (const o of ops) {
    if (o.op === 'set') state.items.set(o.item.id, { ...o.item });
    else if (o.op === 'inc') { const it = state.items.get(o.id); if (it) it.stock = r3((it.stock || 0) + o.delta); }
    else if (o.op === 'patch') { const it = state.items.get(o.id); if (it) Object.assign(it, o.data); }
    else if (o.op === 'del') state.items.delete(o.id);
    else if (o.op === 'mov') state.movs.unshift(o.mov);
    else if (o.op === 'delmov') state.movs = state.movs.filter(m => m.id !== o.id);
  }
  state.movs.sort((a, b) => b.ts - a.ts);
  if (state.movs.length > 1000) state.movs.length = 1000;
}

/* --- Modo prueba: solo este teléfono --- */
const LocalStore = {
  async init() {
    const raw = ls.get(LS_KEY);
    if (!raw || !cargarJSON(raw) || !state.items.size) {
      state.items = new Map(semilla().map(i => [i.id, i])); state.movs = []; guardarLocal();
    }
    // Si se abre en dos pestañas del mismo navegador, se sincronizan.
    window.addEventListener('storage', e => { if (e.key === LS_KEY && e.newValue) { cargarJSON(e.newValue); alCambiar(); } });
    setConexion('prueba');
    alCambiar();
  },
  commit(ops) { aplicarOps(ops); guardarLocal(); alCambiar(); },
};

/* --- Modo nube: Firebase Firestore compartido en tiempo real --- */
const FirebaseStore = {
  listo: null,
  async init() {
    // Mostrar al instante la última copia guardada en el teléfono
    const raw = ls.get(LS_KEY);
    if (raw) { cargarJSON(raw); alCambiar(); }
    setConexion(navigator.onLine ? 'conectando' : 'offline');
    let resolver; this.listo = new Promise(r => (resolver = r));
    try {
      const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      const [appMod, authMod, fs] = await Promise.all([
        import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js'),
      ]);
      this.fs = fs;
      const app = appMod.initializeApp(firebaseConfig);
      let db;
      try {
        db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
      } catch (e) { db = fs.getFirestore(app); }
      this.db = db;
      const auth = authMod.getAuth(app);
      await new Promise(res => {
        let hecho = false; const fin = () => { if (!hecho) { hecho = true; res(); } };
        const un = authMod.onAuthStateChanged(auth, u => { if (u) { un(); fin(); } });
        authMod.signInAnonymously(auth).catch(err => {
          console.warn(err);
          if (navigator.onLine) setConexion('error', 'No se pudo entrar: activá el acceso "Anónimo" en Firebase Authentication.');
          setTimeout(fin, 1500);
        });
        setTimeout(fin, 8000);
      });
      this.items = fs.collection(db, 'cafes', CAFE_ID, 'items');
      this.movs = fs.collection(db, 'cafes', CAFE_ID, 'movs');
      this.meta = fs.doc(db, 'cafes', CAFE_ID);

      fs.onSnapshot(this.items, { includeMetadataChanges: true }, snap => {
        state.items = new Map(snap.docs.map(d => [d.id, { ...d.data(), id: d.id }]));
        conexion.pend = snap.metadata.hasPendingWrites;
        setConexion(snap.metadata.fromCache ? (navigator.onLine ? 'conectando' : 'offline') : 'online');
        if (!snap.metadata.fromCache && snap.empty) this.sembrar();
        guardarLocal(); alCambiar();
      }, err => this.error(err));

      fs.onSnapshot(fs.query(this.movs, fs.orderBy('ts', 'desc'), fs.limit(500)), snap => {
        state.movs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        guardarLocal(); alCambiar();
      }, err => this.error(err));
      resolver(true);
    } catch (e) {
      console.error(e);
      setConexion(navigator.onLine ? 'error' : 'offline', navigator.onLine ? 'No se pudo cargar Firebase. Revisá la CONFIGURACIÓN.' : '');
      resolver(false);
    }
  },
  error(err) {
    console.error(err);
    const msg = String(err && err.code || '').includes('permission')
      ? 'Sin permiso: revisá las reglas de Firestore y el acceso anónimo.'
      : 'Error de conexión: ' + (err && err.message || err);
    setConexion('error', msg);
  },
  async sembrar() {
    if (this.sembrando) return; this.sembrando = true;
    try {
      const meta = await this.fs.getDoc(this.meta);
      if (meta.exists() && meta.data().sembrado) return;
      const ops = semilla().map(item => ({ op: 'set', item }));
      await this.commit(ops);
      await this.fs.setDoc(this.meta, { sembrado: true, creado: Date.now() }, { merge: true });
    } catch (e) { console.warn(e); }
  },
  async commit(ops) {
    const ok = await this.listo;
    if (!ok) { aviso('Sin conexión con la base de datos. No se guardó.', 'error'); return; }
    const fs = this.fs;
    for (let i = 0; i < ops.length; i += 400) {
      const b = fs.writeBatch(this.db);
      for (const o of ops.slice(i, i + 400)) {
        if (o.op === 'set') b.set(fs.doc(this.items, o.item.id), o.item);
        else if (o.op === 'inc') b.update(fs.doc(this.items, o.id), { stock: fs.increment(r3(o.delta)), actualizado: Date.now() });
        else if (o.op === 'patch') b.update(fs.doc(this.items, o.id), o.data);
        else if (o.op === 'del') b.delete(fs.doc(this.items, o.id));
        else if (o.op === 'mov') b.set(fs.doc(this.movs, o.mov.id), o.mov);
        else if (o.op === 'delmov') b.delete(fs.doc(this.movs, o.id));
      }
      // No se espera: si no hay internet queda en cola y se envía al volver.
      b.commit().catch(e => this.error(e));
    }
  },
};

const store = MODO === 'nube' ? FirebaseStore : LocalStore;

function setConexion(est, msg = '') {
  conexion.est = est; conexion.msg = msg;
  const el = $('#estado'); if (!el) return;
  el.className = 'estado ' + est;
  const t = {
    prueba: 'Modo prueba',
    conectando: 'Conectando…',
    online: conexion.pend ? 'Enviando…' : 'Compartido ✓',
    offline: 'Sin internet',
    error: 'Error',
  }[est] || est;
  $('span', el).textContent = t;
  if (ui.tab === 'mas') render();
}
window.addEventListener('online', () => { if (MODO === 'nube') setConexion('conectando'); });
window.addEventListener('offline', () => { if (MODO === 'nube') setConexion('offline'); });

/* =================== Interfaz =================== */
const ui = {
  tab: 'producto',
  cat: { producto: 'Todas', insumo: 'Todas' },
  q: { producto: '', insumo: '' },
  est: { producto: null, insumo: null },
  hist: 'todos', histQ: '',
  sheet: null,
};

function itemsDe(tipo) { return [...state.items.values()].filter(i => i.tipo === tipo); }
function categorias(tipo) {
  const its = itemsDe(tipo).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const out = ORDEN_CAT[tipo].filter(c => its.some(i => i.categoria === c));
  for (const i of its) if (!out.includes(i.categoria)) out.push(i.categoria);
  return out;
}
function ordenar(tipo, its) {
  const cats = categorias(tipo);
  return its.sort((a, b) => cats.indexOf(a.categoria) - cats.indexOf(b.categoria) || (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre, 'es'));
}

function alCambiar() {
  render();
  refrescarSheet();
}

function render() {
  $$('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === ui.tab));
  const main = $('#main');
  if (ui.tab === 'producto' || ui.tab === 'insumo') renderLista(main);
  else if (ui.tab === 'historial') renderHist(main);
  else renderMas(main);
}

/* ---------- Lista de productos / insumos ---------- */
function renderLista(main) {
  const tipo = ui.tab;
  if (main.dataset.view !== tipo) {
    main.dataset.view = tipo;
    main.innerHTML = `
      <div class="resumen" id="resumen"></div>
      <div class="buscar"><input id="q" type="search" placeholder="Buscar ${tipo === 'producto' ? 'producto' : 'insumo'}…" autocomplete="off" value="${esc(ui.q[tipo])}"><button class="limpiar" data-act="limpiar" aria-label="Borrar búsqueda" ${ui.q[tipo] ? '' : 'hidden'}>✕</button></div>
      <div class="chips" id="chips"></div>
      <div id="lista"></div>
      <button class="add-btn" data-act="nuevo">+ Añadir ${tipo === 'producto' ? 'producto' : 'insumo'}</button>`;
  }
  const its = itemsDe(tipo);
  const n = { total: its.length, ambar: 0, rojo: 0 };
  its.forEach(i => { const e = estadoDe(i); if (e !== 'verde') n[e]++; });
  const fe = ui.est[tipo];
  $('#resumen').innerHTML = `
    <button class="res ${fe === null ? 'on' : ''}" data-act="fest" data-e=""><b>${n.total}</b><span>${tipo === 'producto' ? 'Productos' : 'Insumos'}</span></button>
    <button class="res ambar ${fe === 'ambar' ? 'on' : ''}" data-act="fest" data-e="ambar"><b>${n.ambar}</b><span>Bajos</span></button>
    <button class="res rojo ${fe === 'rojo' ? 'on' : ''}" data-act="fest" data-e="rojo"><b>${n.rojo}</b><span>Sin stock</span></button>`;

  const cats = categorias(tipo);
  if (ui.cat[tipo] !== 'Todas' && !cats.includes(ui.cat[tipo])) ui.cat[tipo] = 'Todas';
  $('#chips').innerHTML = ['Todas', ...cats].map(c =>
    `<button class="chip ${ui.cat[tipo] === c ? 'on' : ''}" data-act="cat" data-c="${esc(c)}">${esc(c)}</button>`).join('');

  const q = norm(ui.q[tipo]);
  let lista = its.filter(i =>
    (ui.cat[tipo] === 'Todas' || i.categoria === ui.cat[tipo]) &&
    (!q || norm(i.nombre).includes(q) || norm(i.categoria).includes(q)) &&
    (!fe || estadoDe(i) === fe));
  lista = ordenar(tipo, lista);

  let html = '';
  if (!lista.length) {
    html = `<div class="vacio">${its.length ? 'No hay nada que coincida.' : 'Todavía no hay nada cargado.'}${fe ? '<br><br><button class="btn" data-act="fest" data-e="">Ver todos</button>' : ''}</div>`;
  } else {
    let cat = null;
    const agrupar = ui.cat[tipo] === 'Todas' && !q;
    for (const it of lista) {
      if (agrupar && it.categoria !== cat) { cat = it.categoria; html += `<div class="cat-t">${esc(cat)}</div>`; }
      html += htmlCard(it);
    }
  }
  $('#lista').innerHTML = `<div class="lista">${html}</div>`;
}

function htmlCard(it) {
  const e = estadoDe(it);
  const p = it.paso || 1;
  const [num, u] = partes(it.stock, it.unidad);
  const rec = it.esDulce ? (tieneReceta(it) ? '<span class="mini">Receta ✓</span>' : '<span class="mini warn">Sin receta</span>') : '';
  const lp = fmtPaso(p, it.unidad);
  const peq = lp.length > 3 ? 'peq' : '';
  return `<div class="card e-${e}">
    <button class="card-info" data-act="abrir" data-id="${it.id}">
      <span class="c-nombre">${esc(it.nombre)}</span>
      <span class="c-sub"><span class="pill e-${e}">${TXT_EST[e]}</span>${rec}</span>
    </button>
    <button class="c-stock" data-act="abrir" data-id="${it.id}"><b>${num}</b><small>${esc(u)}</small></button>
    <div class="c-btns">
      <button class="qb menos ${peq}" data-act="q" data-id="${it.id}" data-d="${-p}" aria-label="Restar ${esc(lp)} de ${esc(it.nombre)}">−${esc(lp)}</button>
      <button class="qb mas ${peq}" data-act="q" data-id="${it.id}" data-d="${p}" aria-label="Sumar ${esc(lp)} a ${esc(it.nombre)}">+${esc(lp)}</button>
    </div>
  </div>`;
}

/* ---------- Movimientos ---------- */
function nuevoMov(it, cantidad, tipo, extra = {}) {
  return {
    id: uid(), ts: Date.now(), itemId: it.id, nombre: it.nombre, itemTipo: it.tipo,
    unidad: it.unidad, cantidad: r3(cantidad), tipo, quien: nombreUsuario() || 'Sin nombre', ...extra,
  };
}

function mover(id, delta) {
  const it = state.items.get(id); if (!it) return false;
  delta = r3(delta); if (!delta) return false;
  if (delta < 0 && r3(it.stock + delta) < 0) {
    aviso(`No alcanza: de ${it.nombre} quedan ${fmtCant(it.stock, it.unidad)}.`, 'error');
    vibrar([40, 40, 40]); return false;
  }
  const mov = nuevoMov(it, delta, delta > 0 ? 'entrada' : 'salida');
  const nuevo = r3(it.stock + delta);
  store.commit([{ op: 'inc', id, delta }, { op: 'mov', mov }]);
  vibrar(12);
  avisoDeshacer(`${it.nombre}: ${delta > 0 ? '+' : '−'}${fmtCant(Math.abs(delta), it.unidad)} → ${fmtCant(nuevo, it.unidad)}`,
    [{ op: 'inc', id, delta: -delta }, { op: 'delmov', id: mov.id }]);
  return true;
}

/* ---------- Avisos ---------- */
let toastTimer = null, deshacerOps = null;
function aviso(txt, tipo = '') {
  const t = $('#toast');
  t.className = 'toast ' + tipo; t.innerHTML = `<span>${esc(txt)}</span>`; t.hidden = false;
  deshacerOps = null;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), tipo === 'error' ? 4500 : 2600);
}
function avisoDeshacer(txt, ops) {
  const t = $('#toast');
  t.className = 'toast'; t.innerHTML = `<span>${esc(txt)}</span><button data-act="deshacer">Deshacer</button>`; t.hidden = false;
  deshacerOps = ops;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; deshacerOps = null; }, 4000);
}

/* ---------- Hoja inferior (fichas y formularios) ---------- */
function abrirSheet(html, datos) {
  const yaAbierta = !$('#sheet').hidden;
  ui.sheet = datos;
  $('#sheet-body').innerHTML = html;
  $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!yaAbierta) { try { history.pushState({ sheet: 1 }, ''); } catch (e) { } }
  $('.sheet-panel').scrollTop = 0;
}
function cerrarSheet(desdeHistorial = false) {
  if (!ui.sheet) return;
  ui.sheet = null;
  $('#sheet').hidden = true; $('#sheet-body').innerHTML = '';
  document.body.style.overflow = '';
  if (!desdeHistorial && history.state && history.state.sheet) { try { history.back(); } catch (e) { } }
}
window.addEventListener('popstate', () => { if (ui.sheet) cerrarSheet(true); });

function refrescarSheet() {
  const s = ui.sheet; if (!s) return;
  if (s.tipo === 'ficha') {
    const it = state.items.get(s.id);
    if (!it) { cerrarSheet(); return; }
    const live = $('#ficha-live'); if (live) live.innerHTML = htmlFichaLive(it);
    const rec = $('#ficha-receta'); if (rec) rec.innerHTML = htmlRecetaFicha(it);
    const mv = $('#ficha-movs'); if (mv) mv.innerHTML = htmlMovsItem(it);
  } else if (s.tipo === 'tanda') {
    actualizarTanda();
  }
}

/* --- Ficha de producto / insumo --- */
function abrirFicha(id) {
  const it = state.items.get(id); if (!it) return;
  const p = it.paso || 1;
  const pasos = it.unidad === 'gramos' || it.unidad === 'mililitros' ? [-1000, -100, 100, 1000] : [-5, -1, 1, 5];
  const comp = unidadesCompatibles(it.unidad);
  const selU = comp.length > 1
    ? `<select id="otra-u" class="inp">${comp.map(u => `<option value="${u}" ${u === it.unidad ? 'selected' : ''}>${u}</option>`).join('')}</select>`
    : `<div class="inp" style="display:flex;align-items:center;background:var(--crema)">${esc(it.unidad)}</div>`;
  const html = `
    <div class="sh-head"><div><h2>${esc(it.nombre)}</h2><p class="muted" style="margin:4px 0 0">${esc(it.categoria)} · ${esc(it.unidad)}</p></div>
      <button class="x" data-act="cerrar" aria-label="Cerrar">✕</button></div>
    <div id="ficha-live">${htmlFichaLive(it)}</div>
    <div class="grid4">${pasos.map(d => `<button class="big ${d < 0 ? 'menos' : 'mas'}" data-act="fq" data-d="${d}">${d > 0 ? '+' : '−'}${esc(fmtPaso(Math.abs(d), it.unidad))}</button>`).join('')}</div>
    ${!pasos.includes(p) ? `<div class="grid2"><button class="big menos" data-act="fq" data-d="${-p}">−${esc(fmtPaso(p, it.unidad))}</button><button class="big mas" data-act="fq" data-d="${p}">+${esc(fmtPaso(p, it.unidad))}</button></div>` : ''}
    ${['unidades', 'botellas'].includes(it.unidad) ? `<div class="lbl" style="margin-top:4px">Entrada rápida (llegó el proveedor)</div><div class="grid4" style="grid-template-columns:repeat(3,1fr);margin-top:6px">${[6, 12, 24].map(d => `<button class="big mas" data-act="fq" data-d="${d}">+${d}</button>`).join('')}</div>` : ''}
    ${it.esDulce ? `<div id="ficha-receta">${htmlRecetaFicha(it)}</div>` : ''}
    <h3>Otra cantidad</h3>
    <div class="fila"><input id="otra-n" class="inp" inputmode="decimal" placeholder="Cantidad" autocomplete="off">${selU}</div>
    <div class="grid2"><button class="btn danger" data-act="fotra" data-s="-1">− Salida</button><button class="btn prim" data-act="fotra" data-s="1">+ Entrada</button></div>
    <h3>Últimos movimientos</h3>
    <div id="ficha-movs">${htmlMovsItem(it)}</div>
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="editar">✏️ Editar</button><button class="btn danger" data-act="eliminar">🗑 Eliminar</button></div>`;
  abrirSheet(html, { tipo: 'ficha', id });
}
function htmlFichaLive(it) {
  const e = estadoDe(it);
  const [num, u] = partes(it.stock, it.unidad);
  return `<div class="stock-big e-${e}">
    <div><div class="lab">Stock actual</div><b>${num}</b> <span style="font-weight:700">${esc(u)}</span></div>
    <div style="text-align:right"><span class="pill e-${e}" style="font-size:14px">${TXT_EST[e]}</span>
      <div class="lab" style="margin-top:6px">Mínimo: ${it.minimo > 0 ? esc(fmtCant(it.minimo, it.unidad)) : 'sin definir'}</div></div>
  </div>`;
}
function htmlRecetaFicha(it) {
  if (!tieneReceta(it)) {
    return `<div class="caja warn"><b>⚠️ Sin receta</b><p style="margin:4px 0 0">Cargá la receta para poder registrar tandas.</p></div>
      <div class="grid2"><button class="btn cara" data-act="receta">📝 Cargar receta</button><button class="btn" data-act="tanda">🧁 Preparé una tanda</button></div>`;
  }
  const r = it.receta;
  const lineas = r.lineas.map(l => {
    const ins = state.items.get(l.insumoId);
    return `<li>${ins ? esc(ins.nombre) : '<i>(insumo eliminado)</i>'}: <b>${esc(fmtCant(l.cantidad, l.unidad))}</b></li>`;
  }).join('');
  return `<div class="caja"><b>📋 Receta</b> · salen <b>${nf.format(r.rinde)} ${esc(abbr(it.unidad))}</b> por tanda<ul>${lineas}</ul></div>
    <div class="grid2"><button class="btn" data-act="receta">📝 Editar receta</button><button class="btn cara" data-act="tanda">🧁 Preparé una tanda</button></div>`;
}
function htmlMovsItem(it) {
  const ms = state.movs.filter(m => m.itemId === it.id).slice(0, 6);
  if (!ms.length) return '<p class="muted">Sin movimientos todavía.</p>';
  return `<div class="lista">${ms.map(htmlMov).join('')}</div>`;
}

/* --- Formulario de producto / insumo --- */
function abrirForm(id, tipoNuevo) {
  const it = id ? state.items.get(id) : null;
  const tipo = it ? it.tipo : tipoNuevo;
  const unis = tipo === 'producto' ? UNI_PROD : UNI_INS;
  const u = it ? it.unidad : (tipo === 'producto' ? 'unidades' : 'gramos');
  const cats = categorias(tipo);
  const catIni = it ? it.categoria : (ui.cat[tipo] !== 'Todas' ? ui.cat[tipo] : '');
  const html = `
    <div class="sh-head"><h2>${it ? 'Editar' : 'Nuevo'} ${tipo === 'producto' ? 'producto' : 'insumo'}</h2>
      <button class="x" data-act="${it ? 'volver' : 'cerrar'}" aria-label="Cerrar">✕</button></div>
    <div class="campo"><label for="f-nombre">Nombre</label><input id="f-nombre" value="${esc(it ? it.nombre : '')}" autocomplete="off" placeholder="Ej.: ${tipo === 'producto' ? 'Medialunas' : 'Coco rallado'}"></div>
    <div class="campo"><label for="f-cat">Categoría</label><input id="f-cat" list="dl-cats" value="${esc(catIni)}" autocomplete="off" placeholder="Elegí o escribí una">
      <datalist id="dl-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="campo"><label for="f-uni">Unidad</label><select id="f-uni">${(unis.includes(u) ? unis : [u, ...unis]).map(x => `<option value="${x}" ${x === u ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div class="fila">
      <div class="campo"><label for="f-stock">Stock actual</label><input id="f-stock" inputmode="decimal" value="${it ? nf.format(r3(it.stock)).replace(/\./g, '') : '0'}"></div>
      <div class="campo"><label for="f-min">Stock mínimo</label><input id="f-min" inputmode="decimal" value="${it ? nf.format(r3(it.minimo || 0)).replace(/\./g, '') : '0'}"></div>
    </div>
    <div class="campo"><label for="f-paso">Cantidad de los botones rápidos (+ / −)</label><input id="f-paso" inputmode="decimal" value="${it ? nf.format(it.paso || 1).replace(/\./g, '') : (tipo === 'insumo' ? '1000' : '1')}">
      <span class="ayuda">En la misma unidad. Ej.: 1000 gramos = botón “+1kg”.</span></div>
    ${tipo === 'producto' ? `<label class="check"><input type="checkbox" id="f-dulce" ${it ? (it.esDulce ? 'checked' : '') : ''}> Lo preparamos nosotros (tiene receta y tandas)</label>` : ''}
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="${it ? 'volver' : 'cerrar'}">Cancelar</button><button class="btn prim" data-act="guardar-item">Guardar</button></div>`;
  abrirSheet(html, { tipo: 'form', id: it ? it.id : null, tipoItem: tipo });
  if (!it) setTimeout(() => $('#f-nombre') && $('#f-nombre').focus(), 250);
}
function guardarItem() {
  const s = ui.sheet;
  const nombre = $('#f-nombre').value.trim();
  if (!nombre) { aviso('Poné un nombre.', 'error'); $('#f-nombre').focus(); return; }
  const categoria = $('#f-cat').value.trim() || 'Otros';
  const unidad = $('#f-uni').value;
  const stock = parseNum($('#f-stock').value), minimo = parseNum($('#f-min').value), paso = parseNum($('#f-paso').value);
  if (!(stock >= 0)) { aviso('El stock tiene que ser un número (0 o más).', 'error'); return; }
  if (!(minimo >= 0)) { aviso('El mínimo tiene que ser un número (0 o más).', 'error'); return; }
  if (!(paso > 0)) { aviso('La cantidad de los botones tiene que ser mayor que 0.', 'error'); return; }
  const dup = [...state.items.values()].find(i => i.tipo === s.tipoItem && norm(i.nombre) === norm(nombre) && i.id !== s.id);
  if (dup) { aviso(`Ya existe "${dup.nombre}".`, 'error'); return; }
  const esDulce = s.tipoItem === 'producto' ? !!($('#f-dulce') && $('#f-dulce').checked) : false;
  const ops = [];
  if (s.id) {
    const it = state.items.get(s.id); if (!it) return cerrarSheet();
    let stockN = stock, minN = minimo, pasoN = paso, nota = [];
    if (unidad !== it.unidad) {
      const U1 = UNIDADES[it.unidad], U2 = UNIDADES[unidad];
      if (U1 && U2 && U1.g === U2.g) {
        // Si no tocó los números, se convierten a la nueva unidad (1000 g → 1 kg)
        const sinTocar = (a, b) => Math.abs(r3(a) - r3(b)) < 0.0005;
        if (sinTocar(stock, it.stock)) stockN = convertir(it.stock, it.unidad, unidad);
        if (sinTocar(minimo, it.minimo || 0)) minN = convertir(it.minimo || 0, it.unidad, unidad);
        if (sinTocar(paso, it.paso || 1)) pasoN = convertir(it.paso || 1, it.unidad, unidad);
        nota.push(`unidad ${it.unidad} → ${unidad} (convertido)`);
      } else nota.push(`unidad ${it.unidad} → ${unidad}`);
    }
    if (nombre !== it.nombre) nota.push(`nombre "${it.nombre}" → "${nombre}"`);
    if (categoria !== it.categoria) nota.push(`categoría → ${categoria}`);
    if (r3(minN) !== r3(convertir(it.minimo || 0, it.unidad, unidad))) nota.push(`mínimo → ${fmtCant(minN, unidad)}`);
    if (esDulce !== !!it.esDulce) nota.push(esDulce ? 'ahora con receta' : 'sin receta/tandas');
    const stockBase = convertir(it.stock, it.unidad, unidad);
    const delta = r3(stockN - stockBase);
    ops.push({ op: 'patch', id: it.id, data: { nombre, categoria, unidad, minimo: r3(minN), paso: r3(pasoN), esDulce, ...(unidad !== it.unidad ? { stock: r3(stockBase) } : {}) } });
    if (nota.length) ops.push({ op: 'mov', mov: nuevoMov({ ...it, nombre, unidad }, 0, 'ajuste', { nota: 'Editado: ' + nota.join(', ') }) });
    if (delta) {
      ops.push({ op: 'inc', id: it.id, delta });
      ops.push({ op: 'mov', mov: nuevoMov({ ...it, nombre, unidad }, delta, 'ajuste', { nota: 'Corrección manual' }) });
    }
    store.commit(ops);
    aviso('Guardado ✓');
    abrirFicha(it.id);
  } else {
    const item = {
      id: s.tipoItem[0] + '-' + slug(nombre) + '-' + uid().slice(-4), tipo: s.tipoItem, nombre, categoria, unidad,
      stock: r3(stock), minimo: r3(minimo), paso: r3(paso), esDulce, receta: null, orden: Date.now(), creado: Date.now(),
    };
    ops.push({ op: 'set', item });
    ops.push({ op: 'mov', mov: nuevoMov(item, r3(stock), 'alta') });
    store.commit(ops);
    aviso(`"${nombre}" añadido ✓`);
    ui.cat[s.tipoItem] = 'Todas';
    cerrarSheet();
  }
}
async function eliminarItem(id) {
  const it = state.items.get(id); if (!it) return;
  let extra = '';
  if (it.tipo === 'insumo') {
    const usan = [...state.items.values()].filter(p => p.receta && (p.receta.lineas || []).some(l => l.insumoId === id)).map(p => p.nombre);
    if (usan.length) extra = `\n\nOjo: lo usan estas recetas: ${usan.join(', ')}.`;
  }
  if (!(await preguntar(`¿Eliminar "${it.nombre}"? No se puede deshacer.${extra}`, 'Eliminar'))) return;
  store.commit([{ op: 'del', id }, { op: 'mov', mov: nuevoMov(it, 0, 'baja', { nota: `tenía ${fmtCant(it.stock, it.unidad)}` }) }]);
  cerrarSheet();
  aviso(`"${it.nombre}" eliminado`);
}

/* --- Receta --- */
function abrirReceta(id) {
  const it = state.items.get(id); if (!it) return;
  const r = it.receta || { rinde: '', lineas: [] };
  const lineas = (r.lineas || []).map(l => ({ ...l }));
  if (!lineas.length) lineas.push({ insumoId: '', cantidad: '', unidad: '' });
  abrirSheet(`
    <div class="sh-head"><div><h2>Receta</h2><p class="muted" style="margin:4px 0 0">${esc(it.nombre)}</p></div>
      <button class="x" data-act="volver" aria-label="Cerrar">✕</button></div>
    <div class="campo"><label for="r-rinde">¿Cuántas unidades salen por tanda?</label>
      <div class="fila"><input id="r-rinde" inputmode="decimal" value="${esc(r.rinde ? nf.format(r.rinde).replace(/\./g, '') : '')}" placeholder="Ej.: 12"><div class="muted" style="flex:.6">${esc(it.unidad)}</div></div>
      <span class="ayuda">Ej.: cuántos brownies salen de una tanda, o cuántas porciones salen de una tarta.</span></div>
    <div class="lbl" style="margin-top:14px">Insumos que usa una tanda</div>
    <div id="r-lineas"></div>
    <button class="btn" data-act="r-add">+ Añadir insumo</button>
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="volver">Cancelar</button><button class="btn prim" data-act="r-guardar">Guardar receta</button></div>
    ${tieneReceta(it) ? '<button class="btn danger" data-act="r-borrar" style="margin-top:4px">Borrar receta</button>' : ''}`,
    { tipo: 'receta', id, lineas });
  pintarLineas();
}
function insumosOrdenados() { return ordenar('insumo', itemsDe('insumo')); }
function pintarLineas() {
  const s = ui.sheet; const ins = insumosOrdenados();
  $('#r-lineas').innerHTML = s.lineas.map((l, i) => {
    const it = state.items.get(l.insumoId);
    const unis = it ? unidadesCompatibles(it.unidad) : [];
    const uSel = l.unidad && unis.includes(l.unidad) ? l.unidad : (it ? it.unidad : '');
    return `<div class="lin" data-i="${i}">
      <select data-f="ins" class="inp" aria-label="Insumo"><option value="">Elegí un insumo…</option>${ins.map(x => `<option value="${x.id}" ${x.id === l.insumoId ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>
      <div class="cantuni"><input data-f="cant" class="inp" inputmode="decimal" placeholder="Cantidad" value="${esc(l.cantidad === '' ? '' : String(l.cantidad).replace('.', ','))}" aria-label="Cantidad">
      <select data-f="uni" class="inp" aria-label="Unidad" ${it ? '' : 'disabled'}>${unis.map(u => `<option value="${u}" ${u === uSel ? 'selected' : ''}>${u}</option>`).join('') || '<option>—</option>'}</select></div>
      <button class="x" data-act="r-del" data-i="${i}" aria-label="Quitar línea">✕</button>
    </div>`;
  }).join('') || '<p class="muted">Sin insumos. Tocá “Añadir insumo”.</p>';
}
function leerLineas() {
  const s = ui.sheet;
  $$('#r-lineas .lin').forEach(row => {
    const i = +row.dataset.i;
    s.lineas[i] = {
      insumoId: $('[data-f=ins]', row).value,
      cantidad: $('[data-f=cant]', row).value.trim(),
      unidad: $('[data-f=uni]', row).value,
    };
  });
}
function guardarReceta() {
  leerLineas();
  const s = ui.sheet; const it = state.items.get(s.id); if (!it) return cerrarSheet();
  const rinde = parseNum($('#r-rinde').value);
  if (!(rinde > 0)) { aviso('Escribí cuántas unidades salen por tanda.', 'error'); $('#r-rinde').focus(); return; }
  const lineas = [];
  for (const l of s.lineas) {
    if (!l.insumoId && !l.cantidad) continue;
    const ins = state.items.get(l.insumoId);
    if (!ins) { aviso('Elegí el insumo en todas las líneas.', 'error'); return; }
    const c = parseNum(l.cantidad);
    if (!(c > 0)) { aviso(`Poné la cantidad de ${ins.nombre}.`, 'error'); return; }
    lineas.push({ insumoId: ins.id, cantidad: r3(c), unidad: l.unidad || ins.unidad });
  }
  if (!lineas.length) { aviso('Añadí al menos un insumo.', 'error'); return; }
  store.commit([{ op: 'patch', id: it.id, data: { receta: { rinde: r3(rinde), lineas, actualizada: Date.now(), por: nombreUsuario() } } }]);
  aviso('Receta guardada ✓');
  irAFicha(it.id);
}
const irAFicha = id => abrirFicha(id);

/* --- Tanda (producción) --- */
function abrirTanda(id) {
  const it = state.items.get(id); if (!it) return;
  if (!tieneReceta(it)) {
    aviso('Primero cargá la receta de ' + it.nombre + '.', 'error');
    abrirReceta(id); return;
  }
  abrirSheet(`
    <div class="sh-head"><div><h2>Preparé una tanda</h2><p class="muted" style="margin:4px 0 0">${esc(it.nombre)}</p></div>
      <button class="x" data-act="volver" aria-label="Cerrar">✕</button></div>
    <div class="lbl" style="text-align:center;margin-top:10px">¿Cuántas tandas preparaste?</div>
    <div class="stepper"><button class="big menos" data-act="t-n" data-d="-1" aria-label="Una tanda menos">−</button>
      <input id="t-n" inputmode="decimal" value="1" aria-label="Número de tandas"><button class="big mas" data-act="t-n" data-d="1" aria-label="Una tanda más">+</button></div>
    <div id="t-res"></div>`, { tipo: 'tanda', id });
  actualizarTanda();
}
function calcTanda(it, n) {
  const nec = new Map();
  for (const l of it.receta.lineas) {
    const ins = state.items.get(l.insumoId);
    const c = ins ? convertir(l.cantidad, l.unidad, ins.unidad) : 0;
    nec.set(l.insumoId, (nec.get(l.insumoId) || 0) + c * n);
  }
  return [...nec].map(([id, c]) => {
    const ins = state.items.get(id);
    return { id, ins, nec: r3(c), hay: ins ? r3(ins.stock) : 0, falta: ins ? r3(Math.max(0, c - ins.stock)) : null };
  });
}
function actualizarTanda() {
  const s = ui.sheet; const it = state.items.get(s.id); const box = $('#t-res');
  if (!it || !box) return;
  if (!tieneReceta(it)) { box.innerHTML = '<div class="caja err">La receta ya no está cargada.</div>'; return; }
  const n = parseNum($('#t-n').value);
  if (!(n > 0)) { box.innerHTML = '<div class="caja warn">Poné un número de tandas.</div>'; return; }
  const filas = calcTanda(it, n);
  const faltan = filas.filter(f => !f.ins || f.falta > 0);
  const sale = r3(it.receta.rinde * n);
  box.innerHTML = `
    <div class="caja" style="text-align:center">Vas a sumar <b style="font-size:20px">+${esc(fmtCant(sale, it.unidad))}</b> de ${esc(it.nombre)}</div>
    <table class="tanda"><tr><th>Insumo</th><th style="text-align:right">Usa</th><th style="text-align:right">Hay</th></tr>
      ${filas.map(f => `<tr class="${!f.ins || f.falta > 0 ? 'falta' : ''}"><td>${f.ins ? esc(f.ins.nombre) : '(insumo eliminado)'}</td>
        <td class="n">${f.ins ? esc(fmtCant(f.nec, f.ins.unidad)) : '—'}</td><td class="n">${f.ins ? esc(fmtCant(f.hay, f.ins.unidad)) : '—'}</td></tr>`).join('')}
    </table>
    ${faltan.length ? `<div class="caja err"><b>⛔ No alcanza. Falta:</b><ul>${faltan.map(f => f.ins
      ? `<li>${esc(f.ins.nombre)}: faltan <b>${esc(fmtCant(f.falta, f.ins.unidad))}</b></li>`
      : '<li>Un insumo de la receta fue eliminado: editá la receta.</li>').join('')}</ul>
      <p style="margin:6px 0 0;color:var(--texto)">Cargá la entrada de lo que falta en Insumos, o prepará menos tandas.</p></div>` : ''}
    <button class="btn prim" data-act="t-ok" style="margin-top:12px" ${faltan.length ? 'disabled' : ''}>✅ Confirmar ${nf.format(n)} ${n === 1 ? 'tanda' : 'tandas'}</button>`;
}
function confirmarTanda() {
  const s = ui.sheet; const it = state.items.get(s.id); if (!it || !tieneReceta(it)) return;
  const n = parseNum($('#t-n').value); if (!(n > 0)) return;
  const filas = calcTanda(it, n);
  if (filas.some(f => !f.ins || f.falta > 0)) { actualizarTanda(); return; }
  const grupo = uid(); const sale = r3(it.receta.rinde * n);
  const nota = `${nf.format(n)} ${n === 1 ? 'tanda' : 'tandas'} de ${it.nombre}`;
  const ops = [], deshacer = [];
  const m0 = nuevoMov(it, sale, 'produccion', { grupo, nota });
  ops.push({ op: 'inc', id: it.id, delta: sale }, { op: 'mov', mov: m0 });
  deshacer.push({ op: 'inc', id: it.id, delta: -sale }, { op: 'delmov', id: m0.id });
  for (const f of filas) {
    if (!f.nec) continue;
    const m = nuevoMov(f.ins, -f.nec, 'produccion', { grupo, nota });
    ops.push({ op: 'inc', id: f.ins.id, delta: -f.nec }, { op: 'mov', mov: m });
    deshacer.push({ op: 'inc', id: f.ins.id, delta: f.nec }, { op: 'delmov', id: m.id });
  }
  store.commit(ops);
  vibrar(25);
  irAFicha(it.id);
  avisoDeshacer(`🧁 ${nota}: +${fmtCant(sale, it.unidad)}. Insumos descontados.`, deshacer);
}

/* ---------- Historial ---------- */
function htmlMov(m) {
  const pos = m.cantidad > 0, cero = !m.cantidad;
  const q = cero ? '' : `${pos ? '+' : '−'}${fmtCant(Math.abs(m.cantidad), m.unidad)}`;
  return `<div class="mov"><div class="h">${hora(m.ts)}</div>
    <div><div class="n">${esc(m.nombre)}</div><div class="d"><span class="tag ${m.tipo}">${TXT_MOV[m.tipo] || m.tipo}</span><span>👤 ${esc(m.quien || '—')}</span>${m.nota ? `<span>${esc(m.nota)}</span>` : ''}</div></div>
    <div class="q ${cero ? '' : pos ? 'pos' : 'neg'}">${esc(q)}</div></div>`;
}
function renderHist(main) {
  if (main.dataset.view !== 'historial') {
    main.dataset.view = 'historial';
    main.innerHTML = `
      <div class="buscar"><input id="hq" type="search" placeholder="Buscar en el historial…" autocomplete="off" value="${esc(ui.histQ)}"></div>
      <div class="chips" id="hchips"></div><div id="hlista"></div>`;
  }
  const f = [['todos', 'Todo'], ['producto', 'Productos'], ['insumo', 'Insumos'], ['produccion', 'Producción']];
  $('#hchips').innerHTML = f.map(([k, t]) => `<button class="chip ${ui.hist === k ? 'on' : ''}" data-act="hf" data-k="${k}">${t}</button>`).join('');
  const q = norm(ui.histQ);
  const ms = state.movs.filter(m =>
    (ui.hist === 'todos' || (ui.hist === 'produccion' ? m.tipo === 'produccion' : m.itemTipo === ui.hist)) &&
    (!q || norm(m.nombre).includes(q) || norm(m.quien).includes(q))).slice(0, 300);
  if (!ms.length) { $('#hlista').innerHTML = '<div class="vacio">No hay movimientos todavía.</div>'; return; }
  let html = '', dia = null;
  for (const m of ms) {
    const d = etiquetaDia(m.ts);
    if (d !== dia) { if (dia !== null) html += '</div>'; dia = d; html += `<div class="dia">${esc(d)}</div><div class="lista">`; }
    html += htmlMov(m);
  }
  $('#hlista').innerHTML = html + '</div>';
}

/* ---------- Más: nombre, conexión, exportar ---------- */
let promptInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; if (ui.tab === 'mas') render(); });

function renderMas(main) {
  if (main.dataset.view === 'mas' && document.activeElement && document.activeElement.id === 'm-nombre') return;
  main.dataset.view = 'mas';
  const nombre = nombreUsuario();
  const est = {
    prueba: '🔵 <b>Modo prueba.</b> Los datos se guardan solo en este teléfono y <b>no se comparten</b>. Para que los dos teléfonos vean el mismo stock, hay que conectarla una sola vez a la base de datos compartida (lo hace quien publica la app, siguiendo los pasos de instalación).',
    conectando: '🟡 Conectando con la base de datos compartida…',
    online: '🟢 <b>Conectado.</b> Todo lo que cargues se ve al instante en el otro teléfono.',
    offline: '🟠 <b>Sin internet.</b> Podés seguir usando la app: los cambios quedan guardados en el teléfono y se envían solos cuando vuelva la conexión.',
    error: '🔴 <b>Problema de conexión.</b> ' + esc(conexion.msg || ''),
  }[conexion.est] || '';
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  main.innerHTML = `
    <div class="panel"><h3>👤 ¿Quién está usando este teléfono?</h3>
      <p class="muted">Aparece en el historial para saber quién cargó cada cosa.</p>
      <div class="fila" style="margin-top:8px"><input id="m-nombre" class="inp" value="${esc(nombre)}" placeholder="Tu nombre" autocomplete="off"><button class="btn prim" data-act="m-nombre" style="flex:.55">Guardar</button></div></div>
    <div class="panel"><h3>☁️ Conexión</h3><p>${est}</p>${conexion.est === 'error' ? '<button class="btn" data-act="recargar">Reintentar</button>' : ''}</div>
    <div class="panel"><h3>📤 Exportar y respaldo</h3>
      <button class="btn" data-act="csv">📄 Exportar stock a CSV (Excel)</button>
      <button class="btn" data-act="json">💾 Descargar copia completa</button>
      <button class="btn" data-act="importar">📥 Restaurar una copia</button>
      <input type="file" id="m-file" accept=".json,application/json" hidden></div>
    <div class="panel"><h3>📲 Ponerla en la pantalla de inicio</h3>
      ${promptInstalar ? '<button class="btn cara" data-act="instalar">Instalar en este teléfono</button>' : ''}
      <p class="muted">${esIOS ? 'iPhone (Safari): botón Compartir <b>⬆︎</b> → <b>Añadir a pantalla de inicio</b>.' : 'Android (Chrome): menú <b>⋮</b> → <b>Añadir a pantalla de inicio</b> o <b>Instalar app</b>.'}</p></div>
    <p class="muted" style="text-align:center;font-size:13px">Stock Café v${VERSION} · ${MODO === 'nube' ? 'stock compartido' : 'modo prueba'}</p>`;
}

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const hoyStr = () => new Date().toISOString().slice(0, 10);
function exportarCSV() {
  const c = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const filas = [['Inventario', 'Categoría', 'Nombre', 'Stock', 'Unidad', 'Stock mínimo', 'Estado', 'Receta']];
  for (const tipo of ['producto', 'insumo']) {
    for (const it of ordenar(tipo, itemsDe(tipo))) {
      filas.push([tipo === 'producto' ? 'Productos' : 'Insumos', it.categoria, it.nombre,
        String(r3(it.stock)).replace('.', ','), it.unidad, String(r3(it.minimo || 0)).replace('.', ','), TXT_EST[estadoDe(it)],
        it.esDulce ? (tieneReceta(it) ? 'Sí' : 'Sin receta') : '']);
    }
  }
  descargar(`stock-cafe-${hoyStr()}.csv`, '﻿' + filas.map(f => f.map(c).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  aviso('CSV descargado ✓');
}
function exportarJSON() {
  const d = { app: 'stock-cafe', version: 1, fecha: new Date().toISOString(), items: [...state.items.values()], movs: state.movs };
  descargar(`respaldo-stock-cafe-${hoyStr()}.json`, JSON.stringify(d, null, 1), 'application/json');
  aviso('Copia descargada ✓');
}
async function importarJSON(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch (e) { aviso('Ese archivo no es una copia válida.', 'error'); return; }
  if (!d || d.app !== 'stock-cafe' || !Array.isArray(d.items)) { aviso('Ese archivo no es una copia de Stock Café.', 'error'); return; }
  const items = d.items.filter(i => i && i.id && i.nombre && (i.tipo === 'producto' || i.tipo === 'insumo'));
  if (!(await preguntar(`¿Restaurar la copia del ${d.fecha ? fechaHora(Date.parse(d.fecha)) : '?'}?\n\nSe reemplaza TODO el stock actual (${items.length} productos e insumos) en los dos teléfonos.`, 'Restaurar'))) return;
  const ops = [];
  const nuevos = new Set(items.map(i => i.id));
  for (const id of state.items.keys()) if (!nuevos.has(id)) ops.push({ op: 'del', id });
  for (const i of items) ops.push({ op: 'set', item: i });
  const ya = new Set(state.movs.map(m => m.id));
  for (const m of (d.movs || []).slice(0, 500)) if (m && m.id && !ya.has(m.id)) ops.push({ op: 'mov', mov: m });
  ops.push({ op: 'mov', mov: { id: uid(), ts: Date.now(), itemId: '', nombre: 'Copia restaurada', itemTipo: '', unidad: '', cantidad: 0, tipo: 'ajuste', quien: nombreUsuario() || 'Sin nombre', nota: `${items.length} productos e insumos` } });
  store.commit(ops);
  aviso('Copia restaurada ✓');
}

/* --- Pedir nombre la primera vez --- */
function pedirNombre() {
  abrirSheet(`
    <h2>¡Hola! 👋</h2>
    <p class="muted">Escribí tu nombre para que en el historial se vea quién cargó cada cosa. No hace falta contraseña.</p>
    <div class="campo"><input id="n-nombre" class="inp" placeholder="Tu nombre" autocomplete="given-name"></div>
    <button class="btn prim" data-act="n-ok">Empezar</button>
    <button class="btn" data-act="cerrar" style="margin-top:8px">Ahora no</button>`, { tipo: 'nombre' });
}

/* --- Diálogo de confirmación propio (funciona igual en Android y iPhone) --- */
function preguntar(texto, ok = 'Aceptar') {
  return new Promise(res => {
    const d = document.createElement('div');
    d.className = 'dlg';
    d.innerHTML = `<div class="dlg-box" role="alertdialog" aria-modal="true"><p>${esc(texto).replace(/\n/g, '<br>')}</p>
      <div class="grid2"><button class="btn" data-r="0">Cancelar</button><button class="btn ${ok === 'Eliminar' || ok === 'Borrar' ? 'danger' : 'prim'}" data-r="1">${esc(ok)}</button></div></div>`;
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (b || e.target === d) { e.stopPropagation(); d.remove(); res(!!(b && b.dataset.r === '1')); }
    });
    document.body.appendChild(d);
  });
}

/* =================== Eventos =================== */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act; const s = ui.sheet;
  switch (act) {
    case 'tab':
      if (ui.sheet) cerrarSheet();
      ui.tab = b.dataset.tab; $('#main').dataset.view = ''; render(); window.scrollTo(0, 0); break;
    case 'cat': ui.cat[ui.tab] = b.dataset.c; render(); break;
    case 'fest': { const v = b.dataset.e || null; ui.est[ui.tab] = ui.est[ui.tab] === v ? null : v; render(); break; }
    case 'limpiar': ui.q[ui.tab] = ''; $('#q').value = ''; b.hidden = true; render(); break;
    case 'q': mover(b.dataset.id, parseNum(b.dataset.d)); break;
    case 'abrir': abrirFicha(b.dataset.id); break;
    case 'cerrar': cerrarSheet(); break;
    case 'volver': if (s && s.id && state.items.get(s.id)) irAFicha(s.id); else cerrarSheet(); break;
    case 'deshacer':
      if (deshacerOps) { store.commit(deshacerOps); deshacerOps = null; aviso('Deshecho ↩︎'); } break;
    case 'fq': if (s) mover(s.id, parseNum(b.dataset.d)); break;
    case 'fotra': {
      const it = state.items.get(s.id); if (!it) break;
      let n = parseNum($('#otra-n').value);
      if (!(n > 0)) { aviso('Escribí una cantidad.', 'error'); $('#otra-n').focus(); break; }
      const uSel = $('#otra-u') ? $('#otra-u').value : it.unidad;
      n = r3(convertir(n, uSel, it.unidad));
      if (mover(it.id, n * parseNum(b.dataset.s))) $('#otra-n').value = '';
      break;
    }
    case 'editar': abrirForm(s.id); break;
    case 'eliminar': eliminarItem(s.id); break;
    case 'nuevo': abrirForm(null, ui.tab); break;
    case 'guardar-item': guardarItem(); break;
    case 'receta': abrirReceta(s.id); break;
    case 'tanda': abrirTanda(s.id); break;
    case 'r-add': leerLineas(); s.lineas.push({ insumoId: '', cantidad: '', unidad: '' }); pintarLineas(); break;
    case 'r-del': leerLineas(); s.lineas.splice(+b.dataset.i, 1); pintarLineas(); break;
    case 'r-guardar': guardarReceta(); break;
    case 'r-borrar':
      preguntar('¿Borrar la receta? El dulce quedará “Sin receta”.', 'Borrar').then(ok => {
        if (ok) { store.commit([{ op: 'patch', id: s.id, data: { receta: null } }]); aviso('Receta borrada'); irAFicha(s.id); }
      }); break;
    case 't-n': {
      const inp = $('#t-n'); const v = parseNum(inp.value) || 0;
      inp.value = String(Math.max(1, Math.round(v + parseNum(b.dataset.d)))); actualizarTanda(); break;
    }
    case 't-ok': confirmarTanda(); break;
    case 'hf': ui.hist = b.dataset.k; render(); break;
    case 'm-nombre': {
      const v = $('#m-nombre').value.trim(); ls.set(LS_NOMBRE, v); aviso(v ? `Hola, ${v} ✓` : 'Nombre borrado'); break;
    }
    case 'n-ok': {
      const v = $('#n-nombre').value.trim(); if (!v) { $('#n-nombre').focus(); break; }
      ls.set(LS_NOMBRE, v); cerrarSheet(); aviso(`Hola, ${v} ✓`); break;
    }
    case 'csv': exportarCSV(); break;
    case 'json': exportarJSON(); break;
    case 'importar': $('#m-file').click(); break;
    case 'instalar': if (promptInstalar) { promptInstalar.prompt(); promptInstalar = null; } break;
    case 'recargar': location.reload(); break;
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') {
    ui.q[ui.tab] = t.value; const l = $('.limpiar'); if (l) l.hidden = !t.value; render();
  } else if (t.id === 'hq') { ui.histQ = t.value; render(); }
  else if (t.id === 't-n') actualizarTanda();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('#r-lineas [data-f=ins]')) {
    leerLineas(); const i = +t.closest('.lin').dataset.i; const ins = state.items.get(t.value);
    ui.sheet.lineas[i].unidad = ins ? ins.unidad : ''; pintarLineas();
    const cant = $(`#r-lineas .lin[data-i="${i}"] [data-f=cant]`); if (cant && ins) cant.focus();
  } else if (t.id === 'm-file' && t.files[0]) { importarJSON(t.files[0]); t.value = ''; }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const id = e.target.id;
  if (id === 'n-nombre') $('[data-act=n-ok]').click();
  else if (id === 'm-nombre') $('[data-act=m-nombre]').click();
  else if (id === 'otra-n') e.target.blur();
  else if (id === 'q' || id === 'hq') e.target.blur();
});

/* =================== Arranque =================== */
(async function iniciar() {
  render();
  await store.init();
  if (!nombreUsuario()) pedirNombre();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    try { navigator.serviceWorker.register('sw.js'); } catch (e) { }
  }
})();
