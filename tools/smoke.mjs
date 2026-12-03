/**
 * Headless smoke test for client.js — miniature React with PER-INSTANCE hooks
 * (so conditional subtrees behave like real React), stubbed DOM / fetch / audio.
 * It renders the registered surfaces and drives real interactions: search, open
 * a composer, play a track, open the queue.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const FILE = 'D:\\02.兴趣爱好\\dsh-piano-room\\client.js';

/* --------------------------------------------------------------- mini react */
const instances = new Map();
let current = null;

function contextFor(key) {
  let ctx = instances.get(key);
  if (!ctx) {
    ctx = { key, queue: [], index: 0, effects: [], cleanups: [] };
    instances.set(key, ctx);
  }
  return ctx;
}
function withContext(ctx, fn) {
  const previous = current;
  current = ctx;
  ctx.index = 0;
  ctx.renderedThisPass = true;
  try {
    return fn();
  } finally {
    current = previous;
  }
}
function sameDeps(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return a.every((value, index) => Object.is(value, b[index]));
}
function useState(initial) {
  const ctx = current;
  const slot = ctx.index++;
  if (!ctx.queue[slot]) ctx.queue[slot] = { value: typeof initial === 'function' ? initial() : initial };
  const cell = ctx.queue[slot];
  return [
    cell.value,
    (next) => {
      cell.value = typeof next === 'function' ? next(cell.value) : next;
      schedule();
    },
  ];
}
function useMemo(fn, deps) {
  const ctx = current;
  const slot = ctx.index++;
  const prev = ctx.queue[slot];
  if (!prev || !sameDeps(prev.deps, deps)) ctx.queue[slot] = { value: fn(), deps };
  return ctx.queue[slot].value;
}
function useCallback(fn, deps) {
  return useMemo(() => fn, deps);
}
function useRef(initial) {
  const ctx = current;
  const slot = ctx.index++;
  if (!ctx.queue[slot]) ctx.queue[slot] = { current: initial };
  return ctx.queue[slot];
}
function useEffect(fn, deps) {
  const ctx = current;
  const slot = ctx.index++;
  const prev = ctx.queue[slot];
  if (!prev || !sameDeps(prev.deps, deps)) {
    ctx.queue[slot] = { deps, fn };
    ctx.effects.push(slot);
  }
}
const React = { createElement, useState, useMemo, useCallback, useRef, useEffect, Fragment: 'Fragment' };
function createElement(type, props, ...children) {
  return { type, props: props || {}, children: children.flat(9) };
}

/* --------------------------------------------------------------- renderer */
let rootFn = null;
let pending = false;
let rendering = false;
const classes = [];
const elements = [];
const effectLog = [];

function schedule() {
  if (rendering || pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    try {
      render();
    } catch (e) {
      console.log('RERENDER FAIL :: ' + (e && e.message));
      console.log(String(e && e.stack).split('\n').slice(0, 4).join('\n'));
    }
  }, 0);
}

function walk(node, path) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((child, index) => walk(child, path + '.' + index));
    return;
  }
  if (node && node.$$invalid) return;
  const { type, props, children } = node;
  if (props && typeof props.className === 'string') classes.push(props.className);
  elements.push({ type, props: props || {}, children });
  if (typeof type === 'function') {
    const name = type.name || 'anon';
    const ctx = contextFor(path + '/' + name);
    const sub = withContext(ctx, () => type(props));
    walk(sub, path + '/' + name);
    return;
  }
  walk(children, path);
  if (props && props.children) walk(props.children, path);
}

function render() {
  for (const ctx of instances.values()) ctx.renderedThisPass = false;
  classes.length = 0;
  elements.length = 0;
  rendering = true;
  try {
    walk(rootFn(), 'root');
  } finally {
    rendering = false;
  }
  const pendingEffects = [];
  for (const ctx of instances.values()) {
    if (!ctx.renderedThisPass) continue;
    for (const slot of ctx.effects) {
      const cell = ctx.queue[slot];
      if (cell && cell.fn) pendingEffects.push({ ctx, cell });
    }
    ctx.effects = [];
  }
  for (const { ctx, cell } of pendingEffects) {
    const run = cell.fn;
    cell.fn = null;
    try {
      const cleanup = run();
      if (typeof cleanup === 'function') effectLog.push('cleanup-registered');
      ctx.cleanups.push(cleanup);
    } catch (e) {
      console.log('EFFECT FAIL (' + ctx.key + ') :: ' + (e && e.message));
      effectLog.push('fail ' + e.message);
    }
  }
  return [...new Set(classes)];
}
function find(predicate) {
  for (const item of elements) if (predicate(item.props, item.type)) return item;
  return null;
}
function findAll(predicate) {
  return elements.filter((item) => predicate(item.props, item.type));
}

