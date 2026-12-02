const base = 'http://127.0.0.1:52186';
const cases = [
  ['range 0-1023', 408943086, { range: 'bytes=0-1023' }],
  ['no range', 408943086, {}],
  ['vip song (fee=1)', 1394617453, { range: 'bytes=0-127' }],
];
for (const [label, id, headers] of cases) {
  const url = `${base}/piano-room/audio?id=${id}&t=${Date.now()}`;
  try {
    const res = await fetch(url, { headers });
    const buf = await res.arrayBuffer();
    console.log(label, 'status=' + res.status, 'type=' + res.headers.get('content-type'), 'bytes=' + buf.byteLength, 'range=' + res.headers.get('content-range'));
  } catch (e) {
    console.log(label, 'ERR ' + e.message);
  }
}
