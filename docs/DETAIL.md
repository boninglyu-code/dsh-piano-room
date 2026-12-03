# dsh-piano-room 设计细节

## 为什么是「侧栏图标 + 主区面板」

DSH 的插件 UI 只有两个公开落点：`sidebar.panellist`（侧栏里的图标/条目）与 `main`（主区面板，按 key 与图标联动）。日历看板用的就是这套。这里沿用同一套契约：

```js
ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
  { name: 'sidebar.panellist', id: 'piano-room', order: 24, label: () => t('panelTitle') },
  SidebarIcon,
));
ctx.slots.inject('main', () => ctx.slots.register(
  { name: 'main', key: 'piano-room' },
  PianoRoomMain,
));
```

`id` 与 `key` 同名，点击侧栏图标即把主区切到钢琴厅。面板里是紧凑的曲库列 + 350px 的「正在播放」舞台，宽屏双列、窄屏单列（`@media (max-width: 1080px/820px)`）。

## 播放为什么放在模块作用域

组件挂载/卸载是常态（切面板、改窗口尺寸都会触发重渲染）。如果 `<audio>` 挂在组件里，一切走就断声。所以：

- `state`（queue / index / playing / time / volume / mode / favorites / plays）是模块级单例；
- `ensureAudio()` 惰性创建唯一一个 `Audio` 实例，监听 `timeupdate / durationchange / waiting / ended / error`；
- 订阅用 `listeners: Set<fn>` + `snapshot()`，组件通过 `useSyncExternalStore` 的等价实现（`usePlayer`）订阅；
- `recordPlay(track)` 写播放次数，`persist()` 用 `localStorage` 的 `dsh-piano-room/v1` 存音量、循环模式、收藏、播放次数，以及**最近队列与当前曲号**（最多 60 首），刷新后面板回到暂停态、点播放即续上。

注意 `state.plays` / `state.favorites` 都做**不可变替换**（新对象、新 Map），否则 `useMemo([snap.plays])` 不会重算——排行会一直卡在旧值。

## 刷新与版本提示

面板右上角的 `vX.Y.Z` 胶囊是「页面正在跑的客户端构建」。挂载时它会请求 `/piano-room/build`（宿主读 `package.json` 的 `version`），两者不一致就把胶囊点亮成金色「有新版本」，点一下 `location.reload()`。

这样做的原因：客户端 bundle 是组合后由 `__DSH_BOOT__` 一次性加载的，改文件只会让**下一次**加载生效；正在运行的页面一直用内存里的旧代码。之前排查布局问题时，用户按 Ctrl+R 完全没反应（桌面外壳没给这个快捷键接任何动作），只能靠人肉强刷。现在：

- 面板里 `Ctrl+R` 走自己的 keydown 监听（capture + `preventDefault`）→ `location.reload()`；
- 或者点胶囊；
- 两者都不需要重启应用。

版本号在 `package.json` 与 `client.js` 的 `const BUILD` 两处，发布时一起改（`tools/check-bundle.mjs` 会核对线上 bundle 里的 BUILD）。
## 会员曲为什么「拒绝」而不是「跳过」

`startCurrent()` 在发请求前先看 `track.fee === 1`：直接置 `error = 'vip'`、弹一条提示、不碰 `<audio>`。

命中后会展开一块「会员曲」助手（`.pr-vip`），给三条出路，而不是让用户卡死：

- **找一个能播的版本**：把曲名去掉括号注释与副标题后重新搜索，挑第一首 `fee !== 1`、带封面、且 id 不同的结果，就地替换队列里那一项并直接播放（`actions.findFreeVersion()`）。古典曲目普遍有多个可播版本，这一条命中率最高。
- **在网易云打开**：`window.open('https://music.163.com/song?id=…')`，用户自己的会员在官方播放器里生效。
- **在 QQ 音乐搜**：同曲名跳 `y.qq.com` 搜索页，覆盖「会员在别的平台」的情况。

**为什么不做登录/扫码解锁**：会员曲的音频只走客户端加密接口，`song/media/outer/url` 对 `fee=1` 一律回 `404`，即使登录也是 404；而且多平台会员没有统一接口。所以这里的取舍是「找到能播的替代版本 + 交还给官方播放器」，而不是假装能解锁。原因是代理对会员曲返回 `404`，若交给 `handleStreamError` 的自动续播逻辑，用户点一首 VIP 会莫名开始播放**别的**曲子——上下文被悄悄换掉，比失败更糟。`handleStreamError` 同样对 `fee === 1` 提前返回；其余真实的播放失败仍保留「一次自动续播、连续两次则停」的旧行为。

