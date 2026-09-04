/* =========================================================
   home-page · v0.2 · app.js v9
   theme + clock + greeting + panel + bangs + api + edit mode
   ========================================================= */

(() => {
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ─────────── settings v4 ───────────
  const KEY = 'home-page.settings.v4';
  const LEGACY_KEY = 'home-page.settings.v3';
  const DARK_THEMES = new Set(['obsidian','nord','tokyo-night','gruvbox','everforest','rose-pine','catppuccin']);
  const defaults = {
    version: 4, profile: 'cockpit', theme: 'obsidian', name: 'fiw', dek: '',
    seconds: false, hour12: false, compact: false,
    searchProvider: 'google', searchHistory: true,
    widgets: { spotify:true, discord:true, github:true, twitch:true, steam:true, mc:true, wishlist:true, docker:true, 'news-tech':true, 'news-games':true },
    quicklinks: [
      { label:'github', url:'https://github.com', color:'#a78bfa' },
      { label:'youtube', url:'https://youtube.com', color:'#ef4444' },
      { label:'reddit', url:'https://reddit.com', color:'#fb923c' },
      { label:'mail', url:'https://mail.google.com', color:'#60a5fa' },
      { label:'claude', url:'https://claude.ai', color:'#d97706' },
      { label:'twitch', url:'https://twitch.tv', color:'#c084fc' },
      { label:'hn', url:'https://news.ycombinator.com', color:'#f97316' },
    ],
  };
  function load() {
    try {
      const current = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (current) return { ...defaults, ...current, widgets:{ ...defaults.widgets, ...(current.widgets || {}) } };
      const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
      if (!legacy) return structuredClone(defaults);
      return {
        ...structuredClone(defaults),
        name: legacy.name || defaults.name,
        dek: legacy.dek || '',
        theme: DARK_THEMES.has(legacy.theme) ? legacy.theme : defaults.theme,
        seconds: !!legacy.seconds,
        hour12: !!legacy.hour12,
        compact: !!legacy.compact,
        searchProvider: legacy.searchProvider || 'google',
        searchHistory: legacy.searchHistory !== false,
        widgets: { ...defaults.widgets, ...(legacy.widgets || {}) },
        quicklinks: Array.isArray(legacy.quicklinks) ? legacy.quicklinks : defaults.quicklinks,
      };
    } catch { return structuredClone(defaults); }
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const state = load();

  function updateWorkspaceVisibility() {
    $$('[data-workspace]').forEach(workspace => {
      const cards = $$('[data-card]', workspace);
      const enabled = cards.filter(card => card.dataset.enabled !== 'false');
      workspace.hidden = cards.length > 0 && enabled.length === 0;
      const panes = cards.filter(card => card.dataset.pane);
      if (!panes.length || !enabled.length) return;
      let selected = workspace.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab;
      if (!enabled.some(card => card.dataset.pane === selected)) selected = enabled[0].dataset.pane;
      $$('[data-tab]', workspace).forEach(tab => tab.setAttribute('aria-selected', tab.dataset.tab === selected ? 'true' : 'false'));
      panes.forEach(pane => { pane.hidden = pane.dataset.enabled === 'false' || pane.dataset.pane !== selected; });
    });
  }

  function apply() {
    const html = document.documentElement;
    html.dataset.theme = DARK_THEMES.has(state.theme) ? state.theme : 'obsidian';
    html.dataset.profile = ['cockpit','hearth','vector'].includes(state.profile) ? state.profile : 'cockpit';
    html.dataset.seconds = state.seconds ? 'on' : 'off';
    html.dataset.compact = state.compact ? 'on' : 'off';
    for (const [key, enabled] of Object.entries(state.widgets)) {
      const card = document.querySelector(`[data-card="${key}"]`);
      if (card) {
        card.dataset.enabled = enabled ? 'true' : 'false';
        if (!card.dataset.pane) card.hidden = !enabled;
        else {
          const selected = card.closest('[data-workspace]')?.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab;
          card.hidden = !enabled || card.dataset.pane !== selected;
        }
      }
    }
    updateWorkspaceVisibility();
    $$('.theme-card').forEach(button => button.setAttribute('aria-current', button.dataset.themeSet === state.theme ? 'true' : 'false'));
    $$('.profile-card').forEach(button => button.setAttribute('aria-current', button.dataset.profileSet === state.profile ? 'true' : 'false'));
    const name = $('#greeting-name'); if (name) name.textContent = state.name || 'fiw';
    const dek = $('#dek'); if (dek && state.dek) dek.textContent = state.dek;
    updateGreeting();
  }

  // ─────────── clock ───────────
  const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const DAYS   = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];

  function isoWeek(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil((((t - y0) / 86400000) + 1) / 7);
  }

  function updateClock() {
    const d  = new Date();
    let h24 = d.getHours();
    let hh, suffix = '';
    if (state.hour12) {
      suffix = h24 >= 12 ? ' pm' : ' am';
      const h12 = h24 % 12 || 12;
      hh = String(h12).padStart(2,'0');
    } else {
      hh = String(h24).padStart(2,'0');
    }
    const mm = String(d.getMinutes()).padStart(2,'0');
    const ss = String(d.getSeconds()).padStart(2,'0');
    const ct = $('#clock-time');    if (ct) ct.firstChild.nodeValue = `${hh}:${mm}${suffix}`;
    const cs = $('#clock-sec');     if (cs) cs.textContent = ss;
    const cd = $('#clock-date');    if (cd) cd.textContent = `${DAYS[d.getDay()]} · ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const tz = $('#clock-tz');      if (tz) { try { tz.textContent = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().toLowerCase().replace('_',' '); } catch { tz.textContent = 'utc'; } }
    const wk = $('#clock-week');    if (wk) wk.textContent = String(isoWeek(d)).padStart(2,'0');
  }

  function timeOfDay() {
    const h = new Date().getHours();
    if (h < 5)  return 'night';
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    if (h < 22) return 'evening';
    return 'night';
  }

  const STYLES = {
    formal:      (t,n) => ({ pre:`good <em>${t}</em>,`, name:n }),
    casual:      (t,n) => ({ pre:`hey, <em>${t==='night'?'night owl':t}</em>`, name:n }),
    pirate:      (t,n) => ({ pre:`ahoy, ye salty <em>${t==='morning'?'sea-dog':'pirate'}</em> —`, name:n }),
    haiku:       (t,n) => ({ pre:`<em>${t}</em> descends slow / a quiet keystroke begins —`, name:n }),
    l33t:        (t,n) => ({ pre:`g00d <em>${t}</em>,`, name:n.replace(/i/gi,'1').replace(/o/gi,'0').replace(/e/gi,'3') }),
    shakespeare: (t,n) => ({ pre:`hark! 'tis <em>${t}</em>, fair`, name:n }),
    corporate:   (t,n) => ({ pre:`circling back this <em>${t}</em>,`, name:n }),
    uwu:         (t,n) => ({ pre:`gud <em>${t==='morning'?'mownin':t==='evening'?'evenin':t}</em> ouo`, name:n }),
    medieval:    (t,n) => ({ pre:`prithee, good <em>${t}</em>,`, name:n }),
  };

  function updateGreeting() {
    const tod = timeOfDay();
    const fn  = STYLES[state.greetingStyle] || STYLES.formal;
    const { pre, name } = fn(tod, state.name || 'fiw');
    const preEl  = $('.greeting__pre');  if (preEl)  preEl.innerHTML = pre;
    const nameEl = $('.greeting__name'); if (nameEl) nameEl.textContent = name;
    const tEl    = $('#time-of-day');    if (tEl)    tEl.textContent = tod;
  }

  // ─────────── github heatmap ───────────
  function buildHeatmap(levels = null) {
    const heat = $('.gh__heat');
    if (!heat) return;
    heat.replaceChildren();
    const weeks = 14;
    const rng = (i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
    // Render contribution levels only when the API returned real activity
    const hasRealData = levels && levels.some(v => v > 0);
    for (let w = 0; w < weeks; w++) {
      for (let day = 0; day < 7; day++) {
        const i = w * 7 + day;
        let lvl;
        if (hasRealData) {
          lvl = levels[i] ?? 0;
        } else {
          lvl = 0;
        }
        const s = document.createElement('span');
        if (lvl) s.classList.add('l' + lvl);
        s.title = hasRealData ? `${levels[i] ?? 0} contributions` : 'No contribution data';
        heat.appendChild(s);
      }
    }
  }

  // ─────────── preset-zone layout editing ───────────
  const LAYOUT_KEY = 'home-page.layout.v3';
  const DEFAULT_ORDERS = { primary:['github','spotify','discord'], secondary:['home','live','games','reading'] };

  function applyZoneOrder(zoneName, keys) {
    const zone = document.querySelector(`[data-zone="${zoneName}"]`);
    if (!zone) return;
    keys.forEach((key, index) => {
      const item = zone.querySelector(`:scope > [data-layout-item="${key}"]`);
      if (item) item.style.order = String(index);
    });
  }
  function loadLayout() {
    let order = DEFAULT_ORDERS;
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null');
      if (saved?.primary && saved?.secondary) order = saved;
    } catch {}
    applyZoneOrder('primary', order.primary);
    applyZoneOrder('secondary', order.secondary);
  }
  function saveLayout() {
    const result = {};
    $$('[data-zone]').forEach(zone => {
      result[zone.dataset.zone] = Array.from(zone.children)
        .filter(item => item.matches('[data-layout-item]'))
        .sort((a,b) => Number(a.style.order || 0) - Number(b.style.order || 0))
        .map(item => item.dataset.layoutItem);
    });
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(result));
  }
  function reflowTiles() { updateWorkspaceVisibility(); }

  let editActive = false;
  let dragSrc = null;
  function layoutItems() { return $$('[data-zone] > [data-layout-item]'); }
  function enterEditMode() {
    editActive = true;
    document.documentElement.dataset.edit = 'on';
    $('#edit-btn')?.setAttribute('aria-pressed','true');
    layoutItems().forEach(item => { item.draggable = true; });
  }
  function exitEditMode() {
    editActive = false;
    document.documentElement.removeAttribute('data-edit');
    $('#edit-btn')?.setAttribute('aria-pressed','false');
    layoutItems().forEach(item => { item.draggable = false; item.classList.remove('is-dragging','is-drag-over'); });
  }
  function bindEditMode() {
    $('#edit-btn')?.addEventListener('click', () => editActive ? exitEditMode() : enterEditMode());
    layoutItems().forEach(item => {
      item.addEventListener('dragstart', event => { if (!editActive) return event.preventDefault(); dragSrc = item; item.classList.add('is-dragging'); event.dataTransfer.effectAllowed = 'move'; });
      item.addEventListener('dragend', () => { item.classList.remove('is-dragging'); $$('.is-drag-over').forEach(el => el.classList.remove('is-drag-over')); dragSrc = null; });
      item.addEventListener('dragover', event => { if (!dragSrc || dragSrc.parentElement !== item.parentElement) return; event.preventDefault(); item.classList.add('is-drag-over'); });
      item.addEventListener('dragleave', () => item.classList.remove('is-drag-over'));
      item.addEventListener('drop', event => {
        event.preventDefault(); item.classList.remove('is-drag-over');
        if (!dragSrc || dragSrc === item || dragSrc.parentElement !== item.parentElement) return;
        const siblings = Array.from(item.parentElement.children).filter(el => el.matches('[data-layout-item]')).sort((a,b) => Number(a.style.order || 0) - Number(b.style.order || 0));
        const from = siblings.indexOf(dragSrc); const to = siblings.indexOf(item);
        siblings.splice(from,1); siblings.splice(to,0,dragSrc);
        siblings.forEach((el,index) => { el.style.order = String(index); });
        saveLayout();
      });
    });
  }

  // ─────────── pet rock ───────────
  function renderRock() {
    let rock = document.getElementById('pet-rock');
    if (state.rock) {
      if (!rock) {
        rock = document.createElement('div');
        rock.id = 'pet-rock';
        rock.className = 'pet-rock';
        rock.title = 'click to pet';
        // Safe DOM construction — no innerHTML
        const body = document.createElement('div');
        body.className = 'pet-rock__body';
        body.setAttribute('aria-hidden', 'true');
        ['pet-rock__eye pet-rock__eye--l', 'pet-rock__eye pet-rock__eye--r', 'pet-rock__mouth'].forEach(cls => {
          const s = document.createElement('span');
          s.className = cls;
          body.appendChild(s);
        });
        const nm = document.createElement('div');
        nm.className = 'pet-rock__name';
        rock.append(body, nm);
        document.body.appendChild(rock);
        rock.addEventListener('click', () => {
          rock.classList.remove('pet-rock--happy');
          void rock.offsetWidth;
          rock.classList.add('pet-rock--happy');
        });
      }
      const nm = rock.querySelector('.pet-rock__name');
      if (nm) nm.textContent = state.rockName || 'steve';
    } else if (rock) {
      rock.remove();
    }
  }

  // ─────────── countup ───────────
  function animateCountUps() {
    $$('[data-countup]').forEach(el => {
      const target = parseInt(el.dataset.countup, 10);
      if (Number.isNaN(target)) return;
      const dur = 900 + Math.random() * 400;
      const t0  = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // ─────────── wishlist ───────────
  function renderWishlist(data) {
    const ul = $('#wishlist-list');
    if (!ul || !data) return;
    ul.replaceChildren();
    if (!data.items?.length) { ul.innerHTML = '<li class="widget-empty">Wishlist is empty</li>'; return; }
    data.items.forEach(w => {
      const li = document.createElement('li');
      const a  = document.createElement('a');
      a.className = 'wish'; a.href = w.url;

      const cover = document.createElement('span'); cover.className = 'wish__cover';
      cover.style.backgroundImage    = `url(${w.cover})`;
      cover.style.backgroundSize     = 'cover';
      cover.style.backgroundPosition = 'center';

      const info = document.createElement('span'); info.className = 'wish__info';
      const name = document.createElement('span'); name.className = 'wish__name'; name.textContent = w.name;
      const pline = document.createElement('span'); pline.className = 'wish__price-line';

      if (w.discount_pct) {
        const p = document.createElement('span'); p.className = 'wish__price'; p.textContent = w.price ?? '—';
        const po = document.createElement('span'); po.className = 'wish__price-old'; po.textContent = w.price_original ?? '';
        const badge = document.createElement('span'); badge.className = 'wish__badge wish__badge--deal'; badge.textContent = `−${w.discount_pct}%`;
        pline.append(p, po, badge);
      } else if (w.unreleased) {
        const p = document.createElement('span'); p.className = 'wish__price'; p.textContent = '—';
        const badge = document.createElement('span'); badge.className = 'wish__badge wish__badge--soon'; badge.textContent = 'unreleased';
        pline.append(p, badge);
      } else {
        const p = document.createElement('span'); p.className = 'wish__price'; p.textContent = w.price ?? '—';
        pline.appendChild(p);
      }
      info.append(name, pline);
      a.append(cover, info);
      li.appendChild(a); ul.appendChild(li);
    });
  }

  async function loadWishlist() {
    const data = await apiGet('/api/steam/wishlist', { timeout: 10000 });
    if (data) renderWishlist(data);
  }

  // ─────────── news ───────────
  function fmtAge(age_min) {
    if (age_min < 60)   return `${age_min}m`;
    if (age_min < 1440) return `${Math.floor(age_min / 60)}h`;
    return `${Math.floor(age_min / 1440)}d`;
  }

  function renderNews(data, listId, timeId) {
    const ol = document.getElementById(listId);
    if (!ol || !data) return;
    ol.replaceChildren();
    if (!data.items?.length) { ol.innerHTML = '<li class="widget-empty">Nothing new here</li>'; return; }
    data.items.forEach(item => {
      const li = document.createElement('li'); li.className = 'news__item';
      const src = document.createElement('span'); src.className = 'news__src'; src.textContent = item.source;
      const a   = document.createElement('a');   a.className = 'news__title'; a.href = item.url;
      a.textContent = item.title;
      const openedKey = 'home-page.opened-news.v1';
      let opened = []; try { opened = JSON.parse(localStorage.getItem(openedKey) || '[]'); } catch {}
      if (opened.includes(item.url)) li.classList.add('is-opened');
      a.addEventListener('click', () => {
        const next = [item.url, ...opened.filter(url => url !== item.url)].slice(0, 200);
        localStorage.setItem(openedKey, JSON.stringify(next));
        li.classList.add('is-opened');
      });
      const t   = document.createElement('span'); t.className = 'news__time'; t.textContent = fmtAge(item.age_min);
      li.append(src, a, t); ol.appendChild(li);
    });
    const timeEl = document.getElementById(timeId);
    if (timeEl && data.refreshed_at) {
      const d = new Date(data.refreshed_at);
      timeEl.textContent = `refreshed ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    }
  }

  async function loadNews() {
    const [tech, games] = await Promise.all([
      apiGet('/api/news/tech',  { timeout: 15000 }),
      apiGet('/api/news/games', { timeout: 15000 }),
    ]);
    if (tech)  renderNews(tech,  'news-tech-list',  'news-tech-time');
    if (games) renderNews(games, 'news-games-list', 'news-games-time');
  }

  // ─────────── docker / homelab ───────────
  function renderDocker(d) {
    const ul = $('#docker-list');
    if (!ul || !d) return;

    const nums = $$('.docker__summary .docker__sum-num');
    if (nums[0]) { nums[0].dataset.countup = d.running; nums[0].textContent = d.running; }
    if (nums[1]) { nums[1].dataset.countup = d.stopped; nums[1].textContent = d.stopped; }
    if (nums[2]) nums[2].innerHTML = `${d.cpu}<small>%</small>`;
    if (nums[3]) nums[3].innerHTML = `${d.ram}<small>g</small>`;

    ul.innerHTML = d.containers.map(c => `
      <li class="docker__item">
        <span class="docker__item-dot ${c.status==='down'?'docker__item-dot--off':''}"></span>
        <span class="docker__item-name">${c.name}</span>
        <span class="docker__item-img">${c.image}</span>
        <span class="docker__item-up">${c.uptime}</span>
      </li>
    `).join('');
  }

  async function loadDocker() { renderDocker(await apiGet('/api/docker/list', { timeout: 8000 })); }

  // ─────────── weather ───────────
  // ─────────── search / private local launcher ───────────
  const BANGS = {
    g: q => 'https://www.google.com/search?q=' + encodeURIComponent(q),
    yt: q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q),
    w: q => 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(q),
    gh: q => 'https://github.com/search?q=' + encodeURIComponent(q),
    r: q => 'https://www.reddit.com/search/?q=' + encodeURIComponent(q),
    map: q => 'https://www.google.com/maps/search/' + encodeURIComponent(q),
    npm: q => 'https://www.npmjs.com/search?q=' + encodeURIComponent(q),
    so: q => 'https://stackoverflow.com/search?q=' + encodeURIComponent(q),
    mdn: q => 'https://developer.mozilla.org/en-US/search?q=' + encodeURIComponent(q),
  };
  const SEARCH_PROVIDERS = {
    duckduckgo: { label: 'DuckDuckGo', url: q => 'https://duckduckgo.com/?q=' + encodeURIComponent(q) },
    brave: { label: 'Brave Search', url: q => 'https://search.brave.com/search?q=' + encodeURIComponent(q) },
    startpage: { label: 'Startpage', url: q => 'https://www.startpage.com/sp/search?query=' + encodeURIComponent(q) },
    google: { label: 'Google', url: q => 'https://www.google.com/search?q=' + encodeURIComponent(q) },
  };
  const SEARCH_HISTORY_KEY = 'home-page.search-history.v1';

  function looksLikeAddress(value) {
    return /^(https?:\/\/|about:|file:|localhost(?::\d+)?(?:\/|$)|(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/|$))/i.test(value) && !/\s/.test(value);
  }

  function destinationFor(value) {
    const bang = value.match(/^!?(g|yt|w|gh|r|map|npm|so|mdn)\s+(.+)$/i);
    if (bang) return { url: BANGS[bang[1].toLowerCase()](bang[2]), kind: bang[1].toLowerCase() };
    if (looksLikeAddress(value)) {
      const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(value);
      return { url: hasScheme ? value : 'https://' + value, kind: 'address' };
    }
    const provider = SEARCH_PROVIDERS[state.searchProvider] || SEARCH_PROVIDERS.duckduckgo;
    return { url: provider.url(value), kind: provider.label };
  }

  function readSearchHistory() {
    if (!state.searchHistory) return [];
    try { return JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || '[]').slice(0, 6); }
    catch { return []; }
  }

  function rememberSearch(value) {
    if (!state.searchHistory) return;
    const items = readSearchHistory().filter(item => item.value !== value);
    items.unshift({ value, at: Date.now() });
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(items.slice(0, 6)));
  }

  function bindSearch() {
    const input = $('#search-input');
    const form = $('#search-form');
    const menu = $('#search-menu');
    const list = $('#search-menu-list');
    const providerLabel = $('#search-provider');
    let activeIndex = -1;
    const updateProvider = () => {
      const provider = SEARCH_PROVIDERS[state.searchProvider] || SEARCH_PROVIDERS.duckduckgo;
      providerLabel.textContent = looksLikeAddress(input.value.trim()) ? 'open address' : provider.label;
    };
    const renderMenu = () => {
      const query = input.value.trim().toLowerCase();
      const items = readSearchHistory().filter(item => !query || item.value.toLowerCase().includes(query));
      list.replaceChildren(); activeIndex = -1;
      items.forEach(item => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'search-menu__item';
        button.append(document.createTextNode(item.value));
        const meta = document.createElement('span');
        meta.textContent = destinationFor(item.value).kind;
        button.appendChild(meta);
        button.addEventListener('mousedown', event => { event.preventDefault(); input.value = item.value; form.requestSubmit(); });
        li.appendChild(button); list.appendChild(li);
      });
      menu.hidden = items.length === 0 || document.activeElement !== input;
    };
    document.addEventListener('keydown', event => {
      if (event.target === input) return;
      if (event.key === '/' || (event.key === 'k' && (event.metaKey || event.ctrlKey))) { event.preventDefault(); input.focus(); }
    });
    input.addEventListener('focus', renderMenu);
    input.addEventListener('blur', () => { menu.hidden = true; });
    input.addEventListener('input', () => { updateProvider(); renderMenu(); });
    input.addEventListener('keydown', event => {
      const items = $$('.search-menu__item', list);
      if (!items.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      activeIndex = event.key === 'ArrowDown' ? (activeIndex + 1) % items.length : (activeIndex - 1 + items.length) % items.length;
      items.forEach((item, index) => item.setAttribute('aria-selected', index === activeIndex ? 'true' : 'false'));
      input.value = items[activeIndex].firstChild.textContent; updateProvider();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = input.value.trim();
      if (!value) return;
      rememberSearch(value);
      window.location.assign(destinationFor(value).url);
    });
    updateProvider();
  }

  // ─────────── grouped workspace tabs ───────────
  function bindWorkspaceTabs() {
    const offlineToggle = $('#twitch-offline-toggle');
    offlineToggle?.addEventListener('click', () => {
      const workspace = offlineToggle.closest('[data-workspace]');
      const expanded = offlineToggle.getAttribute('aria-expanded') !== 'true';
      offlineToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      offlineToggle.textContent = expanded ? 'hide offline' : 'show offline';
      workspace?.setAttribute('data-show-offline', expanded ? 'true' : 'false');
    });
    $$('.workspace-tabs').forEach(tablist => {
      const workspace = tablist.closest('[data-workspace]');
      tablist.addEventListener('click', event => {
        const button = event.target.closest('[data-tab]');
        if (!button) return;
        $$('[data-tab]', tablist).forEach(tab => tab.setAttribute('aria-selected', tab === button ? 'true' : 'false'));
        $$('[data-pane]', workspace).forEach(pane => { pane.hidden = pane.dataset.enabled === 'false' || pane.dataset.pane !== button.dataset.tab; });
      });
    });
  }

  // ─────────── settings panel ───────────
  function bindPanel() {
    const panel = $('#panel');
    const open  = () => panel.setAttribute('aria-hidden', 'false');
    const close = () => panel.setAttribute('aria-hidden', 'true');
    $('#menu-btn').addEventListener('click', open);
    $$('[data-close]', panel).forEach(el => el.addEventListener('click', close));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    $$('[data-theme-set]').forEach(b => {
      b.addEventListener('click', () => { state.theme = b.dataset.themeSet; save(); apply(); });
    });
    $$('[data-profile-set]').forEach(b => {
      b.addEventListener('click', () => { state.profile = b.dataset.profileSet; save(); apply(); });
    });

    $$('[data-setting]', panel).forEach(el => {
      const key = el.dataset.setting;
      if (el.type === 'checkbox') el.checked = !!state[key];
      else el.value = state[key] ?? '';
      el.addEventListener('change', () => { state[key] = el.type === 'checkbox' ? el.checked : el.value; save(); apply(); });
      if (el.type === 'text') el.addEventListener('input', () => { state[key] = el.value; save(); apply(); });
    });

    $$('[data-toggle]', panel).forEach(el => {
      const key = el.dataset.toggle;
      el.checked = state.widgets[key] !== false;
      el.addEventListener('change', () => { state.widgets[key] = el.checked; save(); apply(); });
    });

    $('#reset-btn').addEventListener('click', () => {
      if (!confirm('reset all settings?')) return;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith('home-page.')) localStorage.removeItem(key);
      }
      Object.assign(state, structuredClone(defaults));
      applyZoneOrder('primary', DEFAULT_ORDERS.primary);
      applyZoneOrder('secondary', DEFAULT_ORDERS.secondary);
      save(); apply();
      renderQuicklinks();
      // re-bind panel after defaults restore
      $$('[data-setting]', panel).forEach(el => {
        const key = el.dataset.setting;
        if (el.type === 'checkbox') el.checked = !!state[key];
        else el.value = state[key] ?? '';
      });
    });

    renderQuicklinks();
    $('#ql-add-btn').addEventListener('click', () => {
      state.quicklinks.push({ label: '', url: '', color: '#a78bfa' });
      save();
      renderQuicklinks();
    });
  }

  // ─────────── quicklinks editor ───────────
  function renderQuicklinks() {
    const editor = $('#ql-editor');
    if (!editor) return;
    editor.replaceChildren();
    state.quicklinks.forEach((ql, i) => {
      const row = document.createElement('div'); row.className = 'ql-row';
      const lbl = document.createElement('input'); lbl.type = 'text'; lbl.placeholder = 'label'; lbl.className = 'input ql-row__lbl'; lbl.value = ql.label;
      const url = document.createElement('input'); url.type = 'text'; url.placeholder = 'url'; url.className = 'input ql-row__url'; url.value = ql.url;
      const col = document.createElement('input'); col.type = 'color'; col.className = 'ql-row__col'; col.value = ql.color;
      const del = document.createElement('button'); del.className = 'ql-row__del'; del.textContent = '✕';
      lbl.addEventListener('input', () => { state.quicklinks[i].label = lbl.value; save(); renderQuicklinks(); });
      url.addEventListener('input', () => { state.quicklinks[i].url = url.value; save(); renderQuicklinks(); });
      col.addEventListener('input', () => { state.quicklinks[i].color = col.value; save(); renderQuicklinks(); });
      del.addEventListener('click', () => { state.quicklinks.splice(i, 1); save(); renderQuicklinks(); });
      row.append(lbl, url, col, del); editor.appendChild(row);
    });
    // Render the actual quicklinks bar
    const ul = $('#quicklinks');
    if (ul) {
      ul.replaceChildren();
      state.quicklinks.filter(q => q.label && q.url).forEach(q => {
        const li = document.createElement('li');
        const a = document.createElement('a'); a.className = 'ql'; a.href = q.url; a.style.setProperty('--ql-c', q.color);
        const dot = document.createElement('span'); dot.className = 'ql__dot';
        a.append(dot, document.createTextNode(q.label));
        li.appendChild(a); ul.appendChild(li);
      });
    }
  }

  // ─────────── confetti ───────────
  const COLORS = ['#d97706','#f59e0b','#84cc16','#ef4444','#a78bfa','#22d3ee','#fb7185','#fbbf24','#22c55e'];
  function confetti(n = 80) {
    const stage = $('#confetti');
    const frag  = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.style.setProperty('--c', COLORS[i % COLORS.length]);
      s.style.setProperty('--r', `${Math.random() * 360}deg`);
      s.style.setProperty('--d', `${2 + Math.random() * 2.5}s`);
      s.style.left = `${Math.random() * 100}%`;
      s.style.animationDelay = `${Math.random() * 0.4}s`;
      s.style.width  = `${5  + Math.random() * 6}px`;
      s.style.height = `${10 + Math.random() * 10}px`;
      frag.appendChild(s);
      setTimeout(() => s.remove(), 5500);
    }
    stage.appendChild(frag);
  }

  // ─────────── cursor sparkles ───────────
  let lastSpark = 0;
  function onMove(e) {
    if (!state.cursor) return;
    const now = performance.now();
    if (now - lastSpark < 40) return;
    lastSpark = now;
    const s = document.createElement('div');
    s.className = 'spark';
    s.style.left = `${e.clientX - 3}px`;
    s.style.top  = `${e.clientY - 3}px`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 700);
  }

  // ─────────── easter eggs ───────────
  function bindEasterEggs() {
    let clicks = 0, lastClick = 0;
    $('.greeting__name').addEventListener('click', () => {
      const now = Date.now();
      if (now - lastClick > 1500) clicks = 0;
      lastClick = now; clicks++;
      if (clicks >= 5 && state.confetti) { confetti(120); clicks = 0; }
    });
    const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let pos = 0;
    document.addEventListener('keydown', e => {
      if (e.key.toLowerCase() === seq[pos].toLowerCase()) {
        if (++pos === seq.length) { pos = 0; if (state.confetti) confetti(200); }
      } else { pos = 0; }
    });
    document.addEventListener('mousemove', onMove);
  }

  // ─────────── colophon ───────────
  const QUOTES = [
    'if found, please return to firefox.',
    'no sponsors. no algorithm. only signal.',
    'a homepage, in the proper sense.',
    'set in fraunces, served warm.',
    'the cursor blinks. the world waits.',
    'today is a good day to refactor.',
    'localhost, made personal.',
    'rss is not dead. it just got quieter.',
    'a quiet desk, a warm terminal — three things on the list today, and the kettle just clicked off.',
    'the terminal never judges your typos.',
    'commit often. refactor bravely. ship with confidence.',
    'every great system started with a single import.',
    'some bugs whisper. others stare you in the face until 3am.',
    'the most elegant code is the code you never had to write.',
    'readme driven development — start with the story.',
    'your homelab is a love letter to yourself.',
    'containers are just very opinionated suitcases.',
    'the ssh session that never closes.',
    'git log is a time machine with accountability.',
    'docker-compose up — the modern equivalent of lighting a beacon.',
    'a fresh database is like a blank notebook.',
    'the best error message is the one you never see.',
    'documentation is a gift to your future self.',
  ];
  const DEKS = [
    'a quiet desk, a warm terminal — <span class="dek__accent">three things on the list today</span>, and the kettle just clicked off.',
    'the screen glows. the fans hum. <span class="dek__accent">all is right with the world.</span>',
    'another <span class="dek__accent">layer of abstraction</span> between you and the void.',
    'pixels arranged. <span class="dek__accent">fonts selected.</span> peace achieved.',
    'containers up. services green. <span class="dek__accent">nothing is on fire.</span>',
    'one more <span class="dek__accent">git push</span> before the coffee runs out.',
    'you are exactly where you need to be — <span class="dek__accent">in the terminal.</span>',
    'the only downtime today is <span class="dek__accent">for yourself.</span>',
    'no meetings. no alerts. <span class="dek__accent">just code.</span>',
    'a fresh branch. a blank screen. <span class="dek__accent">infinite possibility.</span>',
    'the build passed. the tests are green. <span class="dek__accent">the machine approves.</span>',
    'everything runs in containers — <span class="dek__accent">including your focus.</span>',
    'localhost:<span class="dek__accent">3000</span> — the most comforting port number.',
    'system uptime: healthy. <span class="dek__accent">mental uptime: pending.</span>',
    'the only 404 here is <span class="dek__accent">your motivation to close the lid.</span>',
  ];
  function rotateQuote() {
    const el = $('#colophon-quote');
    if (el) el.textContent = '— ' + QUOTES[Math.floor(Math.random() * QUOTES.length)];
    const dek = $('#dek');
    if (dek && !state.dek) dek.innerHTML = DEKS[Math.floor(Math.random() * DEKS.length)];
  }

  // ─────────── API lifecycle: loading / ready / stale / error ───────────
  const API_CACHE_KEY = 'home-page.api-cache.v1:';
  const API_TARGETS = {
    '/api/github/activity':['github'], '/api/spotify/data':['spotify'], '/api/discord/presence':['discord'],
    '/api/twitch/following':['twitch'], '/api/mc/status':['mc'], '/api/docker/list':['docker'],
    '/api/steam/recent':['steam'], '/api/steam/wishlist':['wishlist'],
    '/api/news/tech':['news-tech'], '/api/news/games':['news-games'],
  };
  const apiFailures = new Map();
  function setApiState(path, status, at = Date.now()) {
    (API_TARGETS[path] || []).forEach(key => {
      const card = document.querySelector(`[data-card="${key}"]`);
      if (!card) return;
      card.dataset.state = status;
      card.dataset.updated = String(at);
    });
  }
  function cachedApi(path) {
    try { return JSON.parse(localStorage.getItem(API_CACHE_KEY + path) || 'null'); } catch { return null; }
  }
  async function apiGet(path, { timeout = 4000 } = {}) {
    setApiState(path, 'loading');
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), timeout);
      const response = await fetch(path, { signal:ctl.signal, headers:{ accept:'application/json' } });
      clearTimeout(timer);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const entry = { at:Date.now(), data };
      try { localStorage.setItem(API_CACHE_KEY + path, JSON.stringify(entry)); } catch {}
      apiFailures.set(path, 0); setApiState(path, 'ready', entry.at);
      return data;
    } catch {
      apiFailures.set(path, (apiFailures.get(path) || 0) + 1);
      const cached = cachedApi(path);
      if (cached?.data) { setApiState(path, 'stale', cached.at); return cached.data; }
      setApiState(path, 'error'); return null;
    }
  }
  window.api = { get:apiGet };

  // ─────────── minecraft ───────────
  function renderMc(d) {
    if (!d) return;
    const card = $('[data-card="mc"]');
    if (!card) return;

    const dot = card.querySelector('.mc__status .live-dot');
    const lbl = card.querySelector('.mc__status-label');
    const png = card.querySelector('.mc__ping');

    if (!d.online) {
      dot && (dot.className = 'live-dot');
      lbl && (lbl.textContent = 'offline');
      png && (png.textContent = '—');
      return;
    }

    dot && (dot.className = 'live-dot live-dot--green');
    lbl && (lbl.textContent = 'online');
    png && (png.textContent = `${d.ping_ms}ms`);

    const lines = (d.description || '').split('\n');
    const m1 = card.querySelector('#mc-motd1');
    const m2 = card.querySelector('#mc-motd2');
    if (m1 && lines[0]) m1.textContent = lines[0];
    if (m2) m2.textContent = lines[1] || `${d.version?.name ?? '?'} · neoforge`;

    const numEl = card.querySelector('.mc__players-num [data-countup]');
    const maxEl = card.querySelector('.mc__players-max');
    if (numEl) { numEl.dataset.countup = d.players.online; numEl.textContent = d.players.online; }
    if (maxEl) maxEl.textContent = `/${d.players.max}`;

    const list   = card.querySelector('.mc__players-list');
    const sample = d.players.sample ?? [];
    if (list) {
      list.replaceChildren();
      if (sample.length === 0) {
        const li = document.createElement('li'); li.className = 'mc__pl-empty'; li.textContent = 'no one online';
        list.appendChild(li);
      } else {
        const palette = ['#a78bfa','#34d399','#fb7185','#fbbf24','#60a5fa','#f472b6'];
        sample.slice(0, 6).forEach((p, i) => {
          const li   = document.createElement('li');
          const skin = document.createElement('span');
          skin.className = 'mc__pl-skin'; skin.style.setProperty('--c1', palette[i % palette.length]);
          li.append(skin, document.createTextNode(p.name));
          list.appendChild(li);
        });
      }
    }

    // CPU/RAM bars
    const cpuBar = card.querySelector('#mc-cpu-bar');
    const cpuNum = card.querySelector('#mc-cpu');
    const ramBar = card.querySelector('#mc-ram-bar');
    const ramNum = card.querySelector('#mc-ram');
    if (d.cpu != null && cpuBar && cpuNum) {
      const w = Math.min(d.cpu, 100);
      cpuBar.style.setProperty('--w', w + '%');
      cpuNum.textContent = d.cpu + '%';
    }
    if (d.ram != null && ramBar && ramNum) {
      const limit = d.ram_limit || 16384;
      const w = Math.min(d.ram / limit * 100, 100);
      ramBar.style.setProperty('--w', w + '%');
      ramNum.textContent = d.ram >= 1024 ? Math.round(d.ram / 1024 * 10) / 10 + 'gb' : d.ram + 'mb';
    }
  }

  async function loadMc() { renderMc(await apiGet('/api/mc/status')); }

  // ─────────── github ───────────
  function renderGithub(d) {
    if (!d) return;
    const nums = $$('.gh__stat .gh__num');
    if (nums[0]) { nums[0].dataset.countup = d.today; nums[0].textContent = d.today; }
    if (nums[1]) { nums[1].dataset.countup = d.week;  nums[1].textContent = d.week; }
    if (nums[2]) { nums[2].dataset.countup = d.streak;nums[2].textContent = d.streak; }

    if (d.heatmap) buildHeatmap(d.heatmap);

    const ul = $('.gh__commits');
    if (!ul) return;
    ul.replaceChildren();
    (d.commits ?? []).slice(0, 8).forEach(c => {
      const li = document.createElement('li');
      const a  = document.createElement('a');
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      const main = document.createElement('span'); main.className = 'gh__commit-main';
      const msg = document.createElement('span'); msg.className = 'gh__msg'; msg.textContent = c.message;
      const details = document.createElement('span'); details.className = 'gh__commit-details';
      const sha = document.createElement('span'); sha.className = 'gh__sha'; sha.textContent = c.sha;
      const branch = document.createElement('span'); branch.className = 'gh__branch'; branch.textContent = c.branch || 'default';
      const time = document.createElement('time'); time.className = 'gh__time'; time.textContent = c.authored_at ? fmtTimeAgo(c.authored_at) : '';
      details.append(sha, branch, time); main.append(msg, details);
      const repo = document.createElement('span'); repo.className = 'gh__repo'; repo.textContent = c.repo;
      a.append(main, repo); li.appendChild(a); ul.appendChild(li);
    });

    // Update github link to user profile
    const link = $('[data-card="github"] .card__source--link');
    if (link) link.href = `https://github.com/${d.user ?? 'Fi3w0'}`;
  }

  async function loadGithub() { renderGithub(await apiGet('/api/github/activity', { timeout: 8000 })); }

  // ─────────── spotify ───────────
  function fmtMs(ms) {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function fmtTimeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const days = Math.floor(h / 24);
    return `${days}d ago`;
  }

  function renderSpotify(d) {
    if (!d) return;
    const card = $('[data-card="spotify"]');
    if (!card) return;

    const eyebrow = card.querySelector('.card__eyebrow');
    const link = card.querySelector('.spotify');
    const art = $('#sp-art');
    const title = $('#sp-title');
    const artist = $('#sp-artist');
    const album = $('#sp-album');
    const fill = $('#sp-fill');
    const cur = $('#sp-cur');
    const dur = $('#sp-dur');
    const eq = card.querySelector('.eq');
    const recentList = $('.recent-tracks__list');

    if (d.now && d.now.is_playing) {
      if (eyebrow) eyebrow.innerHTML = '<span class="live-dot live-dot--green"></span>now playing';
      if (art) {
        art.classList.toggle('no-art', !d.now.album_art_url);
        art.style.background = d.now.album_art_url
          ? `url(${d.now.album_art_url}) center/cover`
          : '';
      }
      if (title) title.textContent = d.now.song;
      if (artist) artist.textContent = d.now.artist;
      if (album) album.textContent = d.now.album;
      if (fill) fill.style.transform = 'scaleX(1)';
      if (cur) cur.textContent = 'LIVE';
      if (dur) dur.textContent = '';
      card.classList.add('spotify--playing');
      if (eq) eq.classList.add('eq--playing');
    } else {
      if (eyebrow) eyebrow.innerHTML = '<span class="live-dot live-dot--dim"></span>paused';
      if (art) art.style.background =
        'radial-gradient(120% 120% at 30% 20%, #f9a8d4 0%, transparent 55%), radial-gradient(140% 140% at 80% 80%, #4c1d95 0%, transparent 60%), linear-gradient(135deg, #831843 0%, #1e1b4b 100%)';
      if (title) title.textContent = d.now?.song ?? '—';
      if (artist) artist.textContent = d.now?.artist ?? '';
      if (album) album.textContent = d.now?.album ?? '';
      card.classList.remove('spotify--playing');
      if (eq) eq.classList.remove('eq--playing');
      if (fill) fill.style.transform = 'scaleX(0)';
      if (cur) cur.textContent = '0:00';
      if (dur) dur.textContent = '0:00';
    }

    const coverPalette = [
      ['#7c3aed','#ec4899'],['#0e7490','#22d3ee'],['#1e40af','#60a5fa'],
      ['#92400e','#fbbf24'],['#065f46','#6ee7b7'],['#7c2d12','#f97316'],
      ['#4c1d95','#a78bfa'],['#134e4a','#34d399'],
    ];
    if (recentList && d.recent?.length) {
      recentList.replaceChildren();
      d.recent.forEach((t, i) => {
        const li = document.createElement('li');
        const a = document.createElement(t.url ? 'a' : 'div');
        a.className = 'recent-track';
        if (t.url) { a.href = t.url; a.target = '_blank'; a.rel = 'noopener'; }
        const cover = document.createElement('span');
        cover.className = 'recent-tracks__cover';
        cover.classList.toggle('no-art', !t.album_art_url);
        if (t.album_art_url) {
          cover.style.background = `url(${t.album_art_url}) center/cover`;
        } else {
          const [c1, c2] = coverPalette[i % coverPalette.length];
          cover.style.setProperty('--c1', c1);
          cover.style.setProperty('--c2', c2);
        }
        const name = document.createElement('span');
        name.className = 'recent-tracks__name';
        name.textContent = t.song;
        const artEl = document.createElement('span');
        artEl.className = 'recent-tracks__artist';
        artEl.textContent = t.artist;
        const time = document.createElement('span');
        time.className = 'recent-tracks__time';
        time.textContent = fmtTimeAgo(t.played_at);
        a.append(cover, name, artEl, time);
        li.appendChild(a);
        recentList.appendChild(li);
      });
    }
  }

  async function loadSpotify() { renderSpotify(await apiGet('/api/spotify/data', { timeout: 8000 })); }

  // ─────────── twitch ───────────
  function fmtViewers(n) {
    return n >= 1000 ? (n / 1000).toFixed(1).replace('.0','') + 'k' : String(n);
  }

  function renderTwitch(streamers) {
    const ul = $('.streamers');
    if (!ul || !streamers) return;
    ul.replaceChildren();
    const summaryState = $('#twitch-summary-state');
    const summaryCount = $('#twitch-summary-count');
    if (!streamers.length) {
      if (summaryState) summaryState.textContent = 'No configured channels';
      if (summaryCount) summaryCount.textContent = '0 checked';
      ul.innerHTML = '<li class="widget-empty">No channels available</li>';
      return;
    }
    const palette = [
      ['#7c3aed','#ec4899'],['#0e7490','#22d3ee'],['#1e40af','#60a5fa'],
      ['#92400e','#fbbf24'],['#065f46','#6ee7b7'],['#7c2d12','#f97316'],
      ['#4c1d95','#a78bfa'],['#134e4a','#34d399'],
    ];
    streamers.forEach((s, i) => {
      const [c1, c2] = palette[i % palette.length];
      const li = document.createElement('li');
      li.dataset.offline = s.live ? 'false' : 'true';
      const a  = document.createElement('a');
      a.href = `https://twitch.tv/${s.login}`; a.target = '_blank'; a.rel = 'noopener';
      a.className = `streamer${s.live ? ' streamer--live' : ''}`;

      const av = document.createElement('span'); av.className = 'streamer__av';
      if (s.profile_image_url) {
        av.style.backgroundImage = `url(${s.profile_image_url})`;
        av.style.backgroundSize  = 'cover';
        av.style.backgroundPosition = 'center';
      } else {
        av.style.setProperty('--c1', c1); av.style.setProperty('--c2', c2);
      }

      const main = document.createElement('span'); main.className = 'streamer__main';
      const name = document.createElement('span'); name.className = 'streamer__name'; name.textContent = s.display_name;
      const game = document.createElement('span'); game.className = 'streamer__game';
      if (s.live && s.game) {
        const h = s.duration_min ? `${Math.floor(s.duration_min/60)}h ${s.duration_min%60}m` : '';
        game.textContent = s.game + (h ? ` · ${h}` : '');
      } else {
        game.textContent = s.game ? `last category · ${s.game}` : 'channel offline';
      }
      main.append(name, game);
      if (s.title) {
        const title = document.createElement('span'); title.className = 'streamer__title';
        title.textContent = s.title;
        main.appendChild(title);
      }

      const vw = document.createElement('span');
      vw.className = `streamer__viewers${s.live ? '' : ' streamer__viewers--off'}`;
      if (s.live) {
        const dot = document.createElement('span'); dot.className = 'live-dot';
        vw.append(dot, document.createTextNode(fmtViewers(s.viewers ?? 0)));
      } else { vw.textContent = 'quiet'; }

      a.append(av, main, vw); li.appendChild(a); ul.appendChild(li);
    });

    const liveN = streamers.filter(s => s.live).length;
    const liveWorkspace = ul.closest('[data-workspace]');
    const offlineToggle = $('#twitch-offline-toggle');
    if (liveN === 0) {
      liveWorkspace?.setAttribute('data-no-live', 'true');
      liveWorkspace?.setAttribute('data-show-offline', 'true');
      if (offlineToggle) { offlineToggle.setAttribute('aria-expanded','true'); offlineToggle.textContent = 'hide offline'; }
    } else {
      liveWorkspace?.removeAttribute('data-no-live');
      if (offlineToggle?.getAttribute('aria-expanded') !== 'true') liveWorkspace?.removeAttribute('data-show-offline');
    }
    const cnt = $('#twitch-live-count'); if (cnt) cnt.textContent = String(liveN);
    if (summaryState) {
      summaryState.textContent = liveN
        ? `${liveN} channel${liveN === 1 ? '' : 's'} live right now`
        : 'Quiet across your followed channels';
    }
    if (summaryCount) summaryCount.textContent = `${streamers.length} checked`;
  }

  async function loadTwitch() { renderTwitch(await apiGet('/api/twitch/following', { timeout: 6000 })); }

  // ─────────── discord ───────────
  const DISCORD_ACT_TYPES = ["playing", "streaming", "listening", "watching", "custom", "competing"];
  const DISCORD_JOURNAL_KEY = 'home-page.discord-journal.v1';

  function readDiscordJournal() {
    try {
      const value = JSON.parse(localStorage.getItem(DISCORD_JOURNAL_KEY) || '[]');
      return Array.isArray(value) ? value.slice(0, 12) : [];
    } catch { return []; }
  }

  function fmtMinutes(minutes) {
    const value = Math.max(0, Math.round(Number(minutes) || 0));
    if (value < 60) return `${value}m`;
    const hours = Math.floor(value / 60);
    const rest = value % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }

  function discordJournalSnapshot(d) {
    const current = d.current_activities?.[0];
    const recent = d.last_activity;
    let label = d.status || 'offline';
    let name = 'No activity reported';
    if (current) {
      label = current.label || DISCORD_ACT_TYPES[current.type] || 'playing';
      name = [current.name, current.details].filter(Boolean).join(' · ');
    } else if (d.spotify) {
      label = 'listening';
      name = [d.spotify.song, d.spotify.artist].filter(Boolean).join(' · ');
    } else if (recent) {
      label = `last ${recent.label || 'activity'}`;
      name = recent.name || 'Recent activity';
    }
    const status = d.status || 'offline';
    const trimmedName = String(name).slice(0, 96);
    return { signature: `${status}|${label}|${trimmedName}`, status, label, name: trimmedName, at: Date.now() };
  }

  function updateDiscordJournal(d) {
    const journal = readDiscordJournal();
    const snapshot = discordJournalSnapshot(d);
    const changed = journal[0]?.signature !== snapshot.signature;
    if (changed) journal.unshift(snapshot);
    const next = journal.slice(0, 12);
    if (changed) try { localStorage.setItem(DISCORD_JOURNAL_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function renderDiscordJournal(d) {
    const list = $('#discord-journal-list');
    const summary = $('#discord-journal-summary');
    if (!list) return;
    const entries = updateDiscordJournal(d);
    list.replaceChildren();
    if (summary) summary.textContent = `${entries.length} change${entries.length === 1 ? '' : 's'} · local only`;
    entries.slice(0, 5).forEach(entry => {
      const li = document.createElement('li');
      const dot = document.createElement('span'); dot.className = 'discord__journal-dot'; dot.dataset.status = entry.status;
      const main = document.createElement('span'); main.className = 'discord__journal-main';
      const title = document.createElement('span'); title.className = 'discord__journal-title'; title.textContent = entry.label;
      const detail = document.createElement('span'); detail.className = 'discord__journal-detail'; detail.textContent = entry.name;
      const time = document.createElement('time'); time.className = 'discord__journal-time'; time.textContent = fmtTimeAgo(new Date(entry.at).toISOString());
      main.append(title, detail); li.append(dot, main, time); list.appendChild(li);
    });
  }

  function renderDiscord(d) {
    if (!d) return;
    const nameEl = $('#discord-name');
    const preEl  = $('#discord-presence');
    const actLbl = $('#discord-act-label');
    const actNm  = $('#discord-act-name');
    const actDet = $('#discord-act-detail');
    const av     = $('#discord-avatar');
    const lastEl = $('#discord-last');
    const tl     = $('#discord-timeline');
    const statusText = $('#discord-status-text');
    const statusNote = $('#discord-status-note');
    const historySummary = $('#discord-history-summary');

    if (nameEl) nameEl.textContent = d.display_name || d.username;
    if (preEl) {
      preEl.dataset.presence = d.status;
      preEl.style.background = "";
    }
    if (av && d.avatar_url) {
      av.style.backgroundImage = `url(${d.avatar_url})`;
      av.style.backgroundSize  = "cover";
      av.style.backgroundPosition = "center";
    }

    const act = d.current_activities?.[0];
    const activityCount = (d.current_activities?.length ?? 0) + (d.spotify ? 1 : 0);
    if (statusText) {
      statusText.textContent = d.status || 'offline';
      statusText.dataset.status = d.status || 'offline';
    }
    if (statusNote) {
      if (activityCount) {
        statusNote.textContent = `${activityCount} active signal${activityCount === 1 ? '' : 's'}`;
      } else if (d.last_activity?.time_ago) {
        statusNote.textContent = `last active ${d.last_activity.time_ago}`;
      } else {
        statusNote.textContent = 'no active sessions';
      }
    }

    if (actLbl && act) {
      actLbl.textContent = act.label || DISCORD_ACT_TYPES[act.type] || "playing";
    } else if (actLbl) {
      actLbl.textContent = d.spotify ? "listening" : "—";
    }

    if (actNm && act) {
      let t = act.name || "";
      if (act.duration) t += ` · ${act.duration}`;
      actNm.textContent = t;
    } else if (actNm) {
      actNm.textContent = "";
    }

    if (actDet && act?.details) actDet.textContent = act.details;
    else if (actDet && d.spotify) actDet.textContent = `${d.spotify.song} — ${d.spotify.artist}`;
    else if (actDet) actDet.textContent = "";

    if (lastEl) {
      if (d.last_activity) {
        const la = d.last_activity;
        lastEl.textContent = `${la.label} — ${la.name} · ${la.duration}m · ${la.time_ago}`;
      } else {
        lastEl.textContent = "No recent activity recorded";
      }
    }

    if (tl && d.longest_activities?.length) {
      tl.replaceChildren();
      const totalMinutes = d.longest_activities.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
      const maxMinutes = Math.max(...d.longest_activities.map(item => Number(item.duration) || 0), 1);
      if (historySummary) {
        const count = d.longest_activities.length;
        historySummary.textContent = `${count} session${count === 1 ? '' : 's'} · ${fmtMinutes(totalMinutes)} tracked`;
      }
      d.longest_activities.forEach(h => {
        const li = document.createElement('li');
        li.style.setProperty('--activity-width', `${Math.max(8, Math.round((Number(h.duration) || 0) / maxMinutes * 100))}%`);
        const tm = document.createElement('span'); tm.className = 'discord__t-time'; tm.textContent = fmtMinutes(h.duration);
        const ic = document.createElement('span'); ic.className = 'discord__t-icon'; ic.textContent = h.label === "listening" ? "♪" : "›";
        const tx = document.createElement('span'); tx.className = 'discord__t-text';
        const activityTitle = document.createElement('span'); activityTitle.className = 'discord__t-title';
        activityTitle.textContent = `${h.label} · ${h.name}`;
        const activityAge = document.createElement('span'); activityAge.className = 'discord__t-age';
        activityAge.textContent = h.time_ago || '';
        tx.append(activityTitle, activityAge);
        li.append(tm, ic, tx); tl.appendChild(li);
      });
    } else if (tl) {
      tl.replaceChildren();
      if (historySummary) historySummary.textContent = 'no tracked sessions';
    }
    renderDiscordJournal(d);
  }

  async function loadDiscord() { renderDiscord(await apiGet('/api/discord/presence', { timeout: 6000 })); }

  // ─────────── steam ───────────
  function fmtLastPlayed(ts) {
    if (!ts) return null;
    const diff = Math.floor((Date.now() / 1000 - ts) / 86400);
    if (diff === 0) return 'today';
    if (diff === 1) return 'yesterday';
    if (diff < 7)  return `${diff}d ago`;
    if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
    return `${Math.floor(diff / 30)}mo ago`;
  }

  function renderSteam(data) {
    const ul = $('.steam-list');
    if (!ul || !data) return;
    const footer = $('.steam-list__footer');
    ul.replaceChildren();
    if (!data.games?.length) {
      ul.innerHTML = '<li class="widget-empty">No recent games</li>';
      if (footer) footer.hidden = true;
      return;
    }
    const maxH = Math.max(...data.games.map(g => g.hours_total), 1);
    data.games.forEach(g => {
      const li = document.createElement('li');
      const a  = document.createElement('a');
      a.className = 'steam-game'; a.href = g.url;

      const cover = document.createElement('span'); cover.className = 'steam-game__cover';
      cover.style.backgroundImage    = `url(${g.cover})`;
      cover.style.backgroundSize     = 'cover';
      cover.style.backgroundPosition = 'center';

      const main = document.createElement('span'); main.className = 'steam-game__main';
      const name = document.createElement('span'); name.className = 'steam-game__name'; name.textContent = g.name;
      const sub  = document.createElement('span'); sub.className  = 'steam-game__sub';
      const when = fmtLastPlayed(g.last_played);
      if (g.hours_2weeks) {
        sub.textContent = `${g.hours_2weeks}h recently · ${g.hours_total}h total`;
      } else if (when) {
        sub.textContent = `${when} · ${g.hours_total}h total`;
      } else {
        sub.textContent = `${g.hours_total}h total`;
      }
      main.append(name, sub);

      const bar  = document.createElement('span'); bar.className = 'steam-game__bar';
      const fill = document.createElement('span'); fill.style.setProperty('--w', `${Math.round(g.hours_total / maxH * 100)}%`);
      bar.appendChild(fill);

      a.append(cover, main, bar); li.appendChild(a); ul.appendChild(li);
    });

    const roundHours = value => Math.round(value * 10) / 10;
    const recentHours = roundHours(data.games.reduce((sum, game) => sum + (Number(game.hours_2weeks) || 0), 0));
    const shelfHours = roundHours(data.games.reduce((sum, game) => sum + (Number(game.hours_total) || 0), 0));
    const recentCount = $('#steam-recent-count');
    const recentHoursEl = $('#steam-recent-hours');
    const libraryHoursEl = $('#steam-library-hours');
    if (recentCount) recentCount.textContent = String(data.games.length);
    if (recentHoursEl) recentHoursEl.textContent = `${recentHours}h`;
    if (libraryHoursEl) libraryHoursEl.textContent = `${shelfHours}h`;
    if (footer) footer.hidden = false;

    const achEl = $('#steam-ach');
    const achievement = achEl?.closest('.steam-list__achievement');
    if (achEl && data.achievement) {
      achEl.textContent = data.achievement;
      if (achievement) achievement.hidden = false;
    } else if (achievement) {
      achievement.hidden = true;
    }
  }

  async function loadSteam() { renderSteam(await apiGet('/api/steam/recent', { timeout: 8000 })); }

  // ─────────── visibility-aware provider scheduler ───────────
  const providerTimers = new Set();
  function failureDelay(paths, base) {
    const failures = Math.max(0, ...paths.map(path => apiFailures.get(path) || 0));
    return Math.min(base * Math.pow(2, Math.min(failures, 4)), 30 * 60_000);
  }
  function scheduleProvider(run, paths, base) {
    let stopped = false;
    const tick = async () => {
      if (!document.hidden) await run();
      if (!stopped) {
        const timer = setTimeout(tick, document.hidden ? base : failureDelay(paths, base));
        providerTimers.add(timer);
      }
    };
    tick();
    return () => { stopped = true; };
  }
  function startProviders() {
    scheduleProvider(loadMc, ['/api/mc/status'], 30_000);
    scheduleProvider(loadSpotify, ['/api/spotify/data'], 30_000);
    scheduleProvider(loadDiscord, ['/api/discord/presence'], 60_000);
    scheduleProvider(loadTwitch, ['/api/twitch/following'], 90_000);
    scheduleProvider(loadGithub, ['/api/github/activity'], 5 * 60_000);
    scheduleProvider(loadSteam, ['/api/steam/recent'], 15 * 60_000);
    scheduleProvider(loadWishlist, ['/api/steam/wishlist'], 30 * 60_000);
    scheduleProvider(loadNews, ['/api/news/tech','/api/news/games'], 15 * 60_000);
    scheduleProvider(loadDocker, ['/api/docker/list'], 30_000);
    scheduleProvider(pingHealth, ['/api/health'], 30_000);
  }
  let wasHidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasHidden = true; return; }
    if (wasHidden) {
      wasHidden = false;
      Promise.allSettled([loadMc(), loadSpotify(), loadDiscord(), loadTwitch(), loadGithub(), loadSteam(), loadWishlist(), loadNews(), loadDocker(), pingHealth()]);
    }
  });

  async function pingHealth() {
    const el = $('#last-sync');
    const health = await apiGet('/api/health', { timeout:2500 });
    if (el) el.textContent = health?.ok ? 'just now · api ok' : 'offline · cached view';
  }

  // ─────────── five-minute dim-home mode ───────────
  function bindIdleMode() {
    let timer;
    const wake = () => {
      document.documentElement.removeAttribute('data-idle');
      clearTimeout(timer);
      timer = setTimeout(() => document.documentElement.setAttribute('data-idle','on'), 5 * 60_000);
    };
    ['pointerdown','keydown','wheel','touchstart'].forEach(type => document.addEventListener(type, wake, { passive:true }));
    wake();
  }

  // ─────────── init ───────────
  function init() {
    loadLayout();   // restore saved widget order before first reflow
    apply();
    updateClock();
    setInterval(updateClock, 1000);
    setInterval(updateGreeting, 60_000);
    buildHeatmap();
    bindPanel();
    bindWorkspaceTabs();
    bindSearch();
    bindEditMode();
    bindIdleMode();
    setTimeout(animateCountUps, 350);

    startProviders();

  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
