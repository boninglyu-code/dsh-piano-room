/**
 * v2 data collector: rate-limit aware, resumable.
 * Run:  ELECTRON_RUN_AS_NODE=1 <electron> -e "import('file:///D:/.../tools/collect-v2.mjs')"
 * Merges into tools/catalog.json (tracks + composers).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT = 'D:\\02.兴趣爱好\\dsh-piano-room\\tools\\catalog.json';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const API = 'https://music.163.com';
const HEADERS = { 'user-agent': UA, referer: 'https://music.163.com/' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PIECES = [
  ['肖邦', 'Chopin', '肖邦 夜曲 op.9 no.2 钢琴'],
  ['肖邦', 'Chopin', '肖邦 幻想即兴曲'],
  ['肖邦', 'Chopin', '肖邦 雨滴前奏曲'],
  ['肖邦', 'Chopin', '肖邦 圆舞曲 小狗'],
  ['肖邦', 'Chopin', '肖邦 革命练习曲'],
  ['肖邦', 'Chopin', '肖邦 离别练习曲'],
  ['德彪西', 'Debussy', '德彪西 月光 钢琴'],
  ['德彪西', 'Debussy', '德彪西 阿拉伯风格曲'],
  ['萨蒂', 'Satie', '萨蒂 裸体歌舞 第一号'],
  ['贝多芬', 'Beethoven', '贝多芬 月光奏鸣曲 第一乐章 钢琴'],
  ['贝多芬', 'Beethoven', '贝多芬 致爱丽丝'],
  ['巴赫', 'Bach', '巴赫 平均律 C大调前奏曲'],
  ['巴赫', 'Bach', '巴赫 哥德堡变奏曲 咏叹调'],
  ['莫扎特', 'Mozart', '莫扎特 土耳其进行曲 钢琴'],
  ['莫扎特', 'Mozart', '莫扎特 小星星变奏曲 钢琴'],
  ['李斯特', 'Liszt', '李斯特 爱之梦 第三首'],
  ['李斯特', 'Liszt', '李斯特 钟 钢琴'],
  ['舒曼', 'Schumann', '舒曼 梦幻曲 钢琴'],
  ['舒伯特', 'Schubert', '舒伯特 小夜曲 钢琴'],
  ['拉赫玛尼诺夫', 'Rachmaninoff', '拉赫玛尼诺夫 帕格尼尼主题狂想曲 钢琴'],
  ['柴可夫斯基', 'Tchaikovsky', '柴可夫斯基 四季 六月 船歌'],
  ['勃拉姆斯', 'Brahms', '勃拉姆斯 匈牙利舞曲 第五号 钢琴'],
  ['门德尔松', 'Mendelssohn', '门德尔松 春之歌 无词歌'],
];

const COMPOSERS = [
  ['肖邦', 'Chopin', '浪漫主义 · 钢琴诗人'],
  ['贝多芬', 'Beethoven', '古典主义 · 乐圣'],
  ['巴赫', 'Bach', '巴洛克 · 音乐之父'],
  ['莫扎特', 'Mozart', '古典主义 · 天才'],
  ['德彪西', 'Debussy', '印象主义 · 月光'],
  ['李斯特', 'Liszt', '浪漫主义 · 钢琴之王'],
  ['舒曼', 'Schumann', '浪漫主义 · 诗意'],
  ['舒伯特', 'Schubert', '浪漫主义 · 歌曲之王'],
  ['拉赫玛尼诺夫', 'Rachmaninoff', '晚期浪漫 · 辽阔'],
  ['萨蒂', 'Satie', '先锋 · 极简'],
  ['柴可夫斯基', 'Tchaikovsky', '浪漫主义 · 芭蕾'],
  ['勃拉姆斯', 'Brahms', '浪漫主义 · 古典守望'],
  ['门德尔松', 'Mendelssohn', '浪漫主义 · 无词歌'],
];

const state = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, 'utf8'))
  : { tracks: [], composers: [] };
state.tracks = state.tracks || [];
state.composers = state.composers || [];
const save = () => writeFileSync(OUT, JSON.stringify(state, null, 2));

let lastCall = 0;
async function api(path, { minGap = 3200, tries = 4 } = {}) {
  for (let attempt = 0; attempt < tries; attempt++) {
    const wait = lastCall + minGap - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    try {
      const res = await fetch(API + path, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch { return { __error: 'bad json ' + text.slice(0, 80) }; }
      if (json && (json.code === 406 || json.code === -462 || json.code === 400)) {
        console.log(`  throttled (${json.code}), backing off ${20 + attempt * 15}s`);
        await sleep((20 + attempt * 15) * 1000);
        continue;
      }
      return json;
    } catch (error) {
      console.log('  request error', error.message);
      await sleep(2500);
    }
  }
  return { __error: 'exhausted' };
}

async function playable(id) {
  try {
    const res = await fetch(`${API}/song/media/outer/url?id=${id}.mp3`, {
      headers: { ...HEADERS, range: 'bytes=0-2047' },
      redirect: 'follow',
      signal: AbortSignal.timeout(25000),
    });
    const type = res.headers.get('content-type') || '';
    const buf = await res.arrayBuffer();
    return res.ok && type.startsWith('audio') && buf.byteLength >= 1024;
  } catch {
    return false;
  }
}

const haveQuery = new Set(state.tracks.map((t) => t.q));
for (const [composer, composerEn, q] of PIECES) {
  if (haveQuery.has(q)) { console.log('skip', q); continue; }
  console.log('search', q);
  const json = await api(`/api/cloudsearch/pc?s=${encodeURIComponent(q)}&type=1&limit=10&offset=0`);
  const songs = (json.result && json.result.songs) || [];
  if (!songs.length) { console.log('  no results', json.__error || json.code); continue; }
  const ranked = songs
    .filter((s) => s && s.id)
    .sort((a, b) => {
      const free = (s) => (s.fee === 0 || s.fee === 8 ? 0 : 1);
      const named = (s) => (String(s.name).includes(composer) ? 0 : 1);
      return free(a) - free(b) || named(a) - named(b) || (b.pop || 0) - (a.pop || 0);
    })
    .slice(0, 3);
  let picked = null;
  for (const song of ranked) {
    const ok = await playable(song.id);
    if (ok) { picked = song; break; }
    await sleep(1200);
  }
  if (!picked) { console.log('  none playable'); continue; }
  const entry = {
    q,
    composer,
    composerEn,
    id: picked.id,
    name: String(picked.name || '').replace(/\s+/g, ' ').trim(),
    artist: (picked.ar || []).map((a) => a.name).join(' / '),
    album: picked.al ? picked.al.name : '',
    cover: picked.al ? picked.al.picUrl || '' : '',
    duration: picked.dt || 0,
    fee: picked.fee,
  };
  state.tracks.push(entry);
  save();
  console.log('  ->', entry.id, entry.name, '| fee', entry.fee, '| cover', entry.cover ? 'y' : 'n');
}

const haveComposer = new Set(state.composers.map((c) => c.name));
for (const [name, nameEn, tagline] of COMPOSERS) {
  if (haveComposer.has(name)) continue;
  console.log('artist', name);
  const json = await api(`/api/search/get/web?s=${encodeURIComponent(name)}&type=100&limit=10&offset=0`);
  const list = (json.result && json.result.artists) || [];
  let artist = list.find((a) => a.name === name) || list.find((a) => String(a.name).toLowerCase().includes(nameEn.toLowerCase())) || list[0];
  if (!artist) { console.log('  no artist'); continue; }
  state.composers.push({
    name,
    nameEn,
    tagline,
    artistId: artist.id,
    portrait: artist.picUrl || artist.img1v1Url || '',
  });
  save();
  console.log('  ->', artist.id, artist.name, artist.picUrl ? 'pic y' : 'pic n');
}

save();
console.log(`\nDONE tracks=${state.tracks.length} composers=${state.composers.length}`);
