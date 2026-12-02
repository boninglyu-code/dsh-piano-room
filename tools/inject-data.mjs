import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = 'D:\\02.兴趣爱好\\dsh-piano-room';
const catalog = JSON.parse(readFileSync(ROOT + '\\tools\\catalog.json', 'utf8'));

const ORDER = ['肖邦', '贝多芬', '巴赫', '莫扎特', '德彪西', '李斯特', '舒曼', '舒伯特', '拉赫玛尼诺夫', '萨蒂', '柴可夫斯基', '勃拉姆斯', '门德尔松'];
const composers = ORDER.map((name) => catalog.composers.find((c) => c.name === name)).filter(Boolean).map((c) => ({
  name: c.name,
  nameEn: c.nameEn || c.name,
  tagline: c.tagline || '',
  artistId: c.artistId,
  portrait: c.portrait || '',
}));

const WANTED = [
  408943086, 1826415229, 1920933014, 419485721, 2134551431, 1987203431,
  1349806268, 1948428533, 3316531583, 2725914438, 1901862318, 1853542075,
  1881612258, 1910899366, 1910899399, 1981569270, 1864274611, 569194613,
  114670, 2704177169, 2137389210,
];
const byId = new Map();
for (const t of catalog.tracks) if (!byId.has(t.id)) byId.set(t.id, t);
const curated = WANTED.map((id) => byId.get(id)).filter(Boolean).map((t) => ({
  id: t.id,
  name: t.name,
  artist: t.artist || '',
  album: t.album || '',
  cover: t.cover || '',
  duration: t.duration || 0,
  fee: t.fee || 0,
  composer: t.composer || '',
}));

const json = (value) =>
  JSON.stringify(value, null, 0)
    .replace(/\},\{/g, '},\n        {')
    .replace(/^\[/, '[\n        ')
    .replace(/\]$/, ',\n      ]')
    .replace(/",\{"id"/g, '",\n        {"id"');

function emit(list) {
  const body = list.map((item) => '        ' + JSON.stringify(item) + ',').join('\n');
  return '[\n' + body + '\n      ]';
}

const file = ROOT + '\\client.js';
let source = readFileSync(file, 'utf8');
const before = source;

source = source.replace(
  /const COMPOSERS = \/\*__COMPOSERS__\*\/ \[\];/,
  'const COMPOSERS = ' + emit(composers) + ';',
);
source = source.replace(
  /const CURATED = \/\*__CURATED__\*\/ \[\];/,
  'const CURATED = ' + emit(curated) + ';',
);
if (source === before) {
  console.log('ERROR: placeholders not found');
  process.exit(1);
}
writeFileSync(file, source);
writeFileSync(ROOT + '\\tools\\inject.log', `composers=${composers.length} curated=${curated.length}\n` + composers.map((c) => c.name + ':' + c.artistId).join(', '));
console.log('ok', composers.length, curated.length, source.length);
void json;
