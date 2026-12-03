/**
 * dsh-piano-room — host half.
 *
 * The browser cannot talk to music.163.com directly (no CORS headers), and the
 * public "outer chain" only answers with audio after a redirect, so every call
 * is proxied here: search, per-composer repertoire, and the audio stream itself
 * (Range requests included, so the player can seek).
 */
import { Readable } from 'node:stream';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROUTE_SEARCH = '/piano-room/search';
const ROUTE_COMPOSER = '/piano-room/composer';
const ROUTE_AUDIO = '/piano-room/audio';
const ROUTE_HEALTH = '/piano-room/health';

const ORIGIN = 'https://music.163.com';
const REFERER = 'https://music.163.com/';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

const JSON_TTL_MS = 10 * 60 * 1000;
const AUDIO_TTL_MS = 6 * 60 * 1000;
const CACHE_MAX = 120;

/** Beacons posted by a live panel, newest last: proves which client build a page is running. */
const clientPings = [];

/** @type {Map<string, { at: number, value: unknown }>} */
const jsonCache = new Map();
/** @type {Map<string, { at: number, url: string }>} */
const audioCache = new Map();

export const inject = ['webServer'];

export function apply(ctx) {
  const webServer = ctx.get('webServer');
  if (!webServer || typeof webServer.register !== 'function') {
    console.warn('[piano-room] webServer service is unavailable: search and playback routes are disabled');
    return;
  }

  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: ROUTE_SEARCH,
        handler: async (req, res) => {
          if (req.method && req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
          try {
            const url = new URL(req.url || '/', 'http://127.0.0.1');
            const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
            const limit = clamp(Number(url.searchParams.get('limit')) || 30, 1, 50);
            if (!q) return sendJson(res, 200, { ok: true, songs: [], query: '' });

            const songs = await cached(`search:${q}:${limit}`, JSON_TTL_MS, async () => {
              const json = await netease(
                `/api/cloudsearch/pc?s=${encodeURIComponent(q)}&type=1&limit=${limit}&offset=0`,
              );
              const list = (json && json.result && json.result.songs) || [];
              return list.map(normalizeCloudSong).filter((song) => song && song.id);
            });
            sendJson(res, 200, { ok: true, query: q, songs });
          } catch (error) {
            sendJson(res, 502, { ok: false, error: describe(error) });
          }
        },
      }),
    'piano-room search route',
  );

  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: ROUTE_COMPOSER,
        handler: async (req, res) => {
          if (req.method && req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method_not_allowed' });
          try {
            const url = new URL(req.url || '/', 'http://127.0.0.1');
            const id = Number(url.searchParams.get('id'));
            const limit = clamp(Number(url.searchParams.get('limit')) || 30, 1, 50);
            if (!Number.isFinite(id) || id <= 0) return sendJson(res, 400, { ok: false, error: 'bad_artist_id' });

            const songs = await cached(`artist:${id}:${limit}`, JSON_TTL_MS, async () => {
              const json = await netease(`/api/artist/top/song?id=${id}`);
              const list = (json && json.songs) || [];
              return list.map(normalizeCloudSong).filter((song) => song && song.id).slice(0, limit);
            });
            sendJson(res, 200, { ok: true, songs });
          } catch (error) {
            sendJson(res, 502, { ok: false, error: describe(error) });
          }
        },
      }),
    'piano-room composer route',
  );

  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: ROUTE_AUDIO,
        handler: async (req, res) => {
          const url = new URL(req.url || '/', 'http://127.0.0.1');
          const id = Number(url.searchParams.get('id'));
          if (!Number.isFinite(id) || id <= 0) return sendJson(res, 400, { ok: false, error: 'bad_song_id' });
          try {
            const target = await resolveAudio(id);
            if (!target) {
              sendJson(res, 404, { ok: false, error: 'not_streamable' });
              return;
            }
            await pipeAudio(req, res, target);
          } catch (error) {
            if (!res.headersSent) sendJson(res, 502, { ok: false, error: describe(error) });
            else res.destroy();
          }
        },
      }),
    'piano-room audio route',
  );

  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: ROUTE_HEALTH,
        handler: async (req, res) => {
          sendJson(res, 200, {
            ok: true,
            source: 'music.163.com public web api',
            searchCache: jsonCache.size,
            audioCache: audioCache.size,
            clientBuilds: clientPings.map((ping) => `${ping.build}@${ping.at}`),
          });
        },
      }),
    'piano-room health route',
  );

  // Temporary diagnostic: reports whether this package made it into the web
  // boot graph, so "the panel icon is missing" can be answered with data
  // instead of guesswork.
  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: '/piano-room/boot',
        handler: async (req, res) => {
          const out = { ok: true, self: null, entries: [], errors: [] };
          try {
            const clientModules = ctx.get('clientModules');
            if (!clientModules || typeof clientModules.graph !== 'function') {
              out.ok = false;
              out.errors.push('clientModules service is unavailable');
            } else {
              const graph = clientModules.graph();
              out.rev = graph && graph.rev;
              out.entries = ((graph && graph.entries) || []).map((entry) => ({
                id: entry.id,
                url: entry.url,
                immediately: entry.immediately === true,
              }));
              out.self = out.entries.find((entry) => entry.id === 'dsh-piano-room') || null;
            }
          } catch (error) {
            out.ok = false;
            out.errors.push(describe(error));
          }
          sendJson(res, 200, out);
        },
      }),
    'piano-room boot diagnostic',
  );

  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: '/piano-room/ping',
        handler: async (req, res) => {
          const url = new URL(req.url || '/', 'http://127.0.0.1');
          clientPings.push({
            build: String(url.searchParams.get('build') || ''),
            mode: String(url.searchParams.get('mode') || ''),
            at: new Date().toISOString(),
          });
          if (clientPings.length > 12) clientPings.splice(0, clientPings.length - 12);
          sendJson(res, 200, { ok: true });
        },
      }),
    'piano-room client beacon',
  );

  // Lets the panel notice that the package on disk moved on (edited files are
  // picked up by the loader, but a running page keeps its old bundle) and offer
  // a one-click reload instead of asking the user to remember Ctrl+Shift+R.
  ctx.effect(
    () =>
      webServer.register({
        kind: 'exact',
        path: '/piano-room/build',
        handler: async (req, res) => {
          sendJson(res, 200, { ok: true, version: readPackageVersion() });
        },
      }),
    'piano-room build version',
  );
}