## 音源与代理

浏览器拿不到 `music.163.com` 的 CORS 头，直连必然失败；CDN 签名地址约 10 分钟过期，也不该写进客户端。所以 Host 侧做三件事：

1. **归一化**：`cloudsearch/pc` 与 `artist/top/song` 的返回都映射成同一个 `{id,name,artist,album,cover,duration,fee}` 结构，客户端不关心上游字段。
2. **缓存**：搜索结果 10 分钟（上限 120 条），解析后的 CDN 地址 6 分钟（上限 120 条），避免每次切面板都打上游。
3. **音频代理**：`/piano-room/audio?id=` 用 `redirect: 'manual'` 手动跟随最多 5 跳，确认 `content-type` 是 `audio/*` 才认；随后按客户端 `Range` 头二次请求并透传 `206 / content-range / accept-ranges`，这样 `<audio>` 可以拖动进度。会员曲（`fee=1`）会重定向到 404 的 HTML 页，代理直接返回 `404`，客户端据此提示而不是发起播放。

## 数据是构建期快照

首屏不能依赖搜索接口的稳定性，所以热门作曲家（13 位，含 artistId 与头像）与「名曲榜」（21 首）是构建期写进 `client.js` 的常量 `COMPOSERS` / `CURATED`。生成流程：

- `tools/collect-v2.mjs`：按中英文关键词搜索 → 取候选 → 用 `Range: bytes=0-2047` 探测是否真能出声（`206 + audio/* + 字节数 ≥ 1024`）→ 成功才落盘 `tools/catalog.json`；可续跑，遇 406 退避。
- `tools/inject-data.mjs`：去重、剔除不合格条目（小提琴版《匈牙利舞曲》、哄睡版《小夜曲》），按固定顺序生成两个常量并替换 client.js 里的占位注释。

`fee` 语义：`0` 免费、`8` 标准音质可播、`1` 会员曲（不可播，界面标 VIP 徽章）。

## 排行榜

`buildRanking(plays, n)` 把 `plays`（`{id: {count, last, track}}`）按 `count` 降序取前 n，未播过时退回 `CURATED.slice(0, 8)` 并标注为「编辑精选」。这样空状态下首页不空，播过之后自动变成「你的排行」。

## 测试

`tools/smoke.mjs` 是一个手写迷你 React：

- 按**组件实例路径**分配 hook 队列（因此条件渲染的子组件能像真 React 一样各持状态）；
- 桩掉 `document / localStorage / navigator / fetch / Audio`；
- 依次验证（10 项）：图标与工作台挂载 → 预置 `localStorage` 后队列恢复且**不自动播放** → 输入搜索词后真的发出 `/piano-room/search` 且渲染出列表 → 点 `fee=1` 曲目**不会**请求音频代理、只出现提示 → 打开作曲家触达 `/piano-room/composer` 并渲染详情 → 点曲目后 `Audio.src` 指向 `/piano-room/audio?id=…` 并 `play()` → 队列面板可展开 → 无 effect 报错。

它不能替代肉眼验收（配色、间距、真实出声），但能挡住 `ReferenceError`、hook 顺序错乱、空数据崩树这类致命问题。

## 面板没出现时怎么查

1. `GET /piano-room/boot` 会返回 `window.__DSH_BOOT__` 里的条目清单，`self` 段就是本插件。空的说明 bundle 没进组合图。
2. bundle 的 `rows` 为空、且 `availability` 是 `missing`，多半是 `package.json` 读不进来——**包括文件开头多了一个 UTF-8 BOM**。DSH 用 `JSON.parse` 读 manifest，BOM 会让它直接报 `Unexpected token '\uFEFF'`，于是 patch 不生效、插件静默消失。仓库里的文件必须是「无 BOM 的 UTF-8」。
3. 组合成功后 bundle 由 `/plugins/??dsh-piano-room/client.js&rev=<rev>` 提供，`rev` 就在 `/piano-room/boot` 的 `self.url` 里；这一条 200 才算客户端真的会被加载。

## 扩展点

- 想加「作曲家全部作品」：`/piano-room/composer` 已支持 `limit`，前端把 `limit=30` 提到 50 即可。
- 想换成 public-domain 音源（IMSLP 等）：只改 `index.js` 的 `resolveAudio/normalizeCloudSong`，客户端不动。
- 想做歌单：`state.queue` 已经是数组，加一个 `savedLists` 键进 `localStorage` 即可。
