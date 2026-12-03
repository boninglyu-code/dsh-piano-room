/**
 * One-off checker: pulls the composed client bundle the web shell is served and
 * confirms a release marker is present. Usage: node tools/check-bundle.mjs [baseUrl] [rev]
 */
const base = process.argv[2] || 'http://127.0.0.1:63005';
const rev = process.argv[3] || '';

const boot = await fetch(base + '/piano-room/boot').then((response) => response.json());
const self = boot && boot.self;
if (!self || !self.url) {
  console.log('NO SELF ENTRY', JSON.stringify(boot));
  process.exit(1);
}
const url = base + '/' + self.url.replace(/^\//, '') + (rev ? '&rev=' + rev : '');
const text = await fetch(url).then((response) => response.text());
const build = (text.match(/const BUILD = '([^']+)'/) || [])[1];
console.log('url     ' + url);
console.log('bytes   ' + text.length);
console.log('build   ' + build);
console.log('chip    ' + text.includes('pr-refresh'));
console.log('keydown ' + text.includes("'keydown'"));
console.log('vip     ' + text.includes('pr-vip-actions'));