/* ------------------------------------------------------------------ helpers */

function readPackageVersion() {
  try {
    const here = fileURLToPath(import.meta.url);
    const raw = readFileSync(join(dirname(here), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw);
    return typeof parsed.version === 'string' ? parsed.version : '';
  } catch (error) {
    return '';
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function describe(error) {
  const message = String((error && error.message) || error || 'unknown_error');
  return message.slice(0, 300);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function cached(key, ttl, factory) {
  const hit = jsonCache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const value = await factory();
  if (jsonCache.size >= CACHE_MAX) {
    const oldest = jsonCache.keys().next().value;
    if (oldest !== undefined) jsonCache.delete(oldest);
  }
  jsonCache.set(key, { at: Date.now(), value });
  return value;
}

/** GET a JSON endpoint; one polite retry when the public API answers "操作频繁" (code 406). */
async function netease(pathname) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(ORIGIN + pathname, {
        headers: { 'user-agent': UA, referer: REFERER, accept: 'application/json, text/plain, */*' },
        signal: AbortSignal.timeout(12000),
      });
      const text = await response.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error('上游返回了无法解析的内容');
      }
      if (json && (json.code === 406 || json.code === -462)) {
        lastError = new Error('上游接口限流，请稍后再试');
        await delay(1200);
        continue;
      }
      return json;
    } catch (error) {
      lastError = error;
      if (attempt === 0) await delay(600);
    }
  }
  throw lastError || new Error('上游请求失败');
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeCloudSong(raw) {
  if (!raw || !raw.id) return null;
  const artists = Array.isArray(raw.ar) ? raw.ar : Array.isArray(raw.artists) ? raw.artists : [];
  const album = raw.al || raw.album || null;
  return {
    id: raw.id,
    name: cleanText(raw.name),
    artist: artists
      .map((item) => cleanText(item && item.name))
      .filter(Boolean)
      .join(' / '),
    album: cleanText(album && album.name),
    cover: (album && (album.picUrl || album.picUriUrl)) || '',
    duration: Number(raw.dt || raw.duration || 0),
    fee: typeof raw.fee === 'number' ? raw.fee : 0,
  };
}

function cleanText(value) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Follow the outer-chain redirects until a CDN URL that serves audio is found. */
async function resolveAudio(id) {
  const cachedUrl = audioCache.get(String(id));
  if (cachedUrl && Date.now() - cachedUrl.at < AUDIO_TTL_MS) return cachedUrl.url;

  let current = `${ORIGIN}/song/media/outer/url?id=${id}.mp3`;
  for (let hop = 0; hop < 5; hop += 1) {
    const response = await fetch(current, {
      headers: { 'user-agent': UA, referer: REFERER, range: 'bytes=0-1' },
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return null;
      current = new URL(location, current).href;
      try {
        await response.arrayBuffer();
      } catch {
        /* ignore */
      }
      continue;
    }
    const type = response.headers.get('content-type') || '';
    try {
      await response.arrayBuffer();
    } catch {
      /* ignore */
    }
    if (!response.ok || !type.startsWith('audio')) return null;
    audioCache.set(String(id), { at: Date.now(), url: current });
    return current;
  }
  return null;
}

async function pipeAudio(req, res, target) {
  const headers = { 'user-agent': UA, referer: REFERER, accept: '*/*' };
  if (req.headers.range) headers.range = req.headers.range;

  const upstream = await fetch(target, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(10 * 60 * 1000),
  });

  if (!upstream.ok && upstream.status !== 206) {
    try {
      await upstream.arrayBuffer();
    } catch {
      /* ignore */
    }
    sendJson(res, 404, { ok: false, error: 'upstream_' + upstream.status });
    return;
  }

  const out = {
    'content-type': upstream.headers.get('content-type') || 'audio/mpeg',
    'accept-ranges': 'bytes',
    'cache-control': 'no-store',
  };
  const length = upstream.headers.get('content-length');
  if (length) out['content-length'] = length;
  const range = upstream.headers.get('content-range');
  if (range) out['content-range'] = range;

  res.writeHead(upstream.status, out);

  let closed = false;
  res.on('close', () => {
    closed = true;
    if (upstream.body && typeof upstream.body.cancel === 'function') {
      upstream.body.cancel().catch(() => {});
    }
  });

  if (!upstream.body) {
    res.end();
    return;
  }
  const stream = Readable.fromWeb(upstream.body);
  stream.on('error', () => {
    if (!closed) res.destroy();
  });
  stream.pipe(res);
}