/* --------------------------------------------------------------- stubs */
function define(name, value) {
  try { globalThis[name] = value; } catch (e) { Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); }
}
const styleTags = [];
define('document', {
  head: { appendChild() {} },
  body: { appendChild() {} },
  getElementById: () => null,
  createElement: () => ({ id: '', textContent: '', style: {}, appendChild() {}, setAttribute() {} }),
  addEventListener() {}, removeEventListener() {},
  documentElement: { style: {} },
});
define('localStorage', {
  _data: new Map(),
  getItem(k) { return this._data.has(k) ? this._data.get(k) : null; },
  setItem(k, v) { this._data.set(k, String(v)); },
  removeItem(k) { this._data.delete(k); },
});
define('navigator', { mediaSession: undefined, userAgent: 'node' });
define('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));

const audioLog = [];
function FakeAudio() {
  const el = {
    src: '', volume: 1, muted: false, currentTime: 0, duration: 0, paused: true,
    play() { el.paused = false; audioLog.push('play ' + el.src); return Promise.resolve(); },
    pause() { el.paused = true; audioLog.push('pause ' + el.src); },
    load() { audioLog.push('load ' + el.src); },
    removeAttribute() { el.src = ''; },
    setAttribute() {},
    addEventListener() {}, removeEventListener() {},
  };
  return el;
}
define('Audio', FakeAudio);

const sample = [
  { id: 1, name: '肖邦夜曲 Op.9 No.2', artist: 'A', album: 'B', cover: '', duration: 241000, fee: 0, composer: '肖邦' },
  { id: 2, name: '德彪西 月光', artist: 'C', album: 'D', cover: '', duration: 297000, fee: 8, composer: '德彪西' },
  { id: 3, name: '会员限定练习曲', artist: 'E', album: 'F', cover: '', duration: 180000, fee: 1, composer: '肖邦' },
];
const fetchLog = [];
define('fetch', (url) => {
  fetchLog.push(String(url));
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, songs: sample }) });
});

let mod = null;
globalThis.__ModuleLoader__ = {
  load(entry) {
    mod = entry.factory((name) => {
      if (name === 'react') return React;
      throw new Error('unknown module ' + name);
    });
  },
};
define('window', new Proxy(globalThis, {
  get: (target, key) => (key === 'window' ? globalThis.window : Reflect.get(target, key)),
  set: (target, key, value) => Reflect.set(target, key, value),
}));

/* keyboard + location stubs: the panel wires Ctrl+R to location.reload() */
const keyListeners = [];
let reloads = 0;
globalThis.addEventListener = (type, fn) => {
  if (type === 'keydown') keyListeners.push(fn);
};
globalThis.removeEventListener = (type, fn) => {
  const at = keyListeners.indexOf(fn);
  if (at >= 0) keyListeners.splice(at, 1);
};
globalThis.location = {
  reload() {
    reloads += 1;
  },
};

