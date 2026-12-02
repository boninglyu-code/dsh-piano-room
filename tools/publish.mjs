/* Publish dsh-piano-room to GitHub and open the awesome-dsh-plugin listing PR.
 *
 * Usage:  GITHUB_TOKEN=ghp_xxx node tools/publish.mjs
 *
 * Steps (idempotent, safe to re-run):
 *   1. resolve the authenticated login
 *   2. create the public repo (skip when it already exists)
 *   3. push the local main branch
 *   4. set the dsh-plugin topic
 *   5. fork awesome-dsh-plugin, add data/plugins/<owner>__<repo>.yml on a branch
 *   6. open the listing pull request
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN = process.env.GITHUB_TOKEN || '';
const OWNER_REPO = 'dsh-piano-room';
const UPSTREAM = 'awesome-dsh-plugin/awesome-dsh-plugin';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

if (!TOKEN) throw new Error('GITHUB_TOKEN is empty');

const API = 'https://api.github.com';
const HEADERS = {
  authorization: `token ${TOKEN}`,
  accept: 'application/vnd.github+json',
  'user-agent': 'dsh-piano-room-publisher',
  'content-type': 'application/json',
};

async function api(method, endpoint, body) {
  const res = await fetch(API + endpoint, {
    method,
    headers: HEADERS,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* keep text */ }
  return { status: res.status, json, text };
}

function log(...args) { console.log(...args); }

const me = await api('GET', '/user');
if (me.status !== 200) throw new Error(`cannot authenticate: ${me.status} ${me.text.slice(0, 200)}`);
const login = me.json.login;
log(`authenticated as ${login}`);

// ---------------------------------------------------------------- 2. repo
const repoName = path.basename(ROOT);
const existing = await api('GET', `/repos/${login}/${repoName}`);
if (existing.status === 200) {
  log(`repo exists: ${existing.json.html_url} (private=${existing.json.private})`);
} else {
  const created = await api('POST', '/user/repos', {
    name: repoName,
    description: 'Classical piano salon for the DeepSeek Harness sidebar: search, player with covers, composer shelf, local play ranking.',
    homepage: `https://github.com/${login}/${repoName}`,
    private: false,
    has_issues: true,
    has_wiki: false,
    has_projects: false,
  });
  if (created.status !== 201) throw new Error(`create repo failed: ${created.status} ${created.text.slice(0, 300)}`);
  log(`repo created: ${created.json.html_url}`);
}

// ---------------------------------------------------------------- 3. push
const remoteUrl = `https://x-access-token:${TOKEN}@github.com/${login}/${repoName}.git`;
function git(args) {
  log('git', args.join(' ').replace(TOKEN, '***'));
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}
git(['push', '--quiet', remoteUrl, 'HEAD:refs/heads/main', '--force']);
log('pushed main');

// ---------------------------------------------------------------- 4. topic
const topic = await api('PUT', `/repos/${login}/${repoName}/topics`, {
  names: ['dsh', 'dsh-plugin', 'deepseek-harness', 'music', 'piano', 'classical-music'],
});
log(`topics -> ${topic.status} ${(topic.json && topic.json.names || []).join(',')}`);

// ---------------------------------------------------------------- 5. fork + entry
const entryPath = `data/plugins/${login}__${repoName}.yml`;
const entry = fs.readFileSync(path.join(ROOT, 'tools', 'market-entry.yml'), 'utf8');
const branch = `add-${repoName}`;

const fork = await api('POST', `/repos/${UPSTREAM}/forks`, { default_branch_only: true });
log(`fork -> ${fork.status} ${fork.status === 202 ? 'accepted' : fork.text.slice(0, 160)}`);

// wait for the fork to become readable
let forkReady = false;
for (let i = 0; i < 20; i += 1) {
  const probe = await api('GET', `/repos/${login}/${UPSTREAM.split('/')[1]}`);
  if (probe.status === 200) { forkReady = true; break; }
  await new Promise((r) => setTimeout(r, 3000));
}
if (!forkReady) throw new Error('fork did not become available in time');

const baseBranch = 'main';
const upstreamRef = await api('GET', `/repos/${login}/${UPSTREAM.split('/')[1]}/git/ref/heads/${baseBranch}`);
if (upstreamRef.status !== 200) throw new Error(`cannot read fork base ref: ${upstreamRef.text.slice(0, 200)}`);
const baseSha = upstreamRef.json.object.sha;

const makeRef = await api('POST', `/repos/${login}/${UPSTREAM.split('/')[1]}/git/refs`, { ref: `refs/heads/${branch}`, sha: baseSha });
log(`branch ${branch} -> ${makeRef.status}`);

const fileRes = await api('PUT', `/repos/${login}/${UPSTREAM.split('/')[1]}/contents/${entryPath}`, {
  message: `Add ${login}/${repoName}`,
  content: Buffer.from(entry, 'utf8').toString('base64'),
  branch,
});
if (fileRes.status !== 200 && fileRes.status !== 201) throw new Error(`commit entry failed: ${fileRes.status} ${fileRes.text.slice(0, 300)}`);
log(`entry committed: ${entryPath}`);

// ---------------------------------------------------------------- 6. PR
const prBody = `- [x] I added **one file** at \`${entryPath}\` — that single file is the whole submission.
- [x] My repo's \`package.json\` declares **\`dsh.bundle\`** (\`dsh.bundle.patch: ./cordis.patch.yml\`, plus \`dsh.client\` for the browser half).
- [x] \`category: fun\` — it is a music player.
- [x] The description states what the plugin does, no superlatives.
- [x] My repo has the \`dsh-plugin\` topic.
- [ ] Repo age gate: created during this submission, so the CI age check will clear by itself on its re-run.

A classical piano salon in the sidebar. Search the public NetEase Cloud Music web API in Chinese or English, play through a host-side proxy that follows the 302 and forwards \`Range\` so seeking works, browse 13 composers' popular works, and keep a local play-count ranking plus favourites. VIP-only tracks are skipped with a notice; playback state lives outside React so switching panels never stops the music.`;

const pr = await api('POST', `/repos/${UPSTREAM}/pulls`, {
  title: `Add ${login}/${repoName}`,
  head: `${login}:${branch}`,
  base: baseBranch,
  body: prBody,
  maintainer_can_modify: true,
});
if (pr.status === 201) {
  log(`PR opened: ${pr.json.html_url}`);
} else if (pr.status === 422 && /already exists/i.test(pr.text)) {
  log('PR already exists — nothing to do');
} else {
  log(`PR failed: ${pr.status} ${pr.text.slice(0, 400)}`);
}
