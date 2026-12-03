/**
 * dsh-piano-room — a classical piano salon in the DeepSeek Harness sidebar.
 *
 * Client contributions:
 *  - `sidebar.panellist` / `piano-room` — the sidebar glyph that opens the salon.
 *  - `main` / `piano-room`            — the full workspace with the now-playing stage.
 *
 * Playback lives at module scope, so switching panels (or closing the sidebar)
 * never interrupts the music.
 */
(function () {
  'use strict';

  /** Reported to the host on apply(), so a page running a stale bundle is detectable. */
  const BUILD = '1.1.6';

  window.__ModuleLoader__.load({
    id: 'dsh-piano-room',
    factory(require) {
      const React = require('react');
      const h = React.createElement;
      const useState = React.useState;
      const useEffect = React.useEffect;
      const useMemo = React.useMemo;
      const useRef = React.useRef;
      const useCallback = React.useCallback;

      /* ------------------------------------------------------------ data */

      // Popular composers: portraits resolved from the same public catalogue.
      const COMPOSERS = [
        {"name":"肖邦","nameEn":"Chopin","tagline":"浪漫主义 · 钢琴诗人","artistId":33737,"portrait":"https://p2.music.126.net/3POx0Qw_mQGp9h4ku1ELuA==/109951165885175311.jpg"},
        {"name":"贝多芬","nameEn":"Beethoven","tagline":"古典主义 · 乐圣","artistId":38731,"portrait":"https://p2.music.126.net/iEBu3AGqh4C-3wW-_lT8JQ==/109951165867914165.jpg"},
        {"name":"巴赫","nameEn":"Bach","tagline":"巴洛克 · 音乐之父","artistId":36490,"portrait":"https://p1.music.126.net/tPLNdMUrH7mphFL5i6rbYw==/109951166460069131.jpg"},
        {"name":"莫扎特","nameEn":"Mozart","tagline":"古典主义 · 天才","artistId":804174,"portrait":"https://p1.music.126.net/OoacxY8P6mFUiH8M_8n-Zg==/8000046605925044.jpg"},
        {"name":"德彪西","nameEn":"Debussy","tagline":"印象主义 · 月光","artistId":29976,"portrait":"https://p2.music.126.net/7Bu0lTL8g7R5gUakfk_4LQ==/109951165867900983.jpg"},
        {"name":"李斯特","nameEn":"Liszt","tagline":"浪漫主义 · 钢琴之王","artistId":33646,"portrait":"https://p1.music.126.net/qwxOM5J8yD6xmVCD5AvyQQ==/109951168557089544.jpg"},
        {"name":"舒曼","nameEn":"Schumann","tagline":"浪漫主义 · 诗意","artistId":130021,"portrait":"https://p2.music.126.net/totaDDZZO2FLPIm4ATtK9g==/109951165867911359.jpg"},
        {"name":"舒伯特","nameEn":"Schubert","tagline":"浪漫主义 · 歌曲之王","artistId":33363,"portrait":"https://p1.music.126.net/pXV2EjAsTfzxZXtvDloVpQ==/109951165867914704.jpg"},
        {"name":"拉赫玛尼诺夫","nameEn":"Rachmaninoff","tagline":"晚期浪漫 · 辽阔","artistId":31628564,"portrait":"https://p2.music.126.net/6y-UleORITEDbvrOLV0Q8A==/5639395138885805.jpg"},
        {"name":"萨蒂","nameEn":"Satie","tagline":"先锋 · 极简","artistId":123521,"portrait":"https://p2.music.126.net/5r4yxdcIBis7lxMUmsmrcg==/5950556929954763.jpg"},
        {"name":"柴可夫斯基","nameEn":"Pyotr Ilyich Tchaikovsky","tagline":"浪漫主义 · 芭蕾与悲怆","artistId":231393,"portrait":"https://p1.music.126.net/Y0rmtakPTHywe_QYlcZDAw==/109951173331541595.jpg"},
        {"name":"勃拉姆斯","nameEn":"Johannes Brahms","tagline":"浪漫主义 · 古典守望","artistId":60942,"portrait":"https://p2.music.126.net/f92Sv9E6o16-Sg11XH2tfw==/2388139255552105.jpg"},
        {"name":"门德尔松","nameEn":"Mendelssohn","tagline":"浪漫主义 · 无词歌","artistId":129782,"portrait":"https://p1.music.126.net/EdUCJosyuHBb44wXwbkwSA==/109951165867913589.jpg"},
      ];

      // Editor picks: each entry was verified to actually stream before shipping.
      const CURATED = [
        {"id":408943086,"name":"肖邦夜曲 Op.9 No.2","artist":"Pianist-付","album":"Pianist-fu 2016","cover":"https://p2.music.126.net/-xDGAZZ1BST6rA47Rp5o4g==/17940731230511042.jpg","duration":241855,"fee":0,"composer":"肖邦"},
        {"id":1826415229,"name":"肖邦 幻想即兴曲","artist":"离羽墨","album":"肖邦经典钢琴曲集","cover":"https://p2.music.126.net/wCFCL5yPfFrEooGTOeemCg==/109951165793954723.jpg","duration":340070,"fee":8,"composer":"肖邦"},
        {"id":1920933014,"name":"肖邦 雨滴前奏曲 降D大调 No.15","artist":"Wendy Anderson","album":"肖邦前奏曲","cover":"https://p2.music.126.net/1TC1Y6cmU5oKxAUs-9WUUQ==/109951167057594893.jpg","duration":277990,"fee":8,"composer":"肖邦"},
        {"id":419485721,"name":"肖邦：小狗圆舞曲","artist":"中国交响乐团","album":"2004-2007 演奏实况合集","cover":"https://p2.music.126.net/bjjVyia5vifoAdI4TTnnTQ==/1407374895708851.jpg","duration":114000,"fee":0,"composer":"肖邦"},
        {"id":2134551431,"name":"肖邦革命练习曲（Op.10 No.12）","artist":"田碧玉","album":"肖邦练习曲 肖邦革命练习曲 黑键练习曲 沉浸无损肖邦钢琴曲","cover":"https://p2.music.126.net/L6sM5KWBdqVtQGfBupn0wA==/109951169403589549.jpg","duration":130754,"fee":8,"composer":"肖邦"},
        {"id":1987203431,"name":"肖邦︰离别练习曲","artist":"nengcd","album":"钢琴曲纯音乐经典","cover":"http://p2.music.126.net/HQHo5UfnUDGzI1ZKFriy4g==/109951167610997522.jpg","duration":182209,"fee":8,"composer":"肖邦"},
        {"id":1349806268,"name":"德彪西-月光（Clair de Lune）","artist":"ShJie__苦茶世界","album":"巴洛克和印象派的碰撞-古典钢琴","cover":"https://p2.music.126.net/aJK6Vu7meW5LlZeS8UVtqg==/109951163901746210.jpg","duration":297801,"fee":0,"composer":"德彪西"},
        {"id":1948428533,"name":"德彪西：阿拉伯风格曲","artist":"Wendy Anderson","album":"德彪西钢琴曲集","cover":"http://p1.music.126.net/HTAWPbBUn1GYXOIajB0fEg==/109951167434598382.jpg","duration":280000,"fee":8,"composer":"德彪西"},
        {"id":3316531583,"name":"萨蒂--裸体歌舞 第一号","artist":"拿弓子的波塞东","album":"波塞东的音乐时间 | 古典篇","cover":"https://p2.music.126.net/DS_mcHDBSYHqvsz7cdb4Kw==/109951172259875029.jpg","duration":158556,"fee":0,"composer":"萨蒂"},
        {"id":2725914438,"name":"贝多芬 月光奏鸣曲 第一乐章","artist":"唐云歌","album":"古典音乐钢琴曲 世界古典钢琴名曲 古典慢生活","cover":"https://p2.music.126.net/gjPiJnEq5rEVQ2vQlWnWAA==/109951171462206524.jpg","duration":359088,"fee":8,"composer":"贝多芬"},
        {"id":1901862318,"name":"贝多芬 致爱丽丝","artist":"Wendy Anderson","album":"贝多芬钢琴曲","cover":"https://p2.music.126.net/Us6JFtW0mwWYiGR6xiQhmg==/109951166708932906.jpg","duration":185000,"fee":8,"composer":"贝多芬"},
        {"id":1853542075,"name":"巴赫：十二平均律 C大调前奏曲 No.1","artist":"纳兰慧心","album":"巴赫-十二平均律","cover":"https://p2.music.126.net/Z6vYahRDSpR3sxoxJsgT7Q==/109951166090138703.jpg","duration":137511,"fee":8,"composer":"巴赫"},
        {"id":1881612258,"name":"巴赫哥德堡变奏曲～咏叹调","artist":"杨曦婷","album":"治愈系列古典钢琴音乐","cover":"http://p2.music.126.net/_Ai97tlr4UoM_08lqA3bHQ==/109951166450946093.jpg","duration":165696,"fee":0,"composer":"巴赫"},
        {"id":1910899366,"name":"莫扎特 土耳其进行曲","artist":"Wendy Anderson","album":"莫扎特钢琴曲","cover":"http://p2.music.126.net/_kc8849_6YneOx3XlgA6iQ==/109951166918355841.jpg","duration":230000,"fee":8,"composer":"莫扎特"},
        {"id":1910899399,"name":"莫扎特 小星星变奏曲","artist":"Wendy Anderson","album":"莫扎特钢琴曲","cover":"http://p2.music.126.net/_kc8849_6YneOx3XlgA6iQ==/109951166918355841.jpg","duration":574451,"fee":8,"composer":"莫扎特"},
        {"id":1981569270,"name":"李斯特 S 541 第三首 愛之夢","artist":"夏若菲","album":"寶寶床邊音樂 幫助入眠的搖籃曲 睡眠放鬆輕聽","cover":"http://p2.music.126.net/VrZ_iZH7eXa42VO2lnZxxg==/109951167879434242.jpg","duration":259125,"fee":8,"composer":"李斯特"},
        {"id":1864274611,"name":"李斯特：钟（帕格尼尼练习曲S.141 No.3）","artist":"纳兰慧心","album":"古典音乐-李斯特钢琴曲","cover":"http://p1.music.126.net/VNTEVffd9dJijnJmMULrfQ==/109951166131469393.jpg","duration":264089,"fee":8,"composer":"李斯特"},
        {"id":569194613,"name":"Kinderszenen, Op. 15: VII. Träumerei","artist":"Robert Schumann / Vladimir Horowitz","album":"Robert Schumann: Cortot, Horowitz, Backhaus","cover":"http://p1.music.126.net/B6QS353EKWLjffrNoCiMXQ==/109951165393959755.jpg","duration":166840,"fee":8,"composer":"舒曼"},
        {"id":114670,"name":"拉赫玛尼诺夫 帕格尼尼主题狂想曲第18变奏","artist":"郎朗","album":"The Best & Rarities","cover":"http://p1.music.126.net/xK887lhrem11-JyATCtWJA==/109951163890328509.jpg","duration":168613,"fee":8,"composer":"拉赫玛尼诺夫"},
        {"id":2704177169,"name":"柴可夫斯基 四季 六月 船歌","artist":"安静轻音","album":"温柔如水的古典音乐钢琴曲","cover":"http://p1.music.126.net/1FwWpxxqs9tPxCrdiXqbiw==/109951170976935564.jpg","duration":307739,"fee":8,"composer":"柴可夫斯基"},
        {"id":2137389210,"name":"门德尔松无词歌 春之歌 Op.62 No.6","artist":"陈爱琳","album":"门德尔松无词歌 浪漫古典音乐钢琴曲 世界名曲轻音乐","cover":"http://p1.music.126.net/Hd2h43Nq08FfHFe-UOGuhA==/109951169426601236.jpg","duration":143862,"fee":8,"composer":"门德尔松"},
      ];

      const SEARCH_LIMIT = 30;
      const STORE_KEY = 'dsh-piano-room/v1';

      /* ------------------------------------------------------------ i18n */

      const STRINGS = {
        zh: {
          title: '古典钢琴厅',
          tagline: 'CLASSICAL PIANO',
          panelTitle: '古典钢琴厅',
          searchPlaceholder: '搜索曲目或作曲家',
          searchAria: '搜索古典钢琴曲',
          clear: '清除',
          home: '返回首页',
          composers: '热门作曲家',
          composersHint: '点击查看作品',
          ranking: '单曲排行',
          rankingHint: '本机播放次数',
          favorites: '我的收藏',
          favoritesHint: '点 ♡ 收藏',
          curated: '编辑精选',
          results: '搜索结果',
          resultCount: '{n} 首',
          searching: '正在搜索…',
          noResults: '没有找到相关曲目，换个关键词试试',
          searchFailed: '搜索失败，请稍后再试',
          throttled: '接口请求有点频繁，等几秒再试',
          retry: '重试',
          emptyFavorites: '还没有收藏。播放时点一下 ♡，就会留在这里。',
          emptyRanking: '先听几首，这里会记住你的播放次数。',
          plays: '{n} 次',
          nowPlaying: '正在播放',
          upNext: '接下来',
          queue: '播放队列',
          queueEmpty: '队列是空的',
          play: '播放',
          pause: '暂停',
          prev: '上一首',
          next: '下一首',
          shuffle: '随机播放',
          repeatAll: '列表循环',
          repeatOne: '单曲循环',
          volume: '音量',
          mute: '静音',
          unmute: '取消静音',
          favorite: '收藏',
          unfavorite: '取消收藏',
          vip: '会员',
          streamFailed: '这首暂时无法播放，正在跳过',
          allFailed: '这些曲目暂时都无法播放，换一首试试',
          loading: '载入中…',
          source: '音源：网易云音乐公开接口 · 仅供个人欣赏',
          works: '作品',
          back: '返回',
          remove: '从队列移除',
          close: '关闭',
          clickToPlay: '点击播放',
          openWorkspace: '打开完整工作区',
          noTrack: '选一首开始',
          noTrackHint: '从名曲榜或作曲家开始，音乐会一直播下去。',
          composerWorks: '作品列表',
          retryStream: '重新播放',
          vipOnly: '会员曲目，这里暂时播不了，换一首吧',
          playAll: '播放全部',
          clearQueue: '清空队列',
          vipTitle: '这首要会员',
          vipNote: '网易云的会员曲不对外开放音频，登录也拿不到。可以试试别的版本，或去官方播放。',
          findFree: '找一个能播的版本',
          freeFound: '换成了同曲的可播版本',
          freeNone: '没找到可播的版本',
          openNetease: '在网易云打开',
          openQQ: '在 QQ 音乐搜',
          seconds: '{n} 秒',
          shortcutHint: '空格 播放/暂停',
          refresh: '强制刷新页面（Ctrl+R）',
          updateAvailable: '有新版本，点击刷新',
        },
        en: {
          title: 'Piano Salon',
          tagline: 'CLASSICAL PIANO',
          panelTitle: 'Piano Salon',
          searchPlaceholder: 'Search pieces or composers',
          searchAria: 'Search classical piano music',
          clear: 'Clear',
          home: 'Back to home',
          composers: 'Popular composers',
          composersHint: 'Tap for their works',
          ranking: 'Play ranking',
          rankingHint: 'Plays on this device',
          favorites: 'Favorites',
          favoritesHint: 'Tap ♡ to keep',
          curated: 'Editor picks',
          results: 'Results',
          resultCount: '{n} tracks',
          searching: 'Searching…',
          noResults: 'Nothing found — try another keyword',
          searchFailed: 'Search failed, please retry',
          throttled: 'The upstream API is rate limiting — retry in a moment',
          retry: 'Retry',
          emptyFavorites: 'No favorites yet. Tap ♡ while listening to keep one here.',
          emptyRanking: 'Play a few pieces and this list remembers how often.',
          plays: '{n} plays',
          nowPlaying: 'Now playing',
          upNext: 'Up next',
          queue: 'Queue',
          queueEmpty: 'Nothing queued',
          play: 'Play',
          pause: 'Pause',
          prev: 'Previous',
          next: 'Next',
          shuffle: 'Shuffle',
          repeatAll: 'Repeat queue',
          repeatOne: 'Repeat one',
          volume: 'Volume',
          mute: 'Mute',
          unmute: 'Unmute',
          favorite: 'Favorite',
          unfavorite: 'Remove favorite',
          vip: 'VIP',
          streamFailed: 'That track cannot stream — skipping',
          allFailed: 'These tracks cannot stream right now — try another',
          loading: 'Loading…',
          source: 'Audio: NetEase public API · personal listening only',
          works: 'works',
          back: 'Back',
          remove: 'Remove from queue',
          close: 'Close',
          clickToPlay: 'Play',
          openWorkspace: 'Open full workspace',
          noTrack: 'Pick something',
          noTrackHint: 'Start from the ranking or a composer — the music keeps going.',
          composerWorks: 'Repertoire',
          retryStream: 'Play again',
          vipOnly: 'Members-only track — pick another one',
          playAll: 'Play all',
          clearQueue: 'Clear queue',
          vipTitle: 'This one needs a membership',
          vipNote: 'NetEase keeps member-only audio behind its own app. Try another rendition, or listen in the official player.',
          findFree: 'Find a playable version',
          freeFound: 'Switched to a playable rendition',
          freeNone: 'No playable version found',
          openNetease: 'Open on NetEase',
          openQQ: 'Search QQ Music',
          seconds: '{n}s',
          shortcutHint: 'Space to play / pause',
          refresh: 'Force reload (Ctrl+R)',
          updateAvailable: 'New version — click to reload',
        },
      };

      function translate(lang, key, vars) {
        const table = STRINGS[lang] || STRINGS.zh;
        let text = table[key] != null ? table[key] : STRINGS.zh[key] != null ? STRINGS.zh[key] : key;
        if (vars) {
          for (const name of Object.keys(vars)) text = text.split('{' + name + '}').join(String(vars[name]));
        }
        return text;
      }

      function readLang(ctx) {
        try {
          const service = ctx.get('locale');
          if (!service || typeof service.getLocale !== 'function') return 'zh';
          const snapshot = service.getLocale() || {};
          const code = String(snapshot.locale || snapshot.language || '').toLowerCase();
          return code.indexOf('en') === 0 ? 'en' : 'zh';
        } catch (error) {
          return 'zh';
        }
      }

      function useLang(ctx) {
        const [lang, setLang] = useState(() => readLang(ctx));
        useEffect(() => {
          let service;
          try {
            service = ctx.get('locale');
          } catch (error) {
            service = null;
          }
          if (!service || typeof service.subscribe !== 'function') return undefined;
          const unsubscribe = service.subscribe(() => setLang(readLang(ctx)));
          return typeof unsubscribe === 'function' ? unsubscribe : undefined;
        }, []);
        uiLang = lang;
        return lang;
      }

      /* -------------------------------------------------------- playback */

      const PLAY_MODES = ['list', 'single', 'shuffle'];

      /* The store lives outside React, so notices raised from playback need the
         language the panel is currently rendering in. useLang keeps it fresh. */
      let uiLang = 'zh';

      function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
      }

      function readPersisted() {
        try {
          const raw = window.localStorage.getItem(STORE_KEY);
          if (!raw) return null;
          const parsed = JSON.parse(raw);
          return parsed && typeof parsed === 'object' ? parsed : null;
        } catch (error) {
          return null;
        }
      }

      const persisted = readPersisted() || {};

      const state = {
        queue: [],
        index: -1,
        playing: false,
        loading: false,
        time: 0,
        duration: 0,
        volume: typeof persisted.volume === 'number' ? clamp(persisted.volume, 0, 1) : 0.8,
        muted: false,
        mode: PLAY_MODES.indexOf(persisted.mode) >= 0 ? persisted.mode : 'list',
        favorites: new Map(),
        plays: {},
        error: '',
        notice: '',
      };

      if (Array.isArray(persisted.favorites)) {
        for (const track of persisted.favorites) {
          if (track && track.id) state.favorites.set(String(track.id), track);
        }
      }
      if (persisted.plays && typeof persisted.plays === 'object') {
        state.plays = persisted.plays;
      }
      // Restore the last queue so a reload does not lose what was playing. It
      // comes back paused: browsers block autoplay before a user gesture.
      if (Array.isArray(persisted.queue) && persisted.queue.length) {
        const restored = persisted.queue.filter((item) => item && item.id != null).map((item) => ({
          id: item.id,
          name: item.name || '',
          artist: item.artist || '',
          album: item.album || '',
          cover: item.cover || '',
          duration: item.duration || 0,
          composer: item.composer || '',
          fee: item.fee || 0,
        }));
        if (restored.length) {
          state.queue = restored;
          state.index = clamp(Number(persisted.index) || 0, 0, restored.length - 1);
        }
      }

      const listeners = new Set();

      function emit() {
        for (const listener of Array.from(listeners)) {
          try {
            listener();
          } catch (error) {
            /* a broken subscriber must not stop playback */
          }
        }
      }

      function snapshot() {
        return {
          queue: state.queue,
          index: state.index,
          track: state.queue[state.index] || null,
          playing: state.playing,
          loading: state.loading,
          time: state.time,
          duration: state.duration,
          volume: state.volume,
          muted: state.muted,
          mode: state.mode,
          favorites: state.favorites,
          plays: state.plays,
          error: state.error,
          notice: state.notice,
        };
      }

      let audio = null;
      let loadToken = 0;
      let failStreak = 0;
      let noticeTimer = 0;

      function ensureAudio() {
        if (audio) return audio;
        if (typeof window.Audio !== 'function') return null;
        audio = new window.Audio();
        audio.preload = 'auto';
        audio.volume = state.volume;
        audio.addEventListener('timeupdate', () => {
          state.time = audio.currentTime || 0;
          emit();
        });
        audio.addEventListener('durationchange', () => {
          if (isFinite(audio.duration) && audio.duration > 0) state.duration = audio.duration;
          emit();
        });
        audio.addEventListener('loadedmetadata', () => {
          if (isFinite(audio.duration) && audio.duration > 0) state.duration = audio.duration;
          state.loading = false;
          emit();
        });
        audio.addEventListener('play', () => {
          state.playing = true;
          emit();
        });
        audio.addEventListener('pause', () => {
          state.playing = false;
          emit();
        });
        audio.addEventListener('playing', () => {
          state.playing = true;
          state.loading = false;
          state.error = '';
          failStreak = 0;
          emit();
        });
        audio.addEventListener('waiting', () => {
          state.loading = true;
          emit();
        });
        audio.addEventListener('ended', () => {
          advance(true);
        });
        audio.addEventListener('error', () => {
          handleStreamError();
        });
        return audio;
      }

      function notify(message) {
        state.notice = message;
        emit();
        if (noticeTimer) window.clearTimeout(noticeTimer);
        noticeTimer = window.setTimeout(() => {
          state.notice = '';
          emit();
        }, 3200);
      }

      function refreshPage() {
        try {
          window.location.reload();
        } catch (error) {
          /* nothing sensible to do if the shell blocks it */
        }
      }

      function handleStreamError() {
        state.loading = false;
        state.playing = false;
        const track = state.queue[state.index];
        if (track && track.fee === 1) {
          state.error = 'vip';
          notify(translate(uiLang, 'vipOnly'));
          emit();
          return;
        }
        state.error = failStreak >= 2 ? 'all_failed' : 'stream_failed';
        emit();
        if (failStreak >= 2) return;
        failStreak += 1;
        const token = loadToken;
        window.setTimeout(() => {
          if (token !== loadToken) return;
          if (state.queue.length > 1) advance(true);
        }, 1400);
      }

      function persist() {
        try {
          window.localStorage.setItem(
            STORE_KEY,
            JSON.stringify({
              volume: state.volume,
              mode: state.mode,
              favorites: Array.from(state.favorites.values()),
              plays: state.plays,
              queue: state.queue.slice(0, 60).map(slim),
              index: state.index,
            }),
          );
        } catch (error) {
          /* storage may be full or disabled */
        }
      }

      function trackKey(track) {
        return track && track.id != null ? String(track.id) : '';
      }

      function slim(track) {
        return {
          id: track.id,
          name: track.name,
          artist: track.artist || '',
          album: track.album || '',
          cover: track.cover || '',
          duration: track.duration || 0,
          composer: track.composer || '',
          fee: track.fee || 0,
        };
      }

      function recordPlay(track) {
        const key = trackKey(track);
        if (!key) return;
        const previous = state.plays[key];
        const next = Object.assign({}, state.plays);
        next[key] = {
          count: (previous && previous.count ? previous.count : 0) + 1,
          last: Date.now(),
          track: slim(track),
        };
        const keys = Object.keys(next);
        if (keys.length > 240) {
          keys
            .sort((a, b) => (next[a].last || 0) - (next[b].last || 0))
            .slice(0, keys.length - 200)
            .forEach((old) => delete next[old]);
        }
        state.plays = next;
        persist();
      }

      function syncMediaSession(track) {
        if (!track || !('mediaSession' in navigator)) return;
        try {
          const artwork = track.cover
            ? [
                { src: track.cover, sizes: '300x300', type: 'image/jpeg' },
                { src: track.cover, sizes: '96x96', type: 'image/jpeg' },
              ]
            : [];
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: track.name || '',
            artist: track.artist || track.composer || '',
            album: track.album || 'Piano Salon',
            artwork,
          });
        } catch (error) {
          /* media session is a nicety */
        }
      }

      function bindMediaHandlers() {
        if (!('mediaSession' in navigator)) return;
        try {
          navigator.mediaSession.setActionHandler('play', () => actions.toggle());
          navigator.mediaSession.setActionHandler('pause', () => actions.toggle());
          navigator.mediaSession.setActionHandler('previoustrack', () => actions.prev());
          navigator.mediaSession.setActionHandler('nexttrack', () => actions.next());
        } catch (error) {
          /* unsupported action */
        }
      }

      function startCurrent() {
        const track = state.queue[state.index];
        if (!track) return;
        if (track.fee === 1) {
          // NetEase answers members-only ids with a 404 page. Letting that fall
          // into the stream-error path would auto-advance into an unrelated song,
          // so stop here and say why.
          if (audio && !audio.paused) audio.pause();
          state.loading = false;
          state.playing = false;
          state.error = 'vip';
          notify(translate(uiLang, 'vipOnly'));
          emit();
          return;
        }
        const element = ensureAudio();
        if (!element) {
          notify('浏览器不支持音频播放');
          return;
        }
        loadToken += 1;
        state.error = '';
        state.loading = true;
        state.time = 0;
        state.duration = track.duration ? track.duration / 1000 : 0;
        element.src = '/piano-room/audio?id=' + encodeURIComponent(track.id) + '&t=' + Date.now();
        element.volume = state.volume;
        element.muted = state.muted;
        const promise = element.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {
            state.loading = false;
            state.playing = false;
            emit();
          });
        }
        recordPlay(track);
        syncMediaSession(track);
        emit();
      }

      function pickShuffleIndex() {
        const total = state.queue.length;
        if (total <= 1) return state.index;
        let next = state.index;
        let guard = 0;
        while (next === state.index && guard < 40) {
          next = Math.floor(Math.random() * total);
          guard += 1;
        }
        return next;
      }

      function advance(fromEnd) {
        if (!state.queue.length) return;
        if (state.mode === 'single' && fromEnd) {
          const element = ensureAudio();
          if (element) {
            element.currentTime = 0;
            const promise = element.play();
            if (promise && promise.catch) promise.catch(() => {});
          }
          return;
        }
        if (state.mode === 'shuffle') {
          state.index = pickShuffleIndex();
        } else {
          state.index = (state.index + 1) % state.queue.length;
        }
        startCurrent();
      }

      const actions = {
        playQueue(tracks, index) {
          if (!Array.isArray(tracks) || !tracks.length) return;
          state.queue = tracks.slice();
          state.index = clamp(index || 0, 0, tracks.length - 1);
          state.playing = false;
          failStreak = 0;
          startCurrent();
        },
        toggleTrack(track, context) {
          const list = Array.isArray(context) && context.length ? context : [track];
          const at = list.findIndex((item) => trackKey(item) === trackKey(track));
          if (trackKey(state.queue[state.index]) === trackKey(track)) {
            actions.toggle();
            return;
          }
          actions.playQueue(list, at < 0 ? 0 : at);
        },
        toggle() {
          const element = ensureAudio();
          if (!element) return;
          if (!state.queue.length) return;
          if (!element.src) {
            startCurrent();
            return;
          }
          if (element.paused) {
            const promise = element.play();
            if (promise && promise.catch) promise.catch(() => {});
          } else {
            element.pause();
          }
        },
        next() {
          if (state.mode === 'single') {
            actions.nextInList();
            return;
          }
          advance(false);
        },
        nextInList() {
          if (!state.queue.length) return;
          state.index = (state.index + 1) % state.queue.length;
          startCurrent();
        },
        prev() {
          if (!state.queue.length) return;
          const element = ensureAudio();
          if (element && element.currentTime > 3) {
            element.currentTime = 0;
            return;
          }
          state.index = (state.index - 1 + state.queue.length) % state.queue.length;
          startCurrent();
        },
        jumpTo(index) {
          if (index < 0 || index >= state.queue.length) return;
          state.index = index;
          startCurrent();
        },
        async findFreeVersion() {
          const track = state.queue[state.index];
          if (!track) return;
          const query = String(track.name || '')
            .replace(/[（(].*?[)）]/g, ' ')
            .split(/[:：\-–—]/)[0]
            .replace(/\s+/g, ' ')
            .trim();
          if (!query) return;
          state.loading = true;
          notify(translate(uiLang, 'searching'));
          emit();
          try {
            const response = await fetch('/piano-room/search?q=' + encodeURIComponent(query) + '&limit=20', {
              headers: { accept: 'application/json' },
            });
            if (!response.ok) throw new Error('search ' + response.status);
            const payload = await response.json();
            const found = (payload.songs || []).filter(
              (item) => item && item.id !== track.id && item.fee !== 1 && item.cover,
            );
            if (!found.length) {
              state.loading = false;
              notify(translate(uiLang, 'freeNone'));
              emit();
              return;
            }
            const pick = found[0];
            state.queue[state.index] = Object.assign({}, track, {
              id: pick.id,
              name: pick.name,
              artist: pick.artist,
              album: pick.album,
              cover: pick.cover,
              duration: pick.duration,
              fee: pick.fee,
            });
            state.loading = false;
            startCurrent();
            notify(translate(uiLang, 'freeFound'));
          } catch (error) {
            state.loading = false;
            notify(translate(uiLang, 'searchFailed'));
            emit();
          }
        },
        openNetease() {
          const track = state.queue[state.index];
          if (!track) return;
          const url = 'https://music.163.com/song?id=' + encodeURIComponent(String(track.id));
          try {
            window.open(url, '_blank', 'noopener,noreferrer');
          } catch (error) {
            /* popup blocked inside the shell; nothing to do */
          }
        },
        searchQQ() {
          const track = state.queue[state.index];
          if (!track) return;
          const query = String(track.name || '').replace(/[（(].*?[)）]/g, ' ').trim();
          const url = 'https://y.qq.com/n/ryqq/search?w=' + encodeURIComponent(query);
          try {
            window.open(url, '_blank', 'noopener,noreferrer');
          } catch (error) {
            /* ignore */
          }
        },
        seek(seconds) {
          const element = ensureAudio();
          if (!element) return;
          const total = state.duration || 0;
          element.currentTime = clamp(seconds, 0, total || element.duration || 0);
          state.time = element.currentTime;
          emit();
        },
        setVolume(value) {
          state.volume = clamp(value, 0, 1);
          state.muted = state.volume === 0 ? state.muted : false;
          const element = ensureAudio();
          if (element) {
            element.volume = state.volume;
            element.muted = false;
          }
          persist();
          emit();
        },
        toggleMute() {
          state.muted = !state.muted;
          const element = ensureAudio();
          if (element) element.muted = state.muted;
          emit();
        },
        cycleMode() {
          const at = PLAY_MODES.indexOf(state.mode);
          state.mode = PLAY_MODES[(at + 1) % PLAY_MODES.length];
          persist();
          emit();
        },
        setMode(mode) {
          if (PLAY_MODES.indexOf(mode) < 0) return;
          state.mode = mode;
          persist();
          emit();
        },
        toggleFavorite(track) {
          const key = trackKey(track);
          if (!key) return;
          const next = new Map(state.favorites);
          if (next.has(key)) next.delete(key);
          else next.set(key, slim(track));
          state.favorites = next;
          persist();
          emit();
        },
        clearQueue() {
          const element = ensureAudio();
          if (element) {
            element.pause();
            element.removeAttribute('src');
            element.load();
          }
          state.queue = [];
          state.index = -1;
          state.playing = false;
          state.time = 0;
          state.duration = 0;
          emit();
        },
        removeAt(index) {
          if (index < 0 || index >= state.queue.length) return;
          const wasCurrent = index === state.index;
          state.queue = state.queue.filter((item, at) => at !== index);
          if (!state.queue.length) {
            actions.clearQueue();
            return;
          }
          if (index < state.index) state.index -= 1;
          else if (wasCurrent) state.index = Math.min(state.index, state.queue.length - 1);
          if (wasCurrent) startCurrent();
          else emit();
        },
      };

      function usePlayer() {
        const [snap, setSnap] = useState(snapshot);
        useEffect(() => {
          const listener = () => setSnap(snapshot());
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        }, []);
        return snap;
      }

      /* ------------------------------------------------------- data fetch */

      const searchCache = new Map();
      const composerCache = new Map();

      async function fetchJson(url) {
        const response = await fetch(url, { headers: { accept: 'application/json' } });
        let payload = null;
        try {
          payload = await response.json();
        } catch (error) {
          throw new Error('bad_response');
        }
        if (!response.ok || !payload || payload.ok === false) {
          const reason = (payload && payload.error) || 'http_' + response.status;
          throw new Error(reason);
        }
        return payload;
      }

      function useSearch(query) {
        const [result, setResult] = useState({ status: 'idle', songs: [], error: '' });
        const [reloadToken, setReloadToken] = useState(0);

        useEffect(() => {
          const trimmed = String(query || '').trim();
          if (!trimmed) {
            setResult({ status: 'idle', songs: [], error: '' });
            return undefined;
          }
          const cached = searchCache.get(trimmed);
          if (cached) {
            setResult({ status: 'ready', songs: cached, error: '' });
            return undefined;
          }
          let cancelled = false;
          setResult({ status: 'loading', songs: [], error: '' });
          const timer = window.setTimeout(() => {
            fetchJson('/piano-room/search?q=' + encodeURIComponent(trimmed) + '&limit=' + SEARCH_LIMIT)
              .then((payload) => {
                if (cancelled) return;
                const songs = Array.isArray(payload.songs) ? payload.songs : [];
                searchCache.set(trimmed, songs);
                setResult({ status: 'ready', songs, error: '' });
              })
              .catch((error) => {
                if (cancelled) return;
                setResult({ status: 'error', songs: [], error: String(error.message || error) });
              });
          }, 320);
          return () => {
            cancelled = true;
            window.clearTimeout(timer);
          };
        }, [query, reloadToken]);

        const retry = useCallback(() => setReloadToken((value) => value + 1), []);
        return [result, retry];
      }

      function useComposerWorks(composer) {
        const [result, setResult] = useState({ status: 'idle', songs: [] });
        useEffect(() => {
          if (!composer || !composer.artistId) {
            setResult({ status: 'idle', songs: [] });
            return undefined;
          }
          const cached = composerCache.get(composer.artistId);
          if (cached) {
            setResult({ status: 'ready', songs: cached });
            return undefined;
          }
          let cancelled = false;
          setResult({ status: 'loading', songs: [] });
          fetchJson('/piano-room/composer?id=' + composer.artistId + '&limit=30')
            .then((payload) => {
              if (cancelled) return;
              const songs = Array.isArray(payload.songs) ? payload.songs : [];
              composerCache.set(composer.artistId, songs);
              setResult({ status: 'ready', songs });
            })
            .catch(() => {
              if (!cancelled) setResult({ status: 'error', songs: [] });
            });
          return () => {
            cancelled = true;
          };
        }, [composer]);
        return result;
      }

      /* ------------------------------------------------------------ icons */

      function svg(props, children) {
        return h(
          'svg',
          {
            viewBox: '0 0 24 24',
            width: props.size || 16,
            height: props.size || 16,
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: props.strokeWidth || 1.7,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': 'true',
            style: props.style,
          },
          children,
        );
      }

      const Icon = {
        search: (p) => svg(p, [h('circle', { key: 1, cx: 11, cy: 11, r: 6.4 }), h('path', { key: 2, d: 'M15.8 15.8 20 20' })]),
        play: (p) => h('svg', { viewBox: '0 0 24 24', width: p.size || 16, height: p.size || 16, 'aria-hidden': 'true', style: p.style }, h('path', { d: 'M8 4.8v14.4c0 .8.9 1.3 1.6.9l11-7.2c.6-.4.6-1.4 0-1.8l-11-7.2c-.7-.4-1.6.1-1.6.9Z', fill: 'currentColor' })),
        pause: (p) => h('svg', { viewBox: '0 0 24 24', width: p.size || 16, height: p.size || 16, 'aria-hidden': 'true', style: p.style }, [h('rect', { key: 1, x: 7, y: 5, width: 3.6, height: 14, rx: 1.2, fill: 'currentColor' }), h('rect', { key: 2, x: 13.4, y: 5, width: 3.6, height: 14, rx: 1.2, fill: 'currentColor' })]),
        prev: (p) => svg(p, [h('path', { key: 1, d: 'M18.5 5.6v12.8L9 12l9.5-6.4Z', fill: 'currentColor', stroke: 'none' }), h('path', { key: 2, d: 'M6 5.4v13.2' })]),
        next: (p) => svg(p, [h('path', { key: 1, d: 'M5.5 5.6v12.8L15 12 5.5 5.6Z', fill: 'currentColor', stroke: 'none' }), h('path', { key: 2, d: 'M18 5.4v13.2' })]),
        shuffle: (p) => svg(p, [
          h('path', { key: 1, d: 'M16.5 4.5 20 8l-3.5 3.5' }),
          h('path', { key: 2, d: 'M4 8h3.2c1.3 0 2.4.7 3.1 1.8l3.4 4.4c.7 1.1 1.8 1.8 3.1 1.8H20' }),
          h('path', { key: 3, d: 'M16.5 12.5 20 16l-3.5 3.5' }),
          h('path', { key: 4, d: 'M4 16h3.2c1.3 0 2.4-.7 3.1-1.8l.6-.8' }),
        ]),
        repeat: (p) => svg(p, [
          h('path', { key: 1, d: 'M17 4.5 20 7.5l-3 3' }),
          h('path', { key: 2, d: 'M20 7.5H7.5A3.5 3.5 0 0 0 4 11v1' }),
          h('path', { key: 3, d: 'M7 19.5 4 16.5l3-3' }),
          h('path', { key: 4, d: 'M4 16.5h12.5A3.5 3.5 0 0 0 20 13v-1' }),
        ]),
        repeatOne: (p) => svg(p, [
          h('path', { key: 1, d: 'M17 4.5 20 7.5l-3 3' }),
          h('path', { key: 2, d: 'M20 7.5H7.5A3.5 3.5 0 0 0 4 11v1' }),
          h('path', { key: 3, d: 'M7 19.5 4 16.5l3-3' }),
          h('path', { key: 4, d: 'M4 16.5h12.5A3.5 3.5 0 0 0 20 13v-1' }),
          h('path', { key: 5, d: 'M12 9.4v5.2M11 9.8l1-.4' }),
        ]),
        heart: (p) => h('svg', {
          viewBox: '0 0 24 24', width: p.size || 16, height: p.size || 16, 'aria-hidden': 'true', style: p.style,
          fill: p.filled ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        }, h('path', { d: 'M12 20s-7.4-4.6-7.4-9.6A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.4 2.8C19.4 15.4 12 20 12 20Z' })),
        volume: (p) => svg(p, [
          h('path', { key: 1, d: 'M4.5 9.5v5h3l4 3.2V6.3l-4 3.2h-3Z', fill: 'currentColor', stroke: 'none' }),
          h('path', { key: 2, d: 'M15 9.2a4 4 0 0 1 0 5.6' }),
          h('path', { key: 3, d: 'M17.6 6.8a7.4 7.4 0 0 1 0 10.4' }),
        ]),
        mute: (p) => svg(p, [
          h('path', { key: 1, d: 'M4.5 9.5v5h3l4 3.2V6.3l-4 3.2h-3Z', fill: 'currentColor', stroke: 'none' }),
          h('path', { key: 2, d: 'M16 9.5l5 5M21 9.5l-5 5' }),
        ]),
        queue: (p) => svg(p, [
          h('path', { key: 1, d: 'M4 6.5h11M4 11.5h11M4 16.5h7' }),
          h('path', { key: 2, d: 'M18.5 9.5v7.2' }),
          h('circle', { key: 3, cx: 17, cy: 17.4, r: 1.6, fill: 'currentColor', stroke: 'none' }),
        ]),
        close: (p) => svg(p, [h('path', { key: 1, d: 'M6 6l12 12M18 6 6 18' })]),
        back: (p) => svg(p, [h('path', { key: 1, d: 'M10 6l-6 6 6 6' }), h('path', { key: 2, d: 'M4 12h13.5' })]),
        note: (p) => svg(p, [
          h('path', { key: 1, d: 'M9.5 17.5V6.2l8-1.7v11' }),
          h('circle', { key: 2, cx: 7.3, cy: 17.8, r: 2.3, fill: 'currentColor', stroke: 'none' }),
          h('circle', { key: 3, cx: 15.3, cy: 15.9, r: 2.3, fill: 'currentColor', stroke: 'none' }),
        ]),
        check: (p) => svg(p, [h('path', { key: 1, d: 'M5 12.8l4.2 4.2L19 7.4' })]),
        chevron: (p) => svg(p, [h('path', { key: 1, d: 'M9 5.5l6.5 6.5L9 18.5' })]),
        sparkle: (p) => svg(p, [
          h('path', { key: 1, d: 'M12 4.5l1.7 4.3 4.3 1.7-4.3 1.7L12 16.5l-1.7-4.3L6 10.5l4.3-1.7L12 4.5Z' }),
          h('path', { key: 2, d: 'M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z' }),
        ]),
        piano: (p) => svg(p, [
          h('rect', { key: 1, x: 3, y: 4.5, width: 18, height: 15, rx: 2.2 }),
          h('path', { key: 2, d: 'M8 4.7v8M12 4.7v8M16 4.7v8' }),
          h('rect', { key: 3, x: 6.6, y: 4.7, width: 2.2, height: 4.6, rx: 0.5, fill: 'currentColor', stroke: 'none' }),
          h('rect', { key: 4, x: 10.9, y: 4.7, width: 2.2, height: 4.6, rx: 0.5, fill: 'currentColor', stroke: 'none' }),
          h('rect', { key: 5, x: 15.2, y: 4.7, width: 2.2, height: 4.6, rx: 0.5, fill: 'currentColor', stroke: 'none' }),
        ]),
        refresh: (p) => svg(p, [
          h('path', { key: 1, d: 'M19.5 12a7.5 7.5 0 1 1-2.4-5.5' }),
          h('path', { key: 2, d: 'M19.8 4.6v4.2h-4.2' }),
        ]),
      };

      /* ----------------------------------------------------------- helpers */

      function formatTime(seconds) {
        const total = Math.max(0, Math.floor(seconds || 0));
        const minutes = Math.floor(total / 60);
        const rest = total % 60;
        return minutes + ':' + (rest < 10 ? '0' : '') + rest;
      }

      function seconds(track) {
        if (!track) return 0;
        return track.duration ? Math.round(track.duration / 1000) : 0;
      }

      function isSameTrack(a, b) {
        if (!a || !b) return false;
        return String(a.id) === String(b.id);
      }

      function buildRanking(plays, limit) {
        const rows = Object.keys(plays || {})
          .map((key) => plays[key])
          .filter((entry) => entry && entry.track && entry.track.id != null)
          .sort((a, b) => (b.count || 0) - (a.count || 0) || (b.last || 0) - (a.last || 0))
          .slice(0, limit)
          .map((entry) => Object.assign({}, entry.track, { plays: entry.count || 0 }));
        return rows;
      }

      /* ------------------------------------------------------------- cover */

      function Cover(props) {
        const [failed, setFailed] = useState(false);
        const size = props.size || 40;
        const round = props.round ? '50%' : props.radius != null ? props.radius + 'px' : '9px';
        const style = {
          width: size,
          height: size,
          borderRadius: round,
          flex: '0 0 auto',
        };
        if (!props.src || failed) {
          return h(
            'div',
            { className: 'pr-cover pr-cover-fallback', style },
            h(Icon.note, { size: Math.max(12, Math.round(size * 0.42)) }),
          );
        }
        return h('img', {
          className: 'pr-cover',
          src: props.src,
          alt: '',
          style,
          loading: 'lazy',
          decoding: 'async',
          referrerPolicy: 'no-referrer',
          onError: () => setFailed(true),
        });
      }

      /* ------------------------------------------------------- progress bar */

      function Progress(props) {
        const { value, total, onSeek, compact } = props;
        const trackRef = useRef(null);
        const [dragging, setDragging] = useState(false);
        const [draft, setDraft] = useState(0);
        const ratio = total > 0 ? clamp((dragging ? draft : value) / total, 0, 1) : 0;

        const ratioFromEvent = (event) => {
          const node = trackRef.current;
          if (!node) return 0;
          const rect = node.getBoundingClientRect();
          if (!rect.width) return 0;
          return clamp((event.clientX - rect.left) / rect.width, 0, 1);
        };

        const onPointerDown = (event) => {
          if (!total) return;
          event.preventDefault();
          const next = ratioFromEvent(event);
          setDraft(next * total);
          setDragging(true);
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch (error) {
            /* pointer capture is optional */
          }
        };

        const onPointerMove = (event) => {
          if (!dragging) return;
          setDraft(ratioFromEvent(event) * total);
        };

        const commit = (event) => {
          if (!dragging) return;
          const next = ratioFromEvent(event) * total;
          setDragging(false);
          onSeek(next);
        };

        return h(
          'div',
          {
            className: 'pr-progress' + (compact ? ' is-compact' : ''),
            ref: trackRef,
            role: 'slider',
            tabIndex: 0,
            'aria-label': 'seek',
            'aria-valuemin': 0,
            'aria-valuemax': Math.round(total || 0),
            'aria-valuenow': Math.round(value || 0),
            onPointerDown,
            onPointerMove,
            onPointerUp: commit,
            onPointerCancel: commit,
            onKeyDown: (event) => {
              if (event.key === 'ArrowRight') onSeek(clamp(value + 5, 0, total));
              else if (event.key === 'ArrowLeft') onSeek(clamp(value - 5, 0, total));
            },
          },
          h('span', { className: 'pr-progress-rail' }, h('span', { className: 'pr-progress-fill', style: { width: ratio * 100 + '%' } })),
          h('span', { className: 'pr-progress-knob', style: { left: ratio * 100 + '%' } }),
        );
      }

      /* ---------------------------------------------------------- track row */

      function Equalizer(props) {
        return h(
          'span',
          { className: 'pr-eq' + (props.active ? ' is-on' : ''), 'aria-hidden': 'true' },
          h('i', { key: 1 }),
          h('i', { key: 2 }),
          h('i', { key: 3 }),
        );
      }

      function TrackRow(props) {
        const { track, index, active, playing, onPlay, rank, plays, dense, coverSize } = props;
        const vip = track.fee === 1;
        return h(
          'div',
          {
            className:
              'pr-row' +
              (dense ? ' is-dense' : '') +
              (active ? ' is-active' : ''),
            onDoubleClick: () => onPlay(track),
          },
          rank != null
            ? h('span', { className: 'pr-rank' + (rank <= 3 ? ' is-top' : '') }, String(rank).padStart(2, '0'))
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'pr-row-cover',
              onClick: () => onPlay(track),
              'aria-label': translate(props.lang, 'play') + ' ' + track.name,
              title: translate(props.lang, 'clickToPlay'),
            },
            h(Cover, { src: track.cover, size: coverSize || 36, radius: 7 }),
            h(
              'span',
              { className: 'pr-row-cover-mask' },
              active && playing ? h(Icon.pause, { size: 13 }) : h(Icon.play, { size: 13, style: { marginLeft: '1px' } }),
            ),
          ),
          h(
            'button',
            { type: 'button', className: 'pr-row-main', onClick: () => onPlay(track) },
            h('span', { className: 'pr-row-title', title: track.name }, track.name),
            h(
              'span',
              { className: 'pr-row-sub' },
              h('span', { className: 'pr-row-artist' }, track.artist || track.composer || ''),
              plays ? h('span', { className: 'pr-dot' }, '·') : null,
              plays ? h('span', null, translate(props.lang, 'plays', { n: plays })) : null,
            ),
          ),
          vip ? h('span', { className: 'pr-badge' }, 'VIP') : null,
          active && playing ? h(Equalizer, { active: true }) : h('span', { className: 'pr-row-dur' }, formatTime(seconds(track))),
        );
      }

      /* --------------------------------------------------------- composer card */

      function ComposerCard(props) {
        const { composer, onOpen, lang } = props;
        const [failed, setFailed] = useState(false);
        return h(
          'button',
          { type: 'button', className: 'pr-composer', onClick: () => onOpen(composer), title: composer.tagline },
          composer.portrait && !failed
            ? h('img', {
                className: 'pr-portrait',
                src: composer.portrait,
                alt: '',
                loading: 'lazy',
                referrerPolicy: 'no-referrer',
                onError: () => setFailed(true),
              })
            : h('span', { className: 'pr-portrait pr-portrait-fallback' }, composer.name.slice(0, 1)),
          h('span', { className: 'pr-composer-name' }, lang === 'en' ? composer.nameEn : composer.name),
          h('span', { className: 'pr-composer-tag' }, composer.tagline),
        );
      }

      /* ------------------------------------------------------------ sections */

      function SectionHead(props) {
        return h(
          'div',
          { className: 'pr-section-head' },
          h('span', { className: 'pr-section-title' }, props.title),
          props.hint ? h('span', { className: 'pr-section-hint' }, props.hint) : null,
          h('span', { className: 'pr-rule' }),
          props.action || null,
        );
      }

      function SkeletonRows(props) {
        const rows = props.rows || 5;
        return h(
          'div',
          { className: 'pr-skeleton' },
          Array.from({ length: rows }).map((_, index) =>
            h(
              'div',
              { className: 'pr-skeleton-row', key: index },
              h('span', { className: 'pr-skeleton-cover' }),
              h('span', { className: 'pr-skeleton-line', style: { width: 52 + ((index * 13) % 34) + '%' } }),
            ),
          ),
        );
      }

      function EmptyState(props) {
        return h(
          'div',
          { className: 'pr-empty' },
          h('span', { className: 'pr-empty-icon' }, h(Icon.sparkle, { size: 16 })),
          h('span', { className: 'pr-empty-text' }, props.text),
        );
      }

      /* --------------------------------------------------------------- player */

      function TransportButton(props) {
        return h(
          'button',
          {
            type: 'button',
            className: 'pr-icon-btn' + (props.active ? ' is-active' : '') + (props.big ? ' is-big' : ''),
            onClick: props.onClick,
            title: props.title,
            'aria-label': props.title,
            disabled: props.disabled,
          },
          props.children,
        );
      }

      function ModeButton(props) {
        const { mode, onClick, lang } = props;
        const map = {
          list: { icon: Icon.repeat, label: translate(lang, 'repeatAll') },
          single: { icon: Icon.repeatOne, label: translate(lang, 'repeatOne') },
          shuffle: { icon: Icon.shuffle, label: translate(lang, 'shuffle') },
        };
        const entry = map[mode] || map.list;
        return h(TransportButton, { onClick, title: entry.label, active: mode !== 'list' }, h(entry.icon, { size: 15 }));
      }

      function FavoriteButton(props) {
        const { track, favorites, onToggle, lang, size } = props;
        const active = track && favorites.has(String(track.id));
        return h(
          'button',
          {
            type: 'button',
            className: 'pr-icon-btn' + (active ? ' is-gold' : ''),
            onClick: () => track && onToggle(track),
            title: active ? translate(lang, 'unfavorite') : translate(lang, 'favorite'),
            'aria-label': active ? translate(lang, 'unfavorite') : translate(lang, 'favorite'),
            disabled: !track,
          },
          h(Icon.heart, { size: size || 15, filled: active }),
        );
      }

      function VolumeControl(props) {
        const { volume, muted, onVolume, onMute, lang, full } = props;
        if (!full) {
          return h(TransportButton, { onClick: onMute, title: muted ? translate(lang, 'unmute') : translate(lang, 'mute') }, h(muted || volume === 0 ? Icon.mute : Icon.volume, { size: 15 }));
        }
        return h(
          'div',
          { className: 'pr-volume' },
          h(TransportButton, { onClick: onMute, title: muted ? translate(lang, 'unmute') : translate(lang, 'mute') }, h(muted || volume === 0 ? Icon.mute : Icon.volume, { size: 15 })),
          h('input', {
            className: 'pr-volume-range',
            type: 'range',
            min: 0,
            max: 100,
            value: Math.round((muted ? 0 : volume) * 100),
            'aria-label': translate(lang, 'volume'),
            onChange: (event) => onVolume(Number(event.target.value) / 100),
          }),
        );
      }

      function PlayerBar(props) {
        const { snap, lang, variant, onOpenQueue } = props;
        const track = snap.track;
        const total = snap.duration || seconds(track);
        const current = Math.min(snap.time, total || snap.time);
        const compact = variant !== 'full';

        return h(
          'div',
          { className: 'pr-player' + (compact ? ' is-compact' : ' is-full') },
          h(
            'div',
            { className: 'pr-player-top' },
            h(Cover, { src: track ? track.cover : '', size: compact ? 40 : 64, radius: compact ? 8 : 12 }),
            h(
              'div',
              { className: 'pr-player-meta' },
              h('span', { className: 'pr-player-title', title: track ? track.name : '' }, track ? track.name : translate(lang, 'noTrack')),
              h(
                'span',
                { className: 'pr-player-sub' },
                track
                  ? [track.artist || track.composer || '', track.album ? h('span', { key: 'a', className: 'pr-dim' }, ' · ' + track.album) : null]
                  : translate(lang, 'noTrackHint'),
              ),
            ),
            compact
              ? h(FavoriteButton, { track, favorites: snap.favorites, onToggle: actions.toggleFavorite, lang })
              : null,
            compact
              ? h(
                  'div',
                  { className: 'pr-player-times' },
                  h('span', null, formatTime(current)),
                  h('span', { className: 'pr-dim' }, '/'),
                  h('span', null, formatTime(total)),
                )
              : null,
          ),
          h(Progress, {
            value: snap.playing || snap.time ? current : 0,
            total: total,
            onSeek: actions.seek,
            compact,
          }),
          h(
            'div',
            { className: 'pr-player-controls' },
            h(ModeButton, { mode: snap.mode, lang, onClick: actions.cycleMode }),
            h(TransportButton, { onClick: actions.prev, title: translate(lang, 'prev') }, h(Icon.prev, { size: compact ? 15 : 17 })),
            h(
              'button',
              {
                type: 'button',
                className: 'pr-play-btn' + (compact ? '' : ' is-large'),
                onClick: actions.toggle,
                'aria-label': snap.playing ? translate(lang, 'pause') : translate(lang, 'play'),
                title: snap.playing ? translate(lang, 'pause') : translate(lang, 'play'),
                disabled: !track,
              },
              snap.loading && !snap.playing
                ? h('span', { className: 'pr-spinner' })
                : snap.playing
                  ? h(Icon.pause, { size: compact ? 16 : 20 })
                  : h(Icon.play, { size: compact ? 16 : 20, style: { marginLeft: '2px' } }),
            ),
            h(TransportButton, { onClick: actions.next, title: translate(lang, 'next') }, h(Icon.next, { size: compact ? 15 : 17 })),
            compact ? null : h(VolumeControl, { volume: snap.volume, muted: snap.muted, onVolume: actions.setVolume, onMute: actions.toggleMute, lang, full: true }),
            compact
              ? h(TransportButton, { onClick: onOpenQueue, title: translate(lang, 'queue') }, h(Icon.queue, { size: 16 }))
              : h(
                  'button',
                  { type: 'button', className: 'pr-ghost-btn', onClick: onOpenQueue },
                  h(Icon.queue, { size: 15 }),
                  h('span', null, translate(lang, 'queue')),
                  snap.queue.length ? h('span', { className: 'pr-count' }, String(snap.queue.length)) : null,
                ),
          ),
          compact ? h('div', { className: 'pr-player-times is-compact' },
            h('span', null, formatTime(current)),
            h('span', { className: 'pr-dim' }, '/'),
            h('span', null, formatTime(total)),
          ) : null,
        );
      }

      /* --------------------------------------------------------- queue sheet */

      function QueueSheet(props) {
        const { snap, lang, onClose } = props;
        return h(
          'div',
          { className: 'pr-sheet', role: 'dialog', 'aria-label': translate(lang, 'queue') },
          h(
            'div',
            { className: 'pr-sheet-head' },
            h('span', { className: 'pr-sheet-title' }, translate(lang, 'queue')),
            h('span', { className: 'pr-sheet-count' }, String(snap.queue.length)),
            h('span', { style: { flex: 1 } }),
            h(TransportButton, { onClick: actions.clearQueue, title: translate(lang, 'clearQueue') }, h(Icon.close, { size: 14 })),
            h(TransportButton, { onClick: onClose, title: translate(lang, 'close') }, h(Icon.chevron, { size: 14, style: { transform: 'rotate(90deg)' } })),
          ),
          h(
            'div',
            { className: 'pr-sheet-body' },
            snap.queue.length
              ? snap.queue.map((track, index) =>
                  h(
                    'div',
                    { key: String(track.id) + '-' + index, className: 'pr-qrow' + (index === snap.index ? ' is-active' : '') },
                    h(
                      'button',
                      { type: 'button', className: 'pr-qrow-main', onClick: () => actions.jumpTo(index) },
                      h('span', { className: 'pr-qrow-index' }, index === snap.index && snap.playing ? h(Equalizer, { active: true }) : String(index + 1).padStart(2, '0')),
                      h('span', { className: 'pr-qrow-title' }, track.name),
                      h('span', { className: 'pr-qrow-artist' }, track.artist || track.composer || ''),
                    ),
                    h(TransportButton, { onClick: () => actions.removeAt(index), title: translate(lang, 'remove') }, h(Icon.close, { size: 12 })),
                  ),
                )
              : h(EmptyState, { text: translate(lang, 'queueEmpty') }),
          ),
        );
      }

      /* -------------------------------------------------------------- search bar */

      function SearchBar(props) {
        const { value, onChange, lang, autoFocus, large } = props;
        const inputRef = useRef(null);
        useEffect(() => {
          if (autoFocus && inputRef.current && typeof inputRef.current.focus === 'function') {
            window.setTimeout(() => inputRef.current && inputRef.current.focus(), 120);
          }
        }, [autoFocus]);
        return h(
          'div',
          { className: 'pr-search' + (large ? ' is-large' : '') },
          h(Icon.search, { size: large ? 15 : 14 }),
          h('input', {
            ref: inputRef,
            value,
            type: 'search',
            placeholder: translate(lang, 'searchPlaceholder'),
            'aria-label': translate(lang, 'searchAria'),
            spellCheck: false,
            onChange: (event) => onChange(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Escape') onChange('');
            },
          }),
          value ? h('button', { type: 'button', className: 'pr-search-clear', onClick: () => onChange(''), title: translate(lang, 'clear'), 'aria-label': translate(lang, 'clear') }, h(Icon.close, { size: 12 })) : null,
        );
      }

      function themeClass(ctx) {
        // The web client exposes the active theme id; a light theme needs slightly
        // deeper gold for contrast on white surfaces.
        try {
          const theme = ctx.get('theme');
          const snapshot = theme && typeof theme.getTheme === 'function' ? theme.getTheme() : null;
          const name = String((snapshot && (snapshot.id || snapshot.name)) || '');
          if (/light|white|paper|cream/i.test(name)) return ' is-light';
        } catch (error) {
          /* theme service is optional */
        }
        return '';
      }

      /* -------------------------------------------------------------- workspace */

      function ComposerDetail(props) {
        const { composer, lang, onClose, snap } = props;
        const works = useComposerWorks(composer);
        if (!composer) return null;
        return h(
          'div',
          { className: 'pr-ws-detail pr-fade' },
          h(
            'div',
            { className: 'pr-ws-detail-head' },
            h('button', { type: 'button', className: 'pr-ghost-btn', onClick: onClose }, h(Icon.back, { size: 14 }), h('span', null, translate(lang, 'back'))),
            h(Cover, { src: composer.portrait, size: 56, round: true }),
            h(
              'div',
              { className: 'pr-detail-meta' },
              h('h2', { className: 'pr-ws-title' }, lang === 'en' ? composer.nameEn : composer.name),
              h('span', { className: 'pr-detail-sub' }, composer.tagline),
            ),
            h('span', { className: 'pr-section-hint' }, works.status === 'ready' ? works.songs.length + ' ' + translate(lang, 'works') : ''),
            works.status === 'ready' && works.songs.length
              ? h(
                  'button',
                  { type: 'button', className: 'pr-link', onClick: () => actions.playQueue(works.songs, 0) },
                  h(Icon.play, { size: 10 }),
                  h('span', null, translate(lang, 'playAll')),
                )
              : null,
          ),
          works.status === 'loading'
            ? h(SkeletonRows, { rows: 8 })
            : works.status === 'error'
              ? h(EmptyState, { text: translate(lang, 'searchFailed') })
              : h(
                  'div',
                  { className: 'pr-ws-list' },
                  works.songs.map((track, index) =>
                    h(TrackRow, {
                      key: String(track.id),
                      track,
                      index,
                      lang,
                      rank: index + 1,
                      active: isSameTrack(track, snap.track),
                      playing: snap.playing,
                      onPlay: (item) => actions.toggleTrack(item, works.songs),
                      coverSize: 38,
                    }),
                  ),
                ),
        );
      }

      function Workspace(props) {
        const ctx = props.ctx;
        const lang = useLang(ctx);
        const snap = usePlayer();
        const [query, setQuery] = useState('');
        const [composer, setComposer] = useState(null);
        const [queueOpen, setQueueOpen] = useState(false);
        const [searchResult, retrySearch] = useSearch(query);
        const [latestVersion, setLatestVersion] = useState('');
        const updateAvailable = Boolean(latestVersion) && latestVersion !== BUILD;
        const t = (key, vars) => translate(lang, key, vars);

        useEffect(() => {
          bindMediaHandlers();
        }, []);

        useEffect(() => {
          let alive = true;
          fetch('/piano-room/build', { headers: { accept: 'application/json' } })
            .then((response) => (response.ok ? response.json() : null))
            .then((payload) => {
              if (alive && payload && payload.version) setLatestVersion(String(payload.version));
            })
            .catch(() => {});
          return () => {
            alive = false;
          };
        }, []);

        useEffect(() => {
          const onKey = (event) => {
            if ((event.ctrlKey || event.metaKey) && !event.altKey && String(event.key || '').toLowerCase() === 'r') {
              event.preventDefault();
              refreshPage();
            }
          };
          window.addEventListener('keydown', onKey, true);
          return () => window.removeEventListener('keydown', onKey, true);
        }, []);

        const favorites = useMemo(() => Array.from(snap.favorites.values()), [snap.favorites]);
        const ranking = useMemo(() => buildRanking(snap.plays, 12), [snap.plays]);
        const rankingRows = ranking.length ? ranking : CURATED.slice(0, 10);
        const curatedMode = ranking.length === 0;

        const searchActive = String(query).trim().length > 0;

        const upcoming = snap.queue.slice(snap.index + 1, snap.index + 6);
        const upcomingTotal = upcoming.reduce((sum, item) => sum + seconds(item), 0);

        return h(
          'div',
          { className: 'pr-root pr-ws' + (themeClass(ctx) || '') },
          h(
            'div',
            { className: 'pr-ws-head' },
            h('span', { className: 'pr-mark is-large' }, h(Icon.piano, { size: 22 })),
            h(
              'div',
              { className: 'pr-brand' },
              h('span', { className: 'pr-brand-title is-large' }, t('title')),
              h('span', { className: 'pr-brand-tag' }, t('tagline')),
            ),
            h('div', { className: 'pr-ws-search' }, h(SearchBar, { value: query, lang, onChange: (value) => { setQuery(value); if (value) setComposer(null); }, large: true })),
            h(
              'div',
              { className: 'pr-ws-tools' },
              h('span', { className: 'pr-ws-source' }, t('source')),
              h(
                'button',
                {
                  type: 'button',
                  className: 'pr-refresh' + (updateAvailable ? ' is-new' : ''),
                  title: updateAvailable ? t('updateAvailable') : t('refresh'),
                  onClick: () => refreshPage(),
                },
                h(Icon.refresh, { size: 11 }),
                h('span', null, 'v' + (updateAvailable ? latestVersion : BUILD)),
              ),
            ),
          ),
          h(
            'div',
            { className: 'pr-ws-body' },
            h(
              'div',
              { className: 'pr-ws-library' },
              composer
                ? h(ComposerDetail, { composer, lang, snap, onClose: () => setComposer(null) })
                : searchActive
                  ? h(
                      'div',
                      { className: 'pr-fade' },
                      h(
                        'div',
                        { className: 'pr-result-head' },
                        h('span', { className: 'pr-result-query' }, '“' + String(query).trim() + '”'),
                        h('span', { className: 'pr-result-count' }, searchResult.status === 'ready' ? t('resultCount', { n: searchResult.songs.length }) : t('searching')),
                      ),
                      searchResult.status === 'loading'
                        ? h(SkeletonRows, { rows: 8 })
                        : searchResult.status === 'error'
                          ? h(
                              'div',
                              { className: 'pr-error' },
                              h('span', null, t('searchFailed')),
                              h('button', { type: 'button', className: 'pr-retry', onClick: retrySearch }, t('retry')),
                            )
                          : searchResult.songs.length === 0
                            ? h(EmptyState, { text: t('noResults') })
                            : h(
                                'div',
                                { className: 'pr-ws-list' },
                                searchResult.songs.map((track, index) =>
                                  h(TrackRow, {
                                    key: String(track.id),
                                    track,
                                    index,
                                    lang,
                                    active: isSameTrack(track, snap.track),
                                    playing: snap.playing,
                                    onPlay: (item) => actions.toggleTrack(item, searchResult.songs),
                                    coverSize: 38,
                                  }),
                                ),
                              ),
                    )
                  : h(
                      'div',
                      { className: 'pr-fade' },
                      h(SectionHead, { title: t('composers'), hint: t('composersHint') }),
                      h(
                        'div',
                        { className: 'pr-ws-composers' },
                        COMPOSERS.map((item) => h(ComposerCard, { key: item.nameEn, composer: item, lang, onOpen: setComposer })),
                      ),
                      h(
                        'div',
                        { className: 'pr-ws-columns' },
                        h(
                          'div',
                          null,
                          h(SectionHead, {
                            title: curatedMode ? t('curated') : t('ranking'),
                            hint: curatedMode ? t('editorPicks') : t('rankingHint'),
                            action: h(
                              'button',
                              { type: 'button', className: 'pr-link', onClick: () => actions.playQueue(rankingRows, 0) },
                              h(Icon.play, { size: 10 }),
                              h('span', null, t('playAll')),
                            ),
                          }),
                          h(
                            'div',
                            { className: 'pr-ws-list' },
                            rankingRows.map((track, index) =>
                              h(TrackRow, {
                                key: String(track.id),
                                track,
                                index,
                                lang,
                                rank: index + 1,
                                plays: track.plays,
                                active: isSameTrack(track, snap.track),
                                playing: snap.playing,
                                onPlay: (item) => actions.toggleTrack(item, rankingRows),
                                coverSize: 38,
                              }),
                            ),
                          ),
                        ),
                        h(
                          'div',
                          null,
                          h(SectionHead, { title: t('favorites'), hint: favorites.length ? String(favorites.length) : t('favoritesHint') }),
                          favorites.length
                            ? h(
                                'div',
                                { className: 'pr-ws-list' },
                                favorites.map((track) =>
                                  h(TrackRow, {
                                    key: String(track.id),
                                    track,
                                    lang,
                                    active: isSameTrack(track, snap.track),
                                    playing: snap.playing,
                                    onPlay: (item) => actions.toggleTrack(item, favorites),
                                    coverSize: 38,
                                  }),
                                ),
                              )
                            : h(EmptyState, { text: t('emptyFavorites') }),
                        ),
                      ),
                    ),
            ),
            h(
              'aside',
              { className: 'pr-stage' },
              h(StageCard, { snap, lang }),
              h(
                'div',
                { className: 'pr-stage-queue' },
                h(
                  'div',
                  { className: 'pr-stage-queue-head' },
                  h('span', { className: 'pr-section-title' }, t('upNext')),
                  upcoming.length ? h('span', { className: 'pr-queue-meta' }, String(upcoming.length) + ' · ' + formatTime(upcomingTotal)) : null,
                  h('span', { style: { flex: 1 } }),
                  h('button', { type: 'button', className: 'pr-link', onClick: () => setQueueOpen(true) }, t('queue')),
                ),
                upcoming.length
                  ? h(
                      'div',
                      { className: 'pr-stage-queue-list' },
                      upcoming.map((track, offset) =>
                        h(
                          'button',
                          {
                            key: String(track.id) + '-' + offset,
                            type: 'button',
                            className: 'pr-next-row',
                            title: track.name,
                            onClick: () => actions.jumpTo(snap.index + 1 + offset),
                          },
                          h(
                            'span',
                            { className: 'pr-next-art' },
                            h(Cover, { src: track.cover, size: 34, radius: 8 }),
                            h('span', { className: 'pr-next-play' }, h(Icon.play, { size: 12 })),
                          ),
                          h(
                            'span',
                            { className: 'pr-next-body' },
                            h('span', { className: 'pr-next-title' }, track.name),
                            h('span', { className: 'pr-next-sub' }, track.artist || track.composer || ''),
                          ),
                          track.fee === 1 ? h('span', { className: 'pr-mini-badge' }, t('vip')) : null,
                          h('span', { className: 'pr-next-dur' }, formatTime(seconds(track))),
                        ),
                      ),
                    )
                  : h(EmptyState, { text: t('queueEmpty') }),
              ),
            ),
          ),
          queueOpen ? h(QueueSheet, { snap, lang, onClose: () => setQueueOpen(false) }) : null,
        );
      }

      function StageCard(props) {
        const { snap, lang } = props;
        const track = snap.track;
        const [brokenCover, setBrokenCover] = useState('');
        const coverKey = track ? String(track.id) : '';
        const showCover = Boolean(track && track.cover && brokenCover !== coverKey);
        const total = snap.duration || seconds(track);
        const current = Math.min(snap.time, total || snap.time);
        return h(
          'div',
          { className: 'pr-stage-card' },
          h(
            'div',
            { className: 'pr-stage-cover' },
            showCover
              ? h('img', {
                  className: 'pr-stage-cover-img',
                  src: track.cover,
                  alt: '',
                  referrerPolicy: 'no-referrer',
                  onError: () => setBrokenCover(coverKey),
                })
              : h('span', { className: 'pr-stage-empty' }, h(Icon.note, { size: 28 })),
            h('div', { className: 'pr-stage-cover-glow', 'aria-hidden': 'true' }),
          ),
          h(
            'div',
            { className: 'pr-stage-info' },
            h('span', { className: 'pr-stage-kicker' }, translate(lang, 'nowPlaying')),
            h('h2', { className: 'pr-stage-title', title: track ? track.name : '' }, track ? track.name : translate(lang, 'noTrack')),
            h(
              'span',
              { className: 'pr-stage-artist' },
              track ? track.artist || track.composer || '' : translate(lang, 'noTrackHint'),
            ),
          ),
          h(Progress, { value: current, total, onSeek: actions.seek }),
          h(
            'div',
            { className: 'pr-stage-times' },
            h('span', null, formatTime(current)),
            h('span', null, formatTime(total)),
          ),
          h(
            'div',
            { className: 'pr-stage-controls' },
            h(ModeButton, { mode: snap.mode, lang, onClick: actions.cycleMode }),
            h(TransportButton, { onClick: actions.prev, title: translate(lang, 'prev'), big: true }, h(Icon.prev, { size: 18 })),
            h(
              'button',
              {
                type: 'button',
                className: 'pr-play-btn is-hero',
                onClick: actions.toggle,
                'aria-label': snap.playing ? translate(lang, 'pause') : translate(lang, 'play'),
                disabled: !track,
              },
              snap.loading && !snap.playing ? h('span', { className: 'pr-spinner' }) : snap.playing ? h(Icon.pause, { size: 24 }) : h(Icon.play, { size: 24, style: { marginLeft: '3px' } }),
            ),
            h(TransportButton, { onClick: actions.next, title: translate(lang, 'next'), big: true }, h(Icon.next, { size: 18 })),
            h(FavoriteButton, { track, favorites: snap.favorites, onToggle: actions.toggleFavorite, lang, size: 18 }),
          ),
          h(
            'div',
            { className: 'pr-stage-foot' },
            h(VolumeControl, { volume: snap.volume, muted: snap.muted, onVolume: actions.setVolume, onMute: actions.toggleMute, lang, full: true }),
            snap.error && snap.error !== 'vip'
              ? h('button', { type: 'button', className: 'pr-link', onClick: () => actions.jumpTo(snap.index) }, translate(lang, 'retryStream'))
              : null,
          ),
          snap.error === 'vip'
            ? h(
                'div',
                { className: 'pr-vip' },
                h(
                  'div',
                  { className: 'pr-vip-top' },
                  h('span', { className: 'pr-vip-badge' }, translate(lang, 'vip')),
                  h('span', { className: 'pr-vip-title' }, translate(lang, 'vipTitle')),
                ),
                h('p', { className: 'pr-vip-note' }, translate(lang, 'vipNote')),
                h(
                  'div',
                  { className: 'pr-vip-actions' },
                  h('button', { type: 'button', className: 'pr-chip is-gold', onClick: () => actions.findFreeVersion() }, translate(lang, 'findFree')),
                  h('button', { type: 'button', className: 'pr-chip', onClick: () => actions.openNetease() }, translate(lang, 'openNetease')),
                  h('button', { type: 'button', className: 'pr-chip', onClick: () => actions.searchQQ() }, translate(lang, 'openQQ')),
                ),
              )
            : null,
        );
      }

      /* --------------------------------------------------------------- styles */

      const CSS = `
.pr-root {
  --pr-serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Songti SC', 'Noto Serif SC', Georgia, serif;
  --pr-gold: #c8a15c;
  --pr-gold-soft: rgba(200, 161, 92, 0.14);
  --pr-gold-line: rgba(200, 161, 92, 0.42);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.45;
  box-sizing: border-box;
}
.pr-root *, .pr-root *::before, .pr-root *::after { box-sizing: border-box; }
.pr-root.is-light { --pr-gold: #a17a34; --pr-gold-soft: rgba(161, 122, 52, 0.12); --pr-gold-line: rgba(161, 122, 52, 0.38); }
.pr-root button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
.pr-root input { font: inherit; color: inherit; }
.pr-root img { display: block; }
.pr-root ::selection { background: var(--pr-gold-soft); }

/* ---------------------------------------------------------------- brand */
.pr-mark {
  width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center;
  color: var(--pr-gold);
  background: linear-gradient(150deg, rgba(200, 161, 92, .22), rgba(200, 161, 92, .04));
  border: 1px solid var(--pr-gold-line);
  flex: 0 0 auto;
}
.pr-brand { display: flex; flex-direction: column; min-width: 0; }
.pr-brand-title { font-family: var(--pr-serif); font-size: 15px; font-weight: 600; letter-spacing: .02em; }
.pr-brand-title.is-large { font-size: 20px; }
.pr-brand-tag { font-size: 8.5px; letter-spacing: .28em; color: var(--dsw-alias-label-secondary); text-transform: uppercase; margin-top: 1px; }

/* --------------------------------------------------------------- search */
.pr-search-wrap { padding: 4px 14px 10px; }
.pr-search {
  display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 10px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
}
.pr-search.is-large { height: 38px; border-radius: 11px; padding: 0 12px; }
.pr-search:focus-within { border-color: var(--pr-gold-line); box-shadow: 0 0 0 3px var(--pr-gold-soft); background: var(--dsw-alias-bg-layer-1); }
.pr-search input {
  flex: 1; min-width: 0; border: 0; outline: 0; background: transparent;
  font-size: 12.5px; color: var(--dsw-alias-label-primary); height: 100%;
}
.pr-search input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .85; }
.pr-search input::-webkit-search-cancel-button { display: none; }
.pr-search-clear { color: var(--dsw-alias-label-secondary); display: grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; }
.pr-search-clear:hover { background: var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); }

/* ----------------------------------------------------------------- body */
.pr-body { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 2px 10px 16px; scrollbar-width: thin; }
.pr-body::-webkit-scrollbar { width: 8px; }
.pr-body::-webkit-scrollbar-thumb { background: var(--dsw-alias-border-l2); border-radius: 8px; border: 2px solid transparent; background-clip: padding-box; }
.pr-fade { animation: prFade .28s ease both; }
@keyframes prFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

.pr-section-head { display: flex; align-items: baseline; gap: 8px; margin: 18px 4px 8px; }
.pr-section-title { font-size: 11px; letter-spacing: .14em; color: var(--dsw-alias-label-secondary); text-transform: uppercase; white-space: nowrap; }
.pr-section-hint { font-size: 10px; color: var(--dsw-alias-label-secondary); opacity: .75; white-space: nowrap; }
.pr-section-head .pr-link { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }

.pr-rule { flex: 1; height: 1px; background: linear-gradient(90deg, var(--dsw-alias-border-l1), transparent); margin-bottom: 2px; }

/* ------------------------------------------------------------ composers */
.pr-composer-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 4px; }
.pr-composer {
  display: flex; flex-direction: column; align-items: center; gap: 7px;
  padding: 10px 4px 9px; border-radius: 12px; border: 1px solid transparent;
  transition: background .18s ease, border-color .18s ease, transform .18s ease;
}
.pr-composer:hover { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); transform: translateY(-1px); }
.pr-portrait { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; filter: saturate(.4) contrast(1.02); border: 1px solid var(--dsw-alias-border-l1); transition: filter .3s ease, border-color .3s ease, box-shadow .3s ease; }
.pr-composer:hover .pr-portrait { filter: none; border-color: var(--pr-gold-line); box-shadow: 0 4px 14px rgba(0, 0, 0, .18); }
.pr-portrait-fallback { display: grid; place-items: center; font-family: var(--pr-serif); font-size: 20px; color: var(--pr-gold); background: var(--pr-gold-soft); }
.pr-composer-name { font-size: 12px; font-weight: 500; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pr-composer-tag { font-size: 9.5px; color: var(--dsw-alias-label-secondary); text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: .8; }

/* ----------------------------------------------------------------- rows */
.pr-list { display: flex; flex-direction: column; gap: 1px; }
.pr-row { display: flex; align-items: center; gap: 9px; padding: 6px 6px; border-radius: 9px; transition: background .15s ease; position: relative; min-width: 0; overflow: hidden; }
.pr-row:hover { background: var(--dsw-alias-bg-layer-2); }
.pr-row.is-active { background: var(--pr-gold-soft); }
.pr-row.is-active::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 2px; border-radius: 2px; background: var(--pr-gold); }
.pr-rank { width: 20px; text-align: center; font-family: var(--pr-serif); font-style: italic; font-size: 12px; color: var(--dsw-alias-label-secondary); opacity: .75; flex: 0 0 auto; font-variant-numeric: tabular-nums; }
.pr-rank.is-top { color: var(--pr-gold); opacity: 1; font-size: 13.5px; font-weight: 600; }
.pr-row-cover { position: relative; flex: 0 0 auto; border-radius: 7px; overflow: hidden; line-height: 0; }
.pr-row-cover .pr-cover { border-radius: 7px; }
.pr-row-cover-mask {
  position: absolute; inset: 0; display: grid; place-items: center;
  background: rgba(10, 10, 12, .58); color: #fff; opacity: 0; transition: opacity .16s ease;
}
.pr-row:hover .pr-row-cover-mask { opacity: 1; }
.pr-row.is-active .pr-row-cover-mask { opacity: 1; background: rgba(10, 10, 12, .42); }
.pr-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; text-align: left; }
.pr-row-title { font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-row-sub { font-size: 10.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 4px; min-width: 0; }
    .pr-row-artist { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.pr-row.is-active .pr-row-title { color: var(--pr-gold); }
.pr-dot { opacity: .5; }
.pr-row-dur { font-size: 10.5px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; opacity: .8; flex: 0 0 auto; }
.pr-row.is-dense { padding-top: 4px; padding-bottom: 4px; }
.pr-badge { font-size: 8px; letter-spacing: .06em; padding: 1px 4px; border-radius: 4px; border: 1px solid var(--pr-gold-line); color: var(--pr-gold); flex: 0 0 auto; }

.pr-cover { object-fit: cover; background: var(--dsw-alias-bg-layer-2); }
.pr-cover-fallback { display: grid; place-items: center; color: var(--dsw-alias-label-secondary); background: linear-gradient(140deg, var(--dsw-alias-bg-layer-2), var(--dsw-alias-bg-base)); border: 1px solid var(--dsw-alias-border-l1); }

/* ------------------------------------------------------------ equalizer */
.pr-eq { display: inline-flex; align-items: flex-end; gap: 2px; height: 12px; width: 14px; flex: 0 0 auto; }
.pr-eq i { width: 2.5px; border-radius: 2px; background: var(--pr-gold); height: 4px; animation: prEq 1s ease-in-out infinite; }
.pr-eq i:nth-child(2) { animation-delay: .18s; }
.pr-eq i:nth-child(3) { animation-delay: .36s; }
@keyframes prEq { 0%, 100% { height: 3px; } 50% { height: 11px; } }
@media (prefers-reduced-motion: reduce) { .pr-eq i { animation: none; height: 7px; } }

/* -------------------------------------------------------------- detail */
.pr-detail-head { display: flex; align-items: center; gap: 9px; margin: 6px 2px 12px; }
.pr-detail-meta { display: flex; flex-direction: column; min-width: 0; }
.pr-detail-title { font-family: var(--pr-serif); font-size: 14px; font-weight: 600; }
.pr-detail-sub { font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
.pr-result-head { display: flex; align-items: baseline; gap: 8px; margin: 8px 4px 10px; }
.pr-result-query { font-family: var(--pr-serif); font-size: 13.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pr-result-count { font-size: 10.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }

/* -------------------------------------------------------------- states */
.pr-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 26px 16px; text-align: center; color: var(--dsw-alias-label-secondary); }
.pr-empty-icon { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--pr-gold-soft); color: var(--pr-gold); }
.pr-empty-text { font-size: 11.5px; line-height: 1.6; max-width: 240px; }
.pr-error { display: flex; align-items: center; gap: 10px; padding: 14px; margin: 8px 4px; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.pr-retry { margin-left: auto; font-size: 11px; padding: 4px 10px; border-radius: 7px; border: 1px solid var(--pr-gold-line); color: var(--pr-gold); }
.pr-retry:hover { background: var(--pr-gold-soft); }

.pr-skeleton { display: flex; flex-direction: column; gap: 8px; padding: 6px 10px; }
.pr-skeleton-row { display: flex; align-items: center; gap: 10px; }
.pr-skeleton-cover { width: 36px; height: 36px; border-radius: 7px; background: var(--dsw-alias-bg-layer-2); animation: prPulse 1.4s ease-in-out infinite; flex: 0 0 auto; }
.pr-skeleton-line { height: 9px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2); animation: prPulse 1.4s ease-in-out infinite; }
@keyframes prPulse { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }

/* -------------------------------------------------------------- player */
.pr-player { border-top: 1px solid var(--dsw-alias-border-l1); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent); backdrop-filter: blur(14px); }
.pr-player.is-compact { padding: 9px 12px 10px; }
.pr-player.is-full { padding: 12px 24px 14px; }
.pr-player-top { display: flex; align-items: center; gap: 10px; min-width: 0; }
.pr-player .pr-cover { box-shadow: 0 3px 12px rgba(0, 0, 0, .22); }
.pr-player-meta { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: 1px; }
.pr-player-title { font-size: 12.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-player-sub { font-size: 10.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-dim { opacity: .6; }
.pr-player-times { font-size: 10px; color: var(--dsw-alias-label-secondary); display: flex; gap: 3px; font-variant-numeric: tabular-nums; flex: 0 0 auto; }
.pr-player-times.is-compact { justify-content: center; margin-top: -1px; padding-top: 1px; gap: 5px; }
.pr-player-controls { display: flex; align-items: center; gap: 6px; margin-top: 7px; }
.pr-player.is-full .pr-player-controls { margin-top: 10px; gap: 12px; }

.pr-icon-btn { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--dsw-alias-label-secondary); transition: color .15s ease, background .15s ease, transform .12s ease; }
.pr-icon-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.pr-icon-btn:active:not(:disabled) { transform: scale(.94); }
.pr-icon-btn:disabled { opacity: .4; cursor: default; }
.pr-icon-btn.is-active { color: var(--pr-gold); }
.pr-icon-btn.is-gold { color: var(--pr-gold); }
.pr-icon-btn.is-big { width: 32px; height: 32px; }

.pr-play-btn {
  width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center;
  background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-base);
  transition: transform .14s ease, box-shadow .2s ease, opacity .2s ease;
  flex: 0 0 auto;
}
.pr-play-btn:hover:not(:disabled) { transform: scale(1.06); box-shadow: 0 4px 16px rgba(0, 0, 0, .28); }
.pr-play-btn:active:not(:disabled) { transform: scale(.97); }
.pr-play-btn:disabled { opacity: .35; }
.pr-play-btn.is-large { width: 42px; height: 42px; }
.pr-play-btn.is-hero { width: 54px; height: 54px; background: var(--pr-gold); color: #17130c; box-shadow: 0 6px 22px rgba(200, 161, 92, .35); }
.pr-play-btn.is-hero:hover:not(:disabled) { box-shadow: 0 8px 28px rgba(200, 161, 92, .48); }
.pr-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor; border-top-color: transparent; animation: prSpin .8s linear infinite; }
.pr-play-btn.is-hero .pr-spinner { width: 20px; height: 20px; }
@keyframes prSpin { to { transform: rotate(360deg); } }

.pr-ghost-btn { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 8px; color: var(--dsw-alias-label-secondary); border: 1px solid var(--dsw-alias-border-l1); font-size: 11.5px; transition: .15s ease; }
.pr-ghost-btn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--pr-gold-line); }
.pr-count { font-size: 9.5px; padding: 0 5px; border-radius: 6px; background: var(--pr-gold-soft); color: var(--pr-gold); }
.pr-link { font-size: 11px; color: var(--pr-gold); opacity: .9; }
.pr-link:hover { opacity: 1; text-decoration: underline; text-underline-offset: 2px; }

/* ------------------------------------------------------------- progress */
.pr-progress { position: relative; height: 16px; margin: 6px 0 0; cursor: pointer; display: flex; align-items: center; touch-action: none; outline: none; }
.pr-progress.is-compact { margin-top: 5px; height: 12px; }
.pr-progress-rail { position: relative; display: block; width: 100%; height: 3px; border-radius: 3px; background: var(--dsw-alias-border-l1); overflow: hidden; }
.pr-progress-fill { position: absolute; inset: 0 auto 0 0; height: 100%; border-radius: 3px; background: linear-gradient(90deg, color-mix(in srgb, var(--pr-gold) 70%, transparent), var(--pr-gold)); transition: width .12s linear; }
.pr-progress-knob { position: absolute; top: 50%; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: var(--pr-gold); transform: translateY(-50%) scale(0); transition: transform .15s ease; box-shadow: 0 1px 4px rgba(0, 0, 0, .3); }
.pr-progress:hover .pr-progress-knob, .pr-progress:focus-visible .pr-progress-knob { transform: translateY(-50%) scale(1); }
.pr-progress:focus-visible .pr-progress-rail { box-shadow: 0 0 0 2px var(--pr-gold-soft); }

/* --------------------------------------------------------------- volume */
.pr-volume { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.pr-volume-range { -webkit-appearance: none; appearance: none; width: 78px; height: 3px; border-radius: 3px; background: var(--dsw-alias-border-l1); outline: none; cursor: pointer; }
.pr-volume-range::-webkit-slider-thumb { -webkit-appearance: none; width: 10px; height: 10px; border-radius: 50%; background: var(--pr-gold); border: 0; }
.pr-volume-range::-moz-range-thumb { width: 10px; height: 10px; border: 0; border-radius: 50%; background: var(--pr-gold); }

/* ---------------------------------------------------------------- sheet */
.pr-sheet {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 20;
  max-height: 62%; display: flex; flex-direction: column;
  background: var(--dsw-alias-bg-layer-1);
  border-top: 1px solid var(--pr-gold-line);
  border-radius: 14px 14px 0 0;
  box-shadow: 0 -12px 32px rgba(0, 0, 0, .28);
  animation: prSheet .22s ease both;
}
@keyframes prSheet { from { transform: translateY(14px); opacity: .4; } to { transform: none; opacity: 1; } }
.pr-sheet-head { display: flex; align-items: center; gap: 8px; padding: 11px 12px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.pr-sheet-title { font-family: var(--pr-serif); font-size: 13px; }
.pr-sheet-count { font-size: 10px; color: var(--dsw-alias-label-secondary); }
.pr-sheet-body { overflow-y: auto; padding: 6px 8px 12px; }
.pr-qrow { display: flex; align-items: center; gap: 4px; border-radius: 8px; }
.pr-qrow:hover { background: var(--dsw-alias-bg-layer-2); }
.pr-qrow.is-active { background: var(--pr-gold-soft); }
.pr-qrow-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 6px 6px; text-align: left; }
.pr-qrow-index { width: 16px; font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; display: flex; justify-content: center; }
.pr-qrow-title { flex: 1; min-width: 0; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-qrow.is-active .pr-qrow-title { color: var(--pr-gold); }
.pr-qrow-artist { font-size: 10px; color: var(--dsw-alias-label-secondary); white-space: nowrap; max-width: 34%; overflow: hidden; text-overflow: ellipsis; }

.pr-toast { margin: 0 12px 6px; padding: 7px 10px; border-radius: 8px; font-size: 11px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); animation: prFade .2s ease both; }
.pr-toast.is-error { border-color: var(--dsw-alias-state-error-primary, #d9534f); color: var(--dsw-alias-state-error-primary, #d9534f); }

/* ------------------------------------------------------------ workspace */
.pr-ws { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--dsw-alias-bg-base); position: relative; overflow: hidden; }
.pr-ws-head { display: flex; align-items: center; gap: 12px; padding: 16px 26px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: linear-gradient(180deg, rgba(200, 161, 92, .05), transparent); }
.pr-ws-head .pr-mark.is-large { width: 38px; height: 38px; border-radius: 11px; }
.pr-ws-search { flex: 1; max-width: 460px; margin-left: 18px; }
.pr-ws-tools { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.pr-ws-source { font-size: 10px; color: var(--dsw-alias-label-secondary); opacity: .7; white-space: nowrap; }
.pr-refresh {
  display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto;
  font-size: 10px; padding: 3px 7px 3px 6px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums; transition: color .14s ease, border-color .14s ease, background .14s ease;
}
.pr-refresh:hover { color: var(--pr-gold); border-color: var(--pr-gold-line); }
.pr-refresh:hover svg { transform: rotate(40deg); }
.pr-refresh svg { transition: transform .3s ease; }
.pr-refresh.is-new { color: #1b1815; background: var(--pr-gold); border-color: var(--pr-gold); font-weight: 600; }
.pr-refresh.is-new:hover { color: #1b1815; filter: brightness(1.06); }
.pr-ws-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.35fr) 350px; gap: 26px; padding: 18px 26px 26px; overflow-y: auto; overflow-x: hidden; }
.pr-ws-library { min-width: 0; overflow: hidden; }
.pr-ws-list { display: flex; flex-direction: column; gap: 1px; }
.pr-ws-composers { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 6px; }
.pr-ws-composers .pr-portrait { width: 66px; height: 66px; }
.pr-ws-composers .pr-composer { padding: 14px 8px; }
.pr-ws-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.pr-ws-title { font-family: var(--pr-serif); font-size: 22px; font-weight: 600; margin: 0; }
.pr-ws-detail-head { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; flex-wrap: wrap; }

.pr-stage { position: sticky; top: 0; align-self: start; display: flex; flex-direction: column; gap: 14px; }

@media (max-width: 1180px) {
  .pr-ws-body { grid-template-columns: minmax(0, 1fr); }
  .pr-stage { position: static; }
  .pr-ws-columns { grid-template-columns: 1fr; }
}
.pr-stage-card {
  border-radius: 18px; padding: 18px;
  background:
    radial-gradient(120% 90% at 50% 0%, rgba(200, 161, 92, .13), transparent 60%),
    var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  box-shadow: 0 12px 32px rgba(0, 0, 0, .14);
}
.pr-stage-cover { position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 14px; overflow: hidden; background: linear-gradient(150deg, var(--dsw-alias-bg-layer-2), var(--dsw-alias-bg-base)); display: grid; place-items: center; }
.pr-stage-cover-img { width: 100%; height: 100%; object-fit: cover; }
.pr-stage-cover-glow { position: absolute; inset: auto 0 0 0; height: 40%; background: linear-gradient(180deg, transparent, rgba(0, 0, 0, .28)); pointer-events: none; }
.pr-stage-empty { position: absolute; color: var(--dsw-alias-label-secondary); opacity: .5; }
.pr-stage-info { margin-top: 14px; display: flex; flex-direction: column; gap: 3px; }
.pr-stage-kicker { font-size: 9.5px; letter-spacing: .2em; text-transform: uppercase; color: var(--pr-gold); }
.pr-stage-title { font-family: var(--pr-serif); font-size: 17px; font-weight: 600; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-stage-artist { font-size: 11.5px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-stage-times { display: flex; justify-content: space-between; font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; margin-top: 2px; }
.pr-stage-controls { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; gap: 4px; }
.pr-stage-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.pr-stage-queue {
  border-radius: 16px; padding: 14px 14px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background:
    linear-gradient(180deg, var(--pr-gold-soft), transparent 46%),
    var(--dsw-alias-bg-layer-1);
}
.pr-stage-queue-head { display: flex; align-items: baseline; gap: 8px; }
.pr-queue-meta { font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; opacity: .8; }
.pr-stage-queue-list { display: flex; flex-direction: column; margin-top: 10px; }
.pr-next-row {
  display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 4px;
  border-radius: 10px; text-align: left; transition: background .14s ease;
}
.pr-next-row + .pr-next-row { box-shadow: inset 0 1px 0 var(--dsw-alias-border-l1); }
.pr-next-row:hover, .pr-next-row:focus-visible { background: var(--dsw-alias-bg-layer-2); box-shadow: none; }
.pr-next-art { position: relative; flex: 0 0 auto; width: 34px; height: 34px; border-radius: 8px; overflow: hidden; }
.pr-next-art > span { display: block; }
.pr-next-play {
  position: absolute; inset: 0; display: grid; place-items: center;
  color: #1b1815; background: rgba(232, 223, 204, .82);
  opacity: 0; transition: opacity .14s ease;
}
.pr-next-row:hover .pr-next-play, .pr-next-row:focus-visible .pr-next-play { opacity: 1; }
.pr-next-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.pr-next-title { font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pr-next-sub { font-size: 10px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .85; }
.pr-next-dur { font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; flex: 0 0 auto; }
.pr-mini-badge { font-size: 8px; letter-spacing: .06em; padding: 1px 3px; border-radius: 4px; border: 1px solid var(--pr-gold-line); color: var(--pr-gold); flex: 0 0 auto; }

/* members-only helper */
.pr-vip {
  margin-top: 12px; padding: 12px 13px 13px; border-radius: 14px;
  border: 1px solid var(--pr-gold-line);
  background: linear-gradient(180deg, var(--pr-gold-soft), transparent 80%);
}
.pr-vip-top { display: flex; align-items: center; gap: 7px; }
.pr-vip-badge {
  font-size: 8px; letter-spacing: .08em; padding: 1.5px 5px; border-radius: 5px;
  color: #1b1815; background: var(--pr-gold); font-weight: 700;
}
.pr-vip-title { font-size: 12px; font-weight: 600; }
.pr-vip-note { margin: 7px 0 0; font-size: 10.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.pr-vip-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.pr-chip {
  font-size: 10.5px; padding: 4px 9px; border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  transition: border-color .14s ease, color .14s ease, background .14s ease;
}
.pr-chip:hover { border-color: var(--pr-gold-line); color: var(--pr-gold); }
.pr-chip.is-gold { border-color: var(--pr-gold-line); color: var(--pr-gold); background: var(--pr-gold-soft); }
.pr-chip.is-gold:hover { background: var(--pr-gold); color: #1b1815; }

@media (max-width: 1080px) {
  .pr-ws-body { grid-template-columns: minmax(0, 1fr) 300px; gap: 18px; }
  .pr-ws-columns { grid-template-columns: 1fr; }
}
@media (max-width: 820px) {
  .pr-ws-body { grid-template-columns: minmax(0, 1fr); overflow-y: auto; }
  .pr-stage { position: static; }
  .pr-ws-source { display: none; }
}
`;

      let stylesReady = false;

      function ensureStyles() {
        if (typeof document === 'undefined') return;
        const existing = document.getElementById('dsh-piano-room-styles');
        // A hot-replaced module runs apply() again while the old <style> is still
        // in <head>; rewriting it keeps CSS edits live without a page reload.
        if (existing) {
          if (existing.textContent !== CSS) existing.textContent = CSS;
          stylesReady = true;
          return;
        }
        const tag = document.createElement('style');
        tag.id = 'dsh-piano-room-styles';
        tag.textContent = CSS;
        document.head.appendChild(tag);
        stylesReady = true;
      }

      function withStyles(Component) {
        return function StyledRoot(props) {
          ensureStyles();
          return h(Component, props);
        };
      }

      /* ------------------------------------------------------------ glue */

      function SidebarIcon(props) {
        ensureStyles();
        const size = props && typeof props.size === 'number' ? props.size : 18;
        return h(
          'span',
          {
            className: 'pr-root pr-icon-root' + (props && props.active ? ' is-active' : ''),
            style: { display: 'grid', placeItems: 'center', color: 'inherit' },
          },
          h(Icon.piano, { size }),
        );
      }


      const StyledWorkspace = withStyles(function PianoWorkspace(props) {
        return h(Workspace, props);
      });

      return {
        inject: ['slots'],
        apply(ctx) {
          ensureStyles();

          // Tells the host which client build this page is really running, so a
          // stale bundle can be told apart from a broken one.
          try {
            window.fetch('/piano-room/ping?build=' + encodeURIComponent(BUILD), {
              method: 'GET',
              cache: 'no-store',
              keepalive: true,
            }).catch(function () {});
          } catch (error) {
            /* the beacon must never break the panel */
          }

          ctx.slots.inject('sidebar.panellist', function () {
            return ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: 'piano-room',
                order: 24,
                label: function () {
                  return translate(readLang(ctx), 'panelTitle');
                },
              },
              SidebarIcon,
            );
          });

          ctx.slots.inject('main', function () {
            return ctx.slots.register(
              {
                name: 'main',
                key: 'piano-room',
              },
              function PianoRoomMain() {
                return h(StyledWorkspace, { ctx });
              },
            );
          });

        },
      };
    },
  });
})();