/* --------------------------------------------------------------- run */
let failures = 0;
async function check(label, fn) {
  try { await fn(); console.log('PASS ' + label); } catch (e) {
    failures += 1;
    console.log('FAIL ' + label + ' :: ' + (e && e.message));
    console.log(String(e && e.stack).split('\n').slice(0, 5).join('\n'));
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const src = readFileSync(FILE, 'utf8');
// Seed a previous session so the mount test also covers queue restoration.
localStorage.setItem(
  'dsh-piano-room/v1',
  JSON.stringify({
    volume: 0.5,
    mode: 'list',
    favorites: [],
    plays: {},
    queue: [{ id: 9, name: 'Restored Nocturne', artist: 'X', album: '', cover: '', duration: 1000, fee: 0 }],
    index: 0,
  }),
);
await check('load script', () => {
  new vm.Script(src, { filename: FILE }).runInThisContext();
  if (!mod || !mod.apply) throw new Error('module did not register');
});

const registry = [];
const ctx = {
  slots: {
    inject(name, fn) { fn(); },
    register(entry, component) { registry.push({ entry, component }); return () => {}; },
  },
  get() { return undefined; },
  effect(fn) { fn(); },
};
await check('apply(ctx)', () => {
  mod.apply(ctx);
  if (registry.length !== 2) throw new Error('expected 2 surfaces, got ' + registry.length);
});
console.log('   surfaces: ' + registry.map((item) => item.entry.name + '/' + (item.entry.id || item.entry.key)).join(', '));

const iconEntry = registry.find((item) => item.entry.name === 'sidebar.panellist');
const mainEntry = registry.find((item) => item.entry.name === 'main');

await check('mount icon', () => {
  rootFn = () => iconEntry.component({ size: 18, active: false, ctx });
  instances.clear();
  const names = render();
  console.log('   ' + names.join(' '));
});

await check('mount workspace', () => {
  rootFn = () => mainEntry.component({ ctx });
  instances.clear();
  const names = render();
  if (names.length < 20) throw new Error('only ' + names.length + ' classed nodes');
  console.log('   ' + names.slice(0, 20).join(' '));
});

await wait(60);

await check('restored queue comes back paused', () => {
  const title = find((props) => props.className === 'pr-stage-title');
  if (!title) throw new Error('no stage title');
  const text = (title.children || []).map((child) => (typeof child === 'object' ? '' : String(child))).join(' ').trim();
  const started = audioLog.filter((entry) => entry.indexOf('play ') === 0).length;
  console.log('   restored=' + text + ' audioStarts=' + started);
  if (text.indexOf('Restored Nocturne') < 0) throw new Error('saved queue was not restored');
  if (started) throw new Error('restore must not autoplay');
});

await check('search fetches and lists rows', async () => {
  const input = find((props) => props.placeholder && props.onChange);
  if (!input) throw new Error('no search input');
  input.props.onChange({ target: { value: '肖邦' } });
  await wait(800);
  const rows = classes.filter((name) => name.indexOf('pr-row') === 0).length;
  console.log('   fetches=' + fetchLog.length + ' rowNodes=' + rows);
  if (!fetchLog.some((url) => url.indexOf('/piano-room/search') >= 0)) throw new Error('search never fetched');
  if (rows < 3) throw new Error('no rows rendered');
});

await check('members-only track is refused, not auto-skipped', async () => {
  const before = audioLog.length;
  const vipRow = find((props) => props.track && props.track.fee === 1 && props.onPlay);
  if (!vipRow) throw new Error('no members-only row in fixtures');
  const id = vipRow.props.track.id;
  vipRow.props.onPlay(vipRow.props.track);
  await wait(500);
  const attempted = audioLog.slice(before).some((entry) => entry.indexOf('/audio?id=' + id) >= 0);
  const note = find((props) => props.className === 'pr-vip-actions');
  console.log('   attempted=' + attempted + ' vipActions=' + (note ? 'yes' : 'no'));
  if (attempted) throw new Error('members-only track was requested from the proxy');
  if (!note) throw new Error('no members-only explanation rendered');
});

await check('open a composer', async () => {
  const input = find((props) => props.placeholder && props.onChange);
  input.props.onChange({ target: { value: '' } });
  await wait(150);
  const card = find((props) => props.className === 'pr-composer' && props.onClick);
  if (!card) throw new Error('no composer card');
  card.props.onClick();
  await wait(400);
  const detail = find((props) => typeof props.className === 'string' && props.className.indexOf('pr-detail') === 0);
  console.log('   detail=' + (detail ? 'yes' : 'no') + ' fetches=' + fetchLog.length);
  if (!detail) throw new Error('composer detail not rendered');
  if (!fetchLog.some((url) => url.indexOf('/piano-room/composer') >= 0)) throw new Error('composer works never fetched');
});

await check('play a row through the proxy', async () => {
  const row = find((props) => typeof props.className === 'string' && props.className.indexOf('pr-row') === 0 && props.onClick);
  if (!row) throw new Error('no clickable row');
  row.props.onClick();
  await wait(300);
  console.log('   audio=' + JSON.stringify(audioLog.slice(-2)));
  if (!audioLog.some((entry) => entry.indexOf('play /piano-room/audio?id=') >= 0)) throw new Error('audio did not start via proxy');
});

await check('queue sheet opens', async () => {
  const links = findAll((props) => props.className === 'pr-link' && props.onClick);
  if (!links.length) throw new Error('no pr-link toggles');
  for (const link of links) {
    link.props.onClick();
    await wait(120);
    if (find((props) => props.className === 'pr-sheet')) break;
  }
  const sheet = find((props) => props.className === 'pr-sheet');
  console.log('   links=' + links.length + ' sheet=' + (sheet ? 'yes' : 'no'));
  if (!sheet) throw new Error('queue sheet not rendered');
});

await check('ctrl+r forces a page reload', async () => {
  const before = reloads;
  if (!keyListeners.length) throw new Error('no keydown listener registered');
  keyListeners.slice().forEach((fn) => fn({ ctrlKey: true, metaKey: false, altKey: false, key: 'r', preventDefault() {} }));
  await wait(60);
  console.log('   reloads=' + reloads);
  if (reloads === before) throw new Error('Ctrl+R did not trigger a reload');
});

await check('no effect errors', () => {
  const failed = effectLog.filter((entry) => entry.indexOf('fail') === 0);
  console.log('   effects=' + effectLog.length + ' failed=' + failed.length + (failed.length ? ' :: ' + failed.join(',') : ''));
  if (failed.length) throw new Error('effect errors');
});

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURE(S)');
process.exit(failures === 0 ? 0 : 1);
