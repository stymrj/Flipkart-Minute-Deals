/*!
 * PriceDrop Hunter for Flipkart Minutes
 * Runs as a bookmarklet or userscript on flipkart.com, with your own session and pincode.
 */
(function () {
  'use strict';
  const BUILD = { version: '2.3.0' };
  const RELEASE_URL = 'https://satyamraj.in/Flipkart-Minute-Deals/';
  function isNewerVersion(candidate, current) {
    const valid = /^\d+\.\d+\.\d+$/;
    if (typeof candidate !== 'string' || typeof current !== 'string' || !valid.test(candidate) || !valid.test(current)) return false;
    const incoming = candidate.split('.').map(Number), running = current.split('.').map(Number);
    for (let i = 0; i < 3; i++) if (incoming[i] !== running[i]) return incoming[i] > running[i];
    return false;
  }
  const previous = window.__FKM__;
  let previousToken = '';
  if (previous) {
    const running = previous.build && previous.build.version;
    if (running === BUILD.version || isNewerVersion(running, BUILD.version)) { previous.toggle(); return; }
    // Older panel in this tab: replace it with this release.
    previousToken = previous.takeUpdateToken?.() || '';
    if (previous.destroy) previous.destroy();
    else {
      previous.hide();
      document.getElementById('fkm-host')?.remove();
      for (const el of document.body.children) if (el.shadowRoot?.querySelector('.f[title^="Open PriceDrop Hunter"]')) { el.remove(); break; }
      delete window.__FKM__;
    }
  }
  // The page's own window (a userscript sandbox wraps `window`).
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  // ───────────────────────── Catalogue ─────────────────────────
  // Flipkart Minutes categories: [page address, name]. Read from the Minutes store page.
  const GROUPS = [
    { id: 'fresh', name: 'Fresh, Meat & Fish', subs: [['/hyperlocal/Vegetables/pr?sid=hloc%2F0072&marketplace=HYPERLOCAL&param=19372648&BU=Minutes', 'Vegetables'], ['/hyperlocal/Fruits/pr?sid=hloc%2F0071&marketplace=HYPERLOCAL&param=23846385&BU=Minutes', 'Fruits'], ['/hyperlocal/hloc/3106/pr?sid=hloc%2F7n35&marketplace=HYPERLOCAL&param=22222111111&BU=Minutes', 'Meat & Fish']] },
    { id: 'staples', name: 'Atta, Rice, Oil & Masala', subs: [['/hyperlocal/Atta-Rice-Dal/pr?sid=hloc%2F0003&marketplace=HYPERLOCAL&param=29468594&BU=Minutes', 'Atta, Rice & Dal'], ['/hyperlocal/Oil-Ghee-Masala/pr?sid=hloc%2F0009&marketplace=HYPERLOCAL&param=193737489&BU=Minutes', 'Oil, Ghee & Masala'], ['/hyperlocal/hloc/1901/pr?sid=hloc%2F0019%2F1901&marketplace=HYPERLOCAL&param=9019423333&BU=Minutes', 'Dry Fruits']] },
    { id: 'bakery', name: 'Bakery & Biscuits', subs: [['/hyperlocal/Bakery-Biscuits/pr?sid=hloc%2F0006&marketplace=HYPERLOCAL&param=653330001111&BU=Minutes', 'Bakery & Biscuits'], ['/hyperlocal/hloc/3002/pr?sid=hloc%2F0030%2F3002&marketplace=HYPERLOCAL&param=2365748&BU=Minutes', 'Breads & Buns']] },
    { id: 'snacks', name: 'Snacks & Sweets', subs: [['/hyperlocal/Chips-Namkeen/pr?sid=hloc%2F0010&marketplace=HYPERLOCAL&param=99900344444&BU=Minutes', 'Chips & Namkeen'], ['/hyperlocal/Fruits/pr?sid=hloc%2F0065&marketplace=HYPERLOCAL&param=886633300222&BU=Minutes', 'Chocolates'], ['/hyperlocal/hloc/2001/pr?sid=hloc%2F0020%2F2001&marketplace=HYPERLOCAL&param=663636626262&BU=Minutes', 'Instant Noodles'], ['/hyperlocal/hloc/0806/pr?sid=hloc%2F0081%2F0806&marketplace=HYPERLOCAL&param=9000333333&BU=Minutes', 'Sweets & Mithai'], ['/hyperlocal/Sauces-Spreads/pr?sid=hloc%2F0021&marketplace=HYPERLOCAL&param=177899002211&BU=Minutes', 'Sauces & Spreads'], ['/hyperlocal/IceCream-Desserts/pr?sid=hloc%2F0034&marketplace=HYPERLOCAL&param=199800233&BU=Minutes', 'Ice Cream']] },
    { id: 'drinks', name: 'Drinks', subs: [['/hyperlocal/ColdDrinks-Juices/pr?sid=hloc%2F0007&marketplace=HYPERLOCAL&param=99887444&BU=Minutes', 'Cold Drinks & Juices'], ['/hyperlocal/Tea-Coffee-Milk-Drinks/pr?sid=hloc%2F0011&marketplace=HYPERLOCAL&param=141199888&BU=Minutes', 'Tea, Coffee & Milk Drinks']] },
    { id: 'care', name: 'Personal Care', subs: [['/hyperlocal/Fruits/pr?sid=hloc%2F0056&marketplace=HYPERLOCAL&param=811674322&BU=Minutes', 'Bath & Body'], ['/hyperlocal/Fruits/pr?sid=hloc%2F0044&marketplace=HYPERLOCAL&param=811632217&BU=Minutes', 'Hair Care'], ['/hyperlocal/Fruits/pr?sid=hloc%2Furkm&marketplace=HYPERLOCAL&param=4555321789&BU=Minutes', 'Makeup'], ['/hyperlocal/Fruits/pr?sid=hloc%2F6a5o&marketplace=HYPERLOCAL&param=87678909&BU=Minutes', 'Fragrances'], ['/hyperlocal/Fruits/pr?sid=hloc%2Fqbq2&marketplace=HYPERLOCAL&param=32117834&BU=Minutes', 'Feminine Hygiene'], ['/hyperlocal/Fruits/pr?sid=hloc%2Fzgt0&marketplace=HYPERLOCAL&param=63325589&BU=Minutes', 'Sexual Wellness'], ['/grocery/pr?marketplace=HYPERLOCAL&sort=discount&sid=73z&p[]=facets.category[]=73z/njl&p[]=facets.category[]=73z/njl/07d/', 'Health & First Aid']] },
    { id: 'baby', name: 'Baby Care', subs: [['/hyperlocal/Fruits/pr?sid=hloc%2F0001&marketplace=HYPERLOCAL&param=811654222&BU=Minutes', 'Baby Care']] },
    { id: 'home', name: 'Home & Cleaning', subs: [['/hyperlocal/Cleaning-Essentials/pr?sid=hloc%2F0025&marketplace=HYPERLOCAL&param=31191665&BU=Minutes', 'Cleaning Essentials'], ['/hyperlocal/Kitchen/pr?sid=hloc%2F0048&marketplace=HYPERLOCAL&param=311907865&BU=Minutes', 'Kitchen Tools'], ['/hyperlocal/Toys-Games/pr?sid=hloc%2F0047&marketplace=HYPERLOCAL&param=38879906&BU=Minutes', 'Home Furnishing'], ['/hyperlocal/Toys-Games/pr?sid=hloc%2F0082&marketplace=HYPERLOCAL&param=38879906&BU=Minutes', 'Pooja Needs'], ['/hyperlocal/PetCare/pr?sid=hloc%2F0029&marketplace=HYPERLOCAL&param=189995342&BU=Minutes', 'Pet Care'], ['/hyperlocal/hloc/4901/pr?sid=hloc%2F0049%2F4901&marketplace=HYPERLOCAL&sort=discount', 'Paan Corner'], ['/hyperlocal/Electircals-Tools/pr?sid=hloc%2F0043&marketplace=HYPERLOCAL&param=311927765&BU=Minutes', 'Electricals & Batteries'], ['/hyperlocal/School-Supplies/pr?sid=hloc%2F0016&marketplace=HYPERLOCAL&param=3999087&BU=Minutes', 'Stationery']] },
    { id: 'tech', name: 'Electronics', subs: [['/hyperlocal/Electronics%20and%20Gadgets/pr?sid=hloc%2F0038&marketplace=HYPERLOCAL&param=188299076&BU=Minutes', 'Electronics & Gadgets'], ['/hyperlocal/Speakers%20nd%20Earphones/pr?sid=hloc%2F0039&marketplace=HYPERLOCAL&param=7994332167&BU=Minutes', 'Audio & Wearables'], ['/hyperlocal/Fruits/pr?sid=hloc%2Fi6ba&marketplace=HYPERLOCAL&param=3552677&BU=Minutes', 'Mobiles'], ['/hyperlocal/Mobile-Accessories/pr?sid=hloc%2F0040&marketplace=HYPERLOCAL&sort=discount', 'Mobile Accessories']] },
    { id: 'toys', name: 'Toys & Games', subs: [['/hyperlocal/Toys-Games/pr?sid=hloc%2F0028&marketplace=HYPERLOCAL&param=38879906&BU=Minutes', 'Toys & Games']] },
    { id: 'sports', name: 'Sports & Fitness', subs: [['/hyperlocal/Sports-Fitness/pr?sid=hloc%2F0036&marketplace=HYPERLOCAL&sort=discount', 'Sports & Fitness']] },
    { id: 'fashion', name: 'Fashion Accessories', subs: [['/hyperlocal/Fashion-Accessories/pr?sid=hloc%2F0026&marketplace=HYPERLOCAL&sort=discount', 'Fashion Accessories']] }
  ];

  const EXCLUDED = ['back cover', 'case cover', 'phone cover', 'mobile cover', 'phone case', 'screen guard', 'tempered glass'];

  // ───────────────────────── Utils ─────────────────────────
  const $inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
  // Live data can only be read from the store's own site, inside your logged-in tab.
  const OFFSITE = !/(^|\.)flipkart\.com$/.test(location.hostname);

  const KEY = 'fkm_v2';
  let retired = false;
  const defaults = {
    themeChoice: 'light', view: 'grid', sort: 'disc', minDisc: 50, discountBands: [], maxPrice: 0, priceBand: [], depth: 3,
    stockOnly: true, groups: GROUPS.map(g => g.id), favs: [], hidden: [], list: {}, prices: {}, lastScan: 0
  };
  let store;
  try { store = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { store = Object.assign({}, defaults); }
  const save = () => { if (!retired) try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* quota/private mode */ } };
  store.groups = (store.groups || []).filter(id => GROUPS.some(g => g.id === id));
  if (!store.groups.length) store.groups = defaults.groups.slice();
  delete store.auto; // every scan is started by hand
  if (store.v !== 4 && !(store.v >= 5)) { store.groups = GROUPS.map(g => g.id); store.sort = 'disc'; store.depth = 3; }
  // v5: the advanced workspace (light theme, discount and price bands, scan presets).
  if (!(store.v >= 5)) {
    const bandIds = { u50: 'under50', 50: 'under100', 100: 'under200', 200: 'under500', 500: 'above500' };
    store.priceBand = [].concat(store.bands || []).map(id => bandIds[id]).filter(Boolean);
    delete store.bands; delete store.theme;
    store.minDisc = defaults.minDisc; store.discountBands = []; store.maxPrice = 0; store.themeChoice = 'light';
    store.v = 5; save();
  }

  // ───────────────────────── Flipkart API ─────────────────────────
  // Flipkart keeps the Minutes delivery pincode in localStorage ("mypin"). Never send a different one:
  // Flipkart would switch the session to that address.
  // Minutes delivery pincode, read from wherever Flipkart saved it: the page's own
  // session state first, then cookies, then storage. Never invent one: with no saved
  // pincode the scan stops and asks the user to set their address.
  function activePincode() {
    // After an address change Flipkart updates "mypin" before the page state, so it wins.
    try { const pin = localStorage.getItem('mypin'); if (/^[1-9][0-9]{5}$/.test(pin || '')) return pin; } catch (e) { /* storage unavailable */ }
    try {
      const st = W.__INITIAL_STATE__ || window.__INITIAL_STATE__;
      if (st) {
        const mw = st.multiWidgetState || {};
        const pc = (mw.pincode && (mw.pincode.pincode || mw.pincode.systemPincode)) ||
          (mw.appContext && mw.appContext.meta && mw.appContext.meta.pc) ||
          (st.pageDataResponse && st.pageDataResponse.pageData && st.pageDataResponse.pageData.pageContext && st.pageDataResponse.pageData.pageContext.pincode) ||
          (st.pageData && st.pageData.pageContext && st.pageData.pageContext.pincode);
        if (pc && /^[0-9]{6}$/.test(String(pc))) return String(pc);
      }
    } catch (e) { /* fall through to cookies/storage */ }
    try {
      const m = document.cookie.match(/(?:^|;\s*)(?:pincode|snPincode|deliveryPincode)=([0-9]{6})/i);
      if (m) return m[1];
    } catch (e) { /* fall through */ }
    try { return localStorage.getItem('mypin') || localStorage.getItem('pincode') || ''; } catch (e) { return ''; }
  }
  // Session ids Flipkart attaches to page requests, when the page exposes them.
  function requestContext() {
    const ctx = { type: 'BROWSE_PAGE' };
    try {
      const st = W.__INITIAL_STATE__ || window.__INITIAL_STATE__;
      const rc = st && ((st.multiWidgetState && st.multiWidgetState.pageDataResponse && st.multiWidgetState.pageDataResponse.requestContext) || (st.pageDataResponse && st.pageDataResponse.requestContext) || st.requestContext);
      if (rc) { if (rc.ssid) ctx.ssid = rc.ssid; if (rc.sqid) ctx.sqid = rc.sqid; }
    } catch (e) { /* optional */ }
    return ctx;
  }
  function fkLocCheck() { return !!activePincode(); }
  function sanitizeUri(u) {
    return u.replace(/(sid=)([^&]*)/, (_, p, v) => p + v.replace(/\//g, '%2F'));
  }
  const FKUA = /Mobi|Android/i.test(navigator.userAgent) ? ' FKUA/msite/0.0.4/msite/Mobile' : ' FKUA/website/42/website/Desktop';
  let dc = '1', noLocation = false;
  async function fetchRome(uri, signal, redirects) {
    const pin = activePincode();
    if (!pin) { noLocation = true; return null; }
    const body = {
      pageUri: sanitizeUri(uri),
      pageContext: { trackingContext: { context: { eVar51: 'neo/merchandising', eVar61: 'creative_card' } }, networkSpeed: 4750 },
      requestContext: requestContext(),
      locationContext: { pincode: +pin || pin, changed: false }
    };
    let ua = navigator.userAgent;
    if (ua.indexOf('FKUA/') < 0) ua += FKUA;
    let lastErr;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (signal.stop) throw new Error('stopped');
      const tried = dc;
      try {
        const r = await W.fetch('https://' + tried + '.rome.api.flipkart.com/api/4/page/fetch?cacheFirst=false', {
          method: 'POST', mode: 'cors', credentials: 'include',
          headers: { accept: '*/*', 'accept-language': 'en-US,en;q=0.9', 'content-type': 'application/json', flipkart_secure: 'true', 'x-user-agent': ua },
          body: JSON.stringify(body)
        });
        if (r.status === 406) { // "DC Change": this pincode lives in another data centre, retry there
          const j = await r.json().catch(() => null);
          const id = j && j.RESPONSE && j.RESPONSE.id;
          if (id && String(id) !== tried) { dc = String(id); continue; }
          return null;
        }
        if (r.status === 429 || r.status >= 500) { if (S.diag) S.diag.rateLimited++; throw new Error('HTTP ' + r.status); }
        if (r.status === 401 || r.status === 403) { if (S.diag) S.diag.loggedOut = true; return null; }
        if (!r.ok) return null;
        const json = await r.json();
        const red = json && json.RESPONSE && json.RESPONSE.pageMeta && json.RESPONSE.pageMeta.redirectionObject;
        if (red && /hyperlocal-preview/.test(red.url || '')) noLocation = true;
        // Empty page with a redirect: follow it (at most twice), like the store does.
        const slots = json && json.RESPONSE && json.RESPONSE.slots;
        if ((!slots || !slots.length) && red && red.url && !/hyperlocal-preview/.test(red.url) && (redirects || 0) < 2) {
          let target = red.url;
          if (/^https?:\/\//.test(target)) { try { const u = new URL(target); target = u.pathname + u.search; } catch (e) { target = target.replace(/^https?:\/\/[^/]+/, ''); } }
          if (target && target !== sanitizeUri(uri)) return fetchRome(target, signal, (redirects || 0) + 1);
        }
        return json;
      } catch (e) { lastErr = e; await sleep(600 * (attempt + 1)); }
    }
    throw lastErr;
  }
  // Every category is fetched discount-first. Pages after the first are plain
  // page=N requests, fetched only while the previous page still ends on a
  // discount worth showing (50% off, 40% for staples).
  function pageUriFor(uri, page) {
    let u = sanitizeUri(uri);
    if (!/[?&]sort=/.test(u)) u += (u.indexOf('?') < 0 ? '?' : '&') + 'sort=discount';
    if (page > 1) u = /([?&])page=\d+/.test(u) ? u.replace(/([?&])page=\d+/, '$1page=' + page) : u + '&page=' + page;
    return u;
  }
  // Fallback when Rome returns nothing usable: read the category page itself
  // and parse the __INITIAL_STATE__ JSON embedded in it. Same products, second shape.
  async function fetchHtmlState(uri) {
    try {
      const r = await W.fetch('https://www.flipkart.com' + sanitizeUri(uri), { credentials: 'include' });
      if (!r.ok) return null;
      const html = await r.text();
      const i = html.indexOf('window.__INITIAL_STATE__');
      if (i < 0) return null;
      const js = html.indexOf('{', i), se = html.indexOf('</script>', js);
      if (js < 0 || se < 0) return null;
      const je = html.lastIndexOf('}', se);
      if (je <= js) return null;
      return JSON.parse(html.slice(js, je + 1));
    } catch (e) { return null; }
  }
  async function fetchPage(job, page, ctl) {
    const json = await fetchRome(pageUriFor(job.uri, page), ctl);
    let items = extract(json, job.g.name + ' › ' + job.name);
    if (page === 1 && !items.length) {
      const state = await fetchHtmlState(job.uri);
      if (state) { const alt = extract(state, job.g.name + ' › ' + job.name); if (alt.length) items = alt; }
    }
    if (page === 1 && !items.length && S.diag) S.diag.emptyCats.push(job.g.name + ' › ' + job.name);
    const threshold = job.g.id === 'staples' ? 40 : 50;
    items.more = page < store.depth && items.totalFound >= 6 && items.tailDisc >= threshold;
    return items;
  }

  function price(v) {
    if (v == null) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') { const m = v.replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? +m[0] : 0; }
    if (typeof v === 'object') {
      for (const k of ['value', 'text', 'defaultValue', 'params', 'UNLOCKED', 'LOCKED']) {
        const p = price(v[k]); if (p > 0) return p;
      }
      if (v.tracking && typeof v.tracking === 'object') {
        const p = price(v.tracking.fsp) || price(v.tracking.mrp); if (p > 0) return p;
      }
    }
    return 0;
  }
  // Title from a product URL slug, for cards that arrive without a title.
  function titleFromUrl(u) {
    const s = String(u || '').split('?')[0].replace(/\/p\/itm[a-z0-9_-]+.*$/i, '').split('/').filter(Boolean).pop() || '';
    const words = s.replace(/-/g, ' ').replace(/[^a-zA-Z0-9 ]/g, '').trim().replace(/\s+/g, ' ');
    return words ? words.replace(/\b\w/g, c => c.toUpperCase()) : '';
  }
  function discOf(v) {
    if (v == null) return 0;
    if (typeof v === 'number') return v;
    // Discount can arrive wrapped in an object ({value: "85% off"}):
    // unwrap it first instead of stringifying the object (which reads 0
    // and silently drops the item under the minimum-discount filter).
    if (typeof v === 'object') return discOf(v.value != null ? v.value : (v.text != null ? v.text : v.defaultValue));
    const m = String(v).match(/(\d+(?:\.\d+)?)\s*%/);
    return m ? +m[1] : 0;
  }
  function cleanImg(u) {
    return String(u || '').replace('{@width}', '200').replace('{@height}', '200').replace('?q={@quality}', '?q=80').replace('{@quality}', '80');
  }
  // Shared finish for every parser shape: the selling price is never above the
  // MRP (swap them if they arrive swapped, instead of hiding the discount), a
  // missing MRP is rebuilt from the discount, and a MRP with the discount digits
  // glued on the end is repaired.
  function fromParts(id, title, sell, mrp, disc, img, url, oos, catName) {
    if (!sell || sell <= 0) return null;
    title = String(title || '').trim() || titleFromUrl(url) || 'Product';
    // Swap only when both prices are real: a missing MRP (0) must not zero the price.
    if (mrp > 0 && sell > mrp) { const t = sell; sell = mrp; mrp = t; }
    if ((!mrp || mrp <= sell) && disc > 0 && disc < 100) mrp = Math.round(sell / (1 - disc / 100));
    if (!mrp || mrp < sell) mrp = sell;
    if (!disc || disc <= 0 || disc > 99) disc = mrp > sell ? Math.round((mrp - sell) / mrp * 100) : 0;
    if (mrp > sell && disc > 0 && String(mrp).endsWith(String(Math.round(disc)))) {
      const cur = Math.round((mrp - sell) / mrp * 100);
      if (Math.abs(cur - disc) > 2) {
        const clean = parseInt(String(mrp).slice(0, -String(Math.round(disc)).length), 10);
        if (clean > sell) {
          const cd = Math.round((clean - sell) / clean * 100);
          if (Math.abs(cd - disc) <= 2) { mrp = clean; disc = cd; }
        }
      }
    }
    let link = url ? String(url) : '';
    if (link && link.indexOf('http') !== 0) link = 'https://www.flipkart.com' + link;
    if (link && link.indexOf('marketplace=HYPERLOCAL') < 0) link += (link.indexOf('?') < 0 ? '?' : '&') + 'marketplace=HYPERLOCAL';
    const idm = link.match(/pid=([A-Z0-9_-]+)/i) || link.match(/\/p\/(itm[a-z0-9_-]+)/i);
    return { id: String(id || (idm && idm[1]) || (title + '|' + sell)), title: String(title), brand: guessBrand(title), price: sell, mrp, disc, save: mrp - sell, img: cleanImg(img), url: link, inStock: !oos, cat: catName };
  }
  function normalise(v, catName) {
    const t = v.titles || {};
    const title = t.title || t.newTitle || t.superTitle || v.productTitle;
    const pr = v.pricing || {};
    const sell = price(pr.finalPrice && (pr.finalPrice.value != null ? pr.finalPrice.value : pr.finalPrice));
    if (!sell) return null;
    let mrp = 0;
    const prices = pr.prices || [];
    for (const x of prices) if (x.priceType === 'MRP') { mrp = price(x.value); break; }
    if (!mrp) mrp = price(pr.mrp);
    const disc = discOf(pr.totalDiscount);
    const img = (v.media && v.media.images && v.media.images[0] && v.media.images[0].url) || (v.images && v.images[0] && v.images[0].url) || '';
    const path = v.baseUrl || v.smartUrl || '';
    const pa = v.productAction && v.productAction.value;
    // Only an explicit out-of-stock state hides an item: any other state
    // (e.g. LOW_STOCK on a clearance line) is still buyable, and treating
    // it as out of stock hid the deepest discounts behind "in stock only".
    const oos = (v.availability && v.availability.displayState === 'OUT_OF_STOCK') ||
      (pa && (pa.enabled === false || pa.actionType === 'NOTIFY_ME')) ||
      (v.buyability && v.buyability.intent === 'negative') ||
      (v.action && v.action.params && v.action.params.isAvailable === false);
    return fromParts(v.id || v.itemId || '', title, sell, mrp, disc, img, path, oos, catName);
  }
  function guessBrand(t) { return (t.trim().split(/\s+/)[0] || '').replace(/[^\w&'-]/g, ''); }
  // Minutes also serves Atlas / DLS cards (search-grid and recommendation
  // widgets) that carry no titles/pricing object, so the generic walk misses
  // them entirely and those pages come back blank. Parse both card shapes.
  function parseDls(json, catName, out, seen) {
    const slots = (json && json.RESPONSE && json.RESPONSE.slots) || (json && json.slots) ||
      (json && json.multiWidgetState && json.multiWidgetState.widgetsData && json.multiWidgetState.widgetsData.slots) ||
      (json && json.multiWidgetState && json.multiWidgetState.pageDataResponse && json.multiWidgetState.pageDataResponse.slots) || [];
    for (const s of slots) {
      const w = (s.slotData || s).widget || (s.slotData || s);
      const dls = (w.data && w.data.dlsData) || {};
      for (const k in dls) {
        if (k.indexOf('MRCSV') < 0 && k.indexOf('carouselData') < 0 && k.indexOf('gridData') < 0 && k.indexOf('horizontalListData') < 0) continue;
        const cards = (dls[k] && dls[k].value) || [];
        if (!Array.isArray(cards)) continue;
        for (const cw of cards) {
          try {
            const cval = (cw && cw.value) || {};
            // Case A: Atlas search/grid card.
            if (cval.snb_hl_text_0 && cval.snb_hl_text_0.value) {
              const snb = cval.snb_hl_text_0.value;
              const lnk = (cval.col_0 && cval.col_0.action && (cval.col_0.action.url || cval.col_0.action.originalUrl)) || '';
              const title = (snb.label_0 && snb.label_0.value && snb.label_0.value.text) || (snb.label_1 && snb.label_1.value && snb.label_1.value.text) || (cval.trackerData_0 && cval.trackerData_0.tracking && cval.trackerData_0.tracking.contentTitle) || '';
              const stepper = (cval.stepperData_0 && cval.stepperData_0.action) || (cval.snb_beauty_gmh_image_0 && cval.snb_beauty_gmh_image_0.value && cval.snb_beauty_gmh_image_0.value.stepperData_0 && cval.snb_beauty_gmh_image_0.value.stepperData_0.action);
              let p1 = price(snb.label_4), p2 = price(snb.label_3);
              if (!p1 && stepper) p1 = price((stepper.params && stepper.params.price) || (stepper.tracking && stepper.tracking.fsp));
              if (!p2 && stepper) p2 = price(stepper.tracking && stepper.tracking.mrp);
              const sell = p1 && p2 ? Math.min(p1, p2) : (p1 || p2 || 0);
              const mrp = p1 && p2 ? Math.max(p1, p2) : sell;
              let disc = 0;
              const l2 = snb.label_2 && snb.label_2.value;
              const l2s = typeof l2 === 'object' ? ((l2.params && l2.params.defaultValue) || l2.text || '') : String(l2 || '');
              const dm = String(l2s).match(/(\d+)%/);
              if (dm) disc = +dm[1];
              const oos = (stepper && stepper.tracking && stepper.tracking.isAvailable === 'false') || (stepper && stepper.enabled === false) || (cval.action && cval.action.params && cval.action.params.isAvailable === false);
              let img = (cval.col_0 && cval.col_0.action && cval.col_0.action.params && cval.col_0.action.params.imageUrl) || (stepper && stepper.params && stepper.params.productImage) || '';
              if (!img) {
                const io = (cval.image_0 && cval.image_0.value) || (cval.snb_beauty_gmh_image_0 && cval.snb_beauty_gmh_image_0.value && cval.snb_beauty_gmh_image_0.value.image_0 && cval.snb_beauty_gmh_image_0.value.image_0.value) || {};
                img = (io.params && io.params.defaultValue) || io.imageHack || io.dynamicImageUrl || '';
              }
              const p = fromParts('', title, sell, mrp, disc, img, lnk, oos, catName);
              if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); }
              continue;
            }
            // Case B: MRCSV product card.
            let pcard = null;
            for (const pk in cval) {
              if (pk.indexOf('product-card') >= 0 || pk.indexOf('productCard') >= 0) { pcard = (cval[pk] && cval[pk].value) || {}; break; }
            }
            if (!pcard) continue;
            const sa = (pcard.stepperData_0 && pcard.stepperData_0.action) || {};
            const stk = sa.tracking || {};
            const pSell = price((sa.params && sa.params.price) || stk.fsp) || price(pcard.label_5) || 0;
            const pMrp = price(stk.mrp) || price(pcard.label_4) || 0;
            const sell = pSell && pMrp ? Math.min(pSell, pMrp) : (pSell || pMrp || 0);
            const mrp = pSell && pMrp ? Math.max(pSell, pMrp) : sell;
            let disc = 0;
            if (pcard.label_15 && pcard.label_15.value) {
              const l15 = pcard.label_15.value;
              const l15s = typeof l15 === 'object' ? ((l15.UNLOCKED && l15.UNLOCKED.value && l15.UNLOCKED.value.text) || (l15.LOCKED && l15.LOCKED.value && l15.LOCKED.value.text) || l15.text || '') : String(l15);
              const dm = String(l15s).match(/(\d+)%/);
              if (dm) disc = +dm[1];
            }
            const lnk = (pcard.box_5 && pcard.box_5.action && pcard.box_5.action.url) || (pcard.col_0 && pcard.col_0.action && pcard.col_0.action.url) || (pcard.box_0 && pcard.box_0.action && pcard.box_0.action.url) || '';
            const title = (pcard.label_2 && pcard.label_2.value && pcard.label_2.value.text) || (pcard.label_1 && pcard.label_1.value && pcard.label_1.value.text) || (pcard.label_0 && pcard.label_0.value && pcard.label_0.value.text) || (pcard.trackerData_0 && pcard.trackerData_0.tracking && pcard.trackerData_0.tracking.contentTitle) || '';
            let img = (sa.params && sa.params.productImage) || '';
            if (!img) {
              const io = (pcard['hp_reco_pmu_product-card_image_0'] && pcard['hp_reco_pmu_product-card_image_0'].value) || {};
              img = (io.image_0 && io.image_0.value && io.image_0.value.dynamicImageUrl) || (io.video_0 && io.video_0.value && io.video_0.value.dynamicImageUrl) || '';
            }
            const oos = sa.enabled === false || (pcard.button_0 && pcard.button_0.value && pcard.button_0.value.actionType === 'NOTIFY_ME') || (pcard.button_0 && pcard.button_0.value && pcard.button_0.value.text && /notify/i.test(pcard.button_0.value.text));
            const p = fromParts('', title, sell, mrp, disc, img, lnk, oos, catName);
            if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); }
          } catch (e) { /* one bad card must not kill the page */ }
        }
      }
    }
  }
  // Built-in self-test payload: the same three parser shapes the live API serves.
  // The Self-test button in Tools runs extract() on this and reports the count.
  const SELFTEST = {"RESPONSE": {"slots": [{"slotData": {"widget": {"data": {"products": [{"productInfo": {"value": {"titles": {"title": "Self-Test Atta 1 kg"}, "pricing": {"finalPrice": {"value": 120}, "prices": [{"priceType": "MRP", "value": 240}]}, "media": {"images": [{"url": "https://example.com/a.jpg"}]}, "baseUrl": "/atta/p/itmTEST001"}}}]}}}}, {"slotData": {"widget": {"data": {"dlsData": {"gridData_0": {"value": [{"value": {"snb_hl_text_0": {"value": {"label_0": {"value": {"text": "Self-Test Rice 5 kg"}}, "label_3": {"value": 400}, "label_4": {"value": 199}, "label_2": {"value": "50% off"}}}, "col_0": {"action": {"url": "/rice/p/itmTEST002", "params": {"imageUrl": "https://example.com/b.jpg"}}}}}, {"value": {"hp_reco_pmu_product-card_0": {"value": {"label_2": {"value": {"text": "Self-Test Oil 1 L"}}, "label_4": {"value": 300}, "label_5": {"value": 149}, "label_15": {"value": "50% off"}, "stepperData_0": {"action": {"params": {"price": 149, "productImage": "https://example.com/c.jpg"}, "tracking": {"fsp": 149, "mrp": 300}}}, "box_5": {"action": {"url": "/oil/p/itmTEST003"}}}}}}]}}}}}}]}};
  function selfTest() {
    const items = extract(SELFTEST, 'Self-test');
    const bad = items.filter(p => !p.title || !p.price || !p.mrp || !p.url);
    return { total: 3, got: items.length, bad: bad.length, pass: items.length === 3 && !bad.length };
  }
  // Walk the whole response instead of hard-coding slot paths: survives layout changes.
  function extract(json, catName) {
    const out = [], seen = new Set(), listingDiscs = [];
    (function walk(o, d) {
      if (!o || typeof o !== 'object' || d > 14) return;
      if (Array.isArray(o)) { for (const x of o) walk(x, d + 1); return; }
      if (o.titles && o.pricing) {
        const p = normalise(o, catName);
        if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); listingDiscs.push(p.disc); }
        return;
      }
      for (const k in o) walk(o[k], d + 1);
    })(json, 0);
    // Atlas / DLS cards carry no titles+pricing, so the walk above skips them.
    try { parseDls(json, catName, out, seen); } catch (e) { /* keep shape-1 results */ }
    // Paging signal: the lowest discount in the discount-sorted listing
    // (shape-1 products) only. Atlas/DLS recommendation cards carry
    // arbitrary discounts and sit last in the array, so reading the last
    // item's discount stopped paging after page 1 whenever a low-discount
    // card trailed a page full of 85-95% deals.
    // Atlas/DLS-only pages mix listing and recommendation cards, so their
    // discounts can't end paging early; the page cap still bounds the scan.
    out.tailDisc = listingDiscs.length ? Math.min(...listingDiscs) : (out.length ? Infinity : 0);
    out.totalFound = out.length;
    return out;
  }
  const allowed = p => { const t = p.title.toLowerCase(); return !EXCLUDED.some(k => t.includes(k)); };

  // ───────────────────────── Platform adapter ─────────────────────────
  let tgToken = previousToken;
  function brandLabel(value) {
    const label = String(value || '').trim().replace(/\s+/g, ' ');
    if (!/^\p{L}/u.test(label) || (label.match(/\p{L}/gu) || []).length < 2
      || /^(?:xx?[sl]|[sml]|xxl|xl|kg|gms?|ml|ltr|pcs?|pack|size|inch|cm|mm)\b/i.test(label)) return '';
    return label;
  }
  function toCSV(list) {
    const rows = [['Title', 'Brand', 'Category', 'Price', 'MRP', 'Discount %', 'Saving', 'In stock', 'URL']].concat(list.map(p => [p.title, p.brand, p.cat, p.price, p.mrp, p.disc, p.save, p.inStock, p.url]));
    return rows.map(r => r.map(c => {
      const text = typeof c === 'string' && /^[\s]*[=+\-@]/.test(c) ? "'" + c : String(c);
      return '"' + text.replace(/"/g, '""') + '"';
    }).join(',')).join('\n');
  }
  const pincodeIn = text => String(text || '').match(/\b[1-9]\d{5}\b/)?.[0] || '';
  function deliveryInfo() { return { pincode: activePincode(), label: '' }; }
  async function fetchDeliveryInfo() { return deliveryInfo(); }
  // Flipkart's own header control for the delivery address, when the page shows one.
  function nativeLocationButton() {
    const candidates = document.querySelectorAll('header a, header button, header [role="button"], header div, [class*="ocation"], [data-testid*="ocation"]');
    for (const node of candidates) {
      if (node.closest('#fkm-host, #fkm-fab')) continue;
      const text = (node.textContent || '').trim();
      if (!text || text.length > 80 || !/deliver|location|pincode|\b[1-9][0-9]{5}\b/i.test(text)) continue;
      const button = node.closest('a, button, [role="button"]') || node;
      if (button.getClientRects().length && getComputedStyle(button).visibility === 'visible') return button;
    }
    return null;
  }
  const NO_ADDRESS = 'No Minutes delivery address found. Set it on the Minutes store page, then scan again.';
  const SIGNED_OUT = 'Flipkart refused the session. Log in on flipkart.com, then scan again.';
  const subJobs = (groups, kind) => GROUPS.filter(g => groups.includes(g.id)).flatMap(g => g.subs.map(([uri, name]) => ({ g, name, uri, kind })));
  const P = {
    // Top discounts: page 1-2 of every Minutes aisle (each is discount-sorted); a keyword narrows the results.
    searchJobs: q => subJobs(GROUPS.map(g => g.id), 'top').map(job => Object.assign(job, { q })),
    jobs: st => subJobs(st.groups, 'cat'),
    pace: () => sleep(150),
    async fetchPage(job, page, ctl) {
      S.diag = S.diag || { emptyCats: [] };
      let items;
      try { items = await fetchPage(job, page, ctl); } catch (e) { items = []; }
      const groups = queryGroups(job.q);
      const out = groups.length ? items.filter(p => (job.auto ? matchesWords : matchesQuery)((p.title + ' ' + p.brand + ' ' + p.cat).toLowerCase(), groups)) : items.slice();
      // Page on while the discount-sorted listing still reaches this scan's minimum discount.
      out.more = page < (job.kind === 'top' ? 2 : store.depth) && items.totalFound >= 6 && items.tailDisc >= scanFilters(store).min;
      out.cards = items.map(p => p.id);
      if (!items.length && page === 1) {
        if (noLocation) out.error = NO_ADDRESS;
        else if (S.diag.loggedOut) out.error = SIGNED_OUT;
      }
      return out;
    },
    deliveryInfo,
    locCheck: () => fkLocCheck() || null,
    locUI: (st, e) => `<label class="row" style="margin-bottom:8px"><span>Pages per category</span><select class="fld" data-in="depth">${[1, 2, 3, 4, 5].map(n => `<option value="${n}"${+st.depth === n ? ' selected' : ''}>${e(n)}</option>`).join('')}</select></label>`,
    locInput: (k, v) => { if (k === 'depth') { store.depth = Math.max(1, Math.min(5, +v || 3)); save(); return true; } return false; }
  };

  // ───────────────────────── State ─────────────────────────
  const QUICK_PAGE_CAP = 20, CARD_BATCH = 120, SCAN_RENDER_MS = 500;
  const S = { products: new Map(), scanning: false, done: 0, total: 0, errors: 0, ctl: { stop: false },
    q: '', brand: '', brandQuery: '', cat: '', unitBase: '', preset: '', pick: false, tgm: false, favOnly: false, newOnly: false, shown: CARD_BATCH, tab: 'best', panel: false, startedAt: 0, fetched: 0, fetchErrors: new Map(), tried: false };

  // ───────────────────────── Scanner ─────────────────────────
  // Auto search: Flipkart Minutes has no product search Hunter can use, so one pass over every aisle keeps the deals that match these words.
  const AUTO_PAGES = 2, OWN_WORDS_MAX = 20;
  const AUTO_LISTS = [
    ['grocery', 'Everyday grocery', ['atta', 'rice', 'dal', 'sunflower oil', 'mustard oil', 'ghee', 'masala', 'sugar', 'poha']],
    ['breakfast', 'Dairy & breakfast', ['paneer', 'cheese', 'butter', 'egg', 'bread', 'corn flakes', 'muesli', 'oats']],
    ['snacks', 'Snacks & sweets', ['chips', 'namkeen', 'bhujia', 'biscuit', 'cookie', 'chocolate', 'noodles', 'almond', 'cashew', 'ice cream', 'cake']],
    ['drinks', 'Drinks', ['juice', 'cola', 'soda', 'green tea', 'tea powder', 'coffee', 'protein', 'energy drink']],
    ['care', 'Beauty & personal care', ['shampoo', 'face wash', 'body wash', 'soap', 'toothpaste', 'deodorant', 'sunscreen', 'lipstick', 'hair oil']],
    ['home', 'Home & cleaning', ['detergent', 'dishwash', 'floor cleaner', 'tissue', 'garbage bag', 'freshener', 'container', 'cookware']],
    ['family', 'Baby & pets', ['diaper', 'baby wipes', 'baby lotion', 'dog food', 'cat food']],
    ['tech', 'Electronics & more', ['earphone', 'earbuds', 'charger', 'cable', 'bulb', 'battery', 'toy', 'notebook']]
  ];
  if (!Array.isArray(store.autoLists)) store.autoLists = AUTO_LISTS.map(l => l[0]);
  if (typeof store.autoWords !== 'string') store.autoWords = '';
  const ownWords = () => store.autoWords.split(',').map(w => w.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, OWN_WORDS_MAX);
  // [list, word] pairs: the person's own words first, then the picked lists, each word once.
  function autoWords() {
    const out = [], seen = new Set();
    const add = (name, words) => { for (const q of words) if (!seen.has(q.toLowerCase())) { seen.add(q.toLowerCase()); out.push([name, q]); } };
    add('Your searches', ownWords());
    for (const [id, name, words] of AUTO_LISTS) if (store.autoLists.includes(id)) add(name, words);
    return out;
  }
  const autoJobs = (min, prices) => { const words = autoWords(); return words.length ? P.searchJobs(words.map(w => w[1]).join(','), min, prices).map(job => Object.assign(job, { auto: true })) : []; };
  // Words match from their start, so "cola" does not bring in every chocolate.
  const matchesWords = (text, groups) => { const t = ' ' + text.replace(/[^\p{L}\p{N}]+/gu, ' '); return groups.some(g => g.every(w => t.includes(' ' + w))); };
  const RELOAD_LOCATION = 'Reload the page after changing location, then scan again.';
  async function scan(mode, keyword = '') {
    if (S.scanning) return;
    if (OFFSITE) { toast('Open ' + PLATFORM + ' to fetch live deals.'); return; }
    if (typeof captureUI === 'function') { autoScroll(); return; }
    syncDeliveryLocation();
    const debug = { brand: {}, requests: [], firstEmptyHtml: null };
    const auto = mode === 'auto', top = mode === 'top' || auto;
    const { min, prices } = scanFilters(store);
    const jobs = auto ? autoJobs(min, prices) : top ? P.searchJobs(keyword, min, prices) : P.jobs(store).filter(job => mode !== 'deep' || job.kind === 'cat');
    if (!jobs.length) { toast(auto ? 'Pick a list or type your own searches' : 'Pick at least one category'); return; }
    if (P.deliveryInfo) debug.delivery = { pincode: P.deliveryInfo().pincode };
    S.scanning = true; S.ctl = { stop: false, debug, controller: new AbortController() }; S.done = 0; S.errors = 0; S.fetched = 0; S.fetchErrors.clear(); S.total = jobs.length; S.startedAt = Date.now();
    S.usingFallback = false; S.locationChanged = false; S.diag = { emptyCats: [] }; noLocation = false;
    S.products.clear(); S.shown = CARD_BATCH; S.scanMode = mode; S.lastScanRender = undefined;
    S.searchTerm = keyword;
    S.tab = 'best'; S.cat = ''; S.q = ''; S.brand = ''; S.brandQuery = '';
    const ctl = S.ctl, queue = jobs.map(job => ({
      job, name: job.source || job.g.name + ' › ' + (job.name || job.q),
      pages: 0, parsed: 0, kept: 0, notNow: 0, stop: ''
    }));
    S.scanDetails = queue;
    render();
    const checkLocation = () => {
      if (!ctl.disposed) {
        syncDeliveryLocation();
        if (ctl.disposed) render();
      }
      return !ctl.disposed;
    };
    const runJob = async detail => {
      let { job } = detail;
      const seen = new Set();
      let emptyWithoutCursor = false;
      try {
        let offset = 0;
        for (let page = 1; !ctl.stop && !ctl.limited; page++) {
          if (!checkLocation()) break;
          const items = await P.fetchPage(job, page, ctl, offset);
          if (ctl.stop || !checkLocation()) break;
          if (items.searchJob) job = items.searchJob;
          if (items.error) {
            S.errors++;
            S.fetchErrors.set(items.error, (S.fetchErrors.get(items.error) || 0) + 1);
            detail.stop = ctl.limited ? 'Rate limited' : 'Fetch error';
            break;
          }
          detail.pages++;
          detail.notNow += items.notNow || 0;
          detail.parsed += items.length + (items.notNow || 0);
          S.fetched += items.length + (items.notNow || 0);
          if (items.length && S.usingFallback) { S.products.clear(); S.usingFallback = false; }
          detail.kept += ingest(items);
          if ((S.usingFallback || !S.products.size) && items.fallback?.length) {
            ingest(items.fallback);
            S.usingFallback = S.products.size > 0;
          }
          scheduleRender();
          if (job.kind === 'top' && job.sort !== 'relevanceblender' && min && (items.length || items.fallback?.length)
            && Math.max(...items.map(p => p.disc), ...(items.fallback || []).map(p => p.disc)) < min) {
            detail.stop = 'Page below ' + min + '% minimum';
            break;
          }
          if (!items.more) { detail.stop = 'No next page'; break; }
          if (top && detail.pages >= (auto ? AUTO_PAGES : QUICK_PAGE_CAP)) {
            detail.stop = 'Page cap (' + (auto ? AUTO_PAGES : QUICK_PAGE_CAP) + ')';
            break;
          }
          const ids = items.cards || items.map(p => p.id);
          if (ids.length && items.nextOffset === undefined) {
            const fingerprint = [...new Set(ids)].sort().join(',');
            if (seen.has(fingerprint)) { detail.stop = 'Repeated page'; break; }
            seen.add(fingerprint);
          }
          const empty = !ids.length && items.nextOffset === undefined;
          if (empty && emptyWithoutCursor) { detail.stop = 'Repeated empty page without cursor'; break; }
          emptyWithoutCursor = empty;
          offset = items.nextOffset ?? offset + (job.kind === 'cat' ? 1 : 10);
          if (!ctl.limited) await P.pace(job);
        }
      } catch (e) { if (!ctl.stop) { S.errors++; detail.stop = 'Fetch error'; } }
      if (!ctl.disposed) { S.done++; scheduleRender(); }
    };
    let nextJob = 0;
    const worker = async () => {
      while (nextJob < queue.length && !ctl.stop && !ctl.limited) {
        const detail = queue[nextJob++];
        await runJob(detail);
        if (nextJob < queue.length && detail.pages && !ctl.stop && !ctl.limited) await P.pace(detail.job);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
    if (!checkLocation()) return;
    for (const detail of queue) {
      if (!detail.stop) detail.stop = ctl.stop ? 'Stopped by you' : 'Rate limit stopped scan';
    }
    if (rq) { clearTimeout(rq); rq = 0; }
    S.scanning = false; S.tried = true; S.finishedAt = Date.now();
    if (!S.usingFallback) recordPrices();
    store.lastScan = Date.now(); save(); render();
    if (!S.usingFallback) notify();
    if (!ctl.stop && !S.products.size && S.fetchErrors.size === 1) { toast(S.fetchErrors.keys().next().value); return; }
    toast(ctl.stop ? 'Scan stopped' : `Scan complete · ${S.products.size} products` + (S.errors ? ` · ${S.errors} failed` : ''));
  }

  // ───────────────────────── Filtering ─────────────────────────
  // Unit price: rupees per kg, litre or piece, read from the pack size in the title.
  const UNITS = { kg: ['kg', 1], kgs: ['kg', 1], g: ['kg', .001], gm: ['kg', .001], gms: ['kg', .001], gram: ['kg', .001], grams: ['kg', .001], l: ['L', 1], ltr: ['L', 1], litre: ['L', 1], liter: ['L', 1], ml: ['L', .001], pc: ['pc', 1], pcs: ['pc', 1], piece: ['pc', 1], pieces: ['pc', 1], unit: ['pc', 1], units: ['pc', 1] };
  function unitOf(t) {
    const m = String(t).toLowerCase().match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kgs?|gms?|grams?|g|ltr|litre|liter|l|ml|pcs?|pieces?|units?)\b/);
    if (!m || !UNITS[m[3]]) return null;
    const u = UNITS[m[3]], qty = (m[1] ? +m[1] : 1) * +m[2] * u[1];
    return qty > 0 ? { base: u[0], qty } : null;
  }
  const r1 = n => n < 10 ? '₹' + n.toFixed(1) : $inr(n);
  function unitLabel(p) {
    if (!p.unit) return '';
    const per = p.price / p.unit.qty;
    if (p.unit.base === 'pc') return r1(per) + ' per piece';
    return p.unit.qty < 1 ? r1(per / 10) + ' per 100' + (p.unit.base === 'kg' ? ' g' : ' ml') : r1(per) + ' per ' + p.unit.base;
  }
  const DISCOUNT_TIERS = [0, 30, 50, 60, 70, 80];
  const selected = value => [].concat(value || []);
  const toggle = (value, id) => {
    const ids = selected(value);
    return id === '' ? [] : ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
  };
  const PRICE_BANDS = {
    under50: ['Under ₹50', 0, 50],
    under100: ['₹50–99', 50, 100],
    under200: ['₹100–199', 100, 200],
    under500: ['₹200–499', 200, 500],
    above500: ['₹500+', 500, Infinity]
  };
  function scanFilters(settings) {
    const bands = [].concat(settings.discountBands || []);
    const min = Math.max(settings.minDisc || 0, bands.length ? Math.min(...bands) : 0);
    const prices = [].concat(settings.priceBand || []).flatMap(id => {
      const band = PRICE_BANDS[id];
      if (!band) return [];
      const [label, lo, hi] = band;
      return [[lo * 100 + '-' + (hi === Infinity ? '' : hi * 100), ' · ' + label]];
    });
    if (!prices.length && settings.maxPrice > 0) prices.push(['0-' + Math.round(settings.maxPrice * 100), ' · up to ' + $inr(settings.maxPrice)]);
    return { min, prices };
  }
  const UNIT_LABELS = { kg: 'Per kg', L: 'Per litre', pc: 'Per piece' };
  const categoryPathsOf = p => p.categories || [p.cat];
  const categoriesOf = p => categoryPathsOf(p).map(path => path.split(' › ')[0]);
  const PRESETS = {
    big: ['Save ₹100+', p => p.save >= 100],
    drops: ['Price drops', p => !!p.was],
    lowest: ['Lowest ever', p => !!p.lowEver]
  };
  // Price history: a few points per product, kept only in this browser.
  store.hist = store.hist || {};
  store.favAt = store.favAt || {};
  function recordPrices() {
    const now = Date.now(), h = store.hist;
    S.products.forEach(p => {
      store.prices[p.id] = p.price;
      if (store.list[p.id]) (store._cache ||= {})[p.id] = p;
      const a = h[p.id] || (h[p.id] = []), last = a[a.length - 1];
      if (!last || last[1] !== p.price || now - last[0] > 864e5) { a.push([now, p.price]); if (a.length > 10) a.shift(); }
    });
    const ks = Object.keys(h); if (ks.length > 2500) ks.slice(0, ks.length - 2500).forEach(k => delete h[k]);
    const ps = Object.keys(store.prices); if (ps.length > 6000) ps.slice(0, ps.length - 6000).forEach(k => delete store.prices[k]);
  }
  const score = p => p.disc + Math.min(30, p.save / 8);
  const SORTS = {
    score: ['Best deal', (a, b) => score(b) - score(a)],
    disc: ['Highest discount', (a, b) => b.disc - a.disc || b.save - a.save],
    save: ['Biggest saving ₹', (a, b) => b.save - a.save],
    pasc: ['Price: low → high', (a, b) => a.price - b.price],
    pdesc: ['Price: high → low', (a, b) => b.price - a.price],
    unit: ['Unit price: low → high', (a, b) => {
      if (!a.unit || !b.unit) return Number(!!b.unit) - Number(!!a.unit) || SORTS.disc[1](a, b);
      return a.unit.base.localeCompare(b.unit.base) || a.price / a.unit.qty - b.price / b.unit.qty;
    }],
    name: ['Name A–Z', (a, b) => a.title.localeCompare(b.title)]
  };
  function effectiveSort() {
    return SORTS[store.sort] ? store.sort : 'disc';
  }
  function brandOptions(products, query, selectedBrand) {
    const counts = new Map();
    const needle = (query || '').trim().toLowerCase();
    for (const p of products) {
      const label = brandLabel(p.brand), key = label.toLowerCase();
      if (!key || (!key.includes(needle) && key !== selectedBrand)) continue;
      const entry = counts.get(key);
      if (entry) entry.count++;
      else counts.set(key, { key, label, count: 1 });
    }
    const options = [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, 40);
    if (selectedBrand && !options.some(b => b.key === selectedBrand)) {
      if (options.length === 40) options.pop();
      options.push(counts.get(selectedBrand) || { key: selectedBrand, label: selectedBrand, count: 0 });
    }
    return options;
  }
  // Comma separates OR groups; spaces inside a group are AND.
  const queryGroups = q => String(q || '').trim().toLowerCase().split(',').map(g => g.trim().split(/\s+/).filter(Boolean)).filter(g => g.length);
  const matchesQuery = (text, groups) => !groups.length || groups.some(g => g.every(w => text.includes(w)));
  function filtered() {
    const q = queryGroups(S.q);
    const fav = new Set(store.favs), hid = new Set(store.hidden);
    const discounts = selected(store.discountBands);
    const prices = selected(store.priceBand).map(id => PRICE_BANDS[id]).filter(Boolean);
    const categories = selected(S.cat);
    const out = [];
    S.products.forEach(p => {
      if (hid.has(p.id)) return;
      if (store.stockOnly && !p.inStock) return;
      if (p.disc < store.minDisc) return;
      if (discounts.length && !discounts.some(lo => p.disc >= lo && p.disc < (DISCOUNT_TIERS[DISCOUNT_TIERS.indexOf(lo) + 1] ?? 101))) return;
      if (store.maxPrice && p.price > store.maxPrice) return;
      if (prices.length && !prices.some(([, lo, hi]) => p.price >= lo && p.price < hi)) return;
      if (S.unitBase && p.unit?.base !== S.unitBase) return;
      if (S.brand && brandLabel(p.brand).toLowerCase() !== S.brand) return;
      if (categories.length && !categoriesOf(p).some(c => categories.includes(c))) return;
      if ((S.favOnly || S.tab === 'saved') && !fav.has(p.id)) return;
      if (S.newOnly && !p.isNew && !p.was) return;
      if (S.preset && !PRESETS[S.preset][1](p)) return;
      if (!matchesQuery([p.title, p.brand, ...categoryPathsOf(p)].join(' ').toLowerCase(), q)) return;
      out.push(p);
    });
    return out.sort(SORTS[effectiveSort()][1]);
  }

  // ───────────────────────── UI ─────────────────────────
  const PLATFORM = 'Flipkart Minutes';
  const STORE_URL = 'https://www.flipkart.com/flipkart-minutes-store?marketplace=HYPERLOCAL&autoSwitchAddress=true';
  const host = document.createElement('div');
  host.id = 'fkm-host';
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:none';
  const root = host.attachShadow({ mode: 'open' });
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bag: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    eyeoff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6C3.6 8.6 2 12 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="m2 2 20 20"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    scan: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    ext: '<path d="M14 3h7v7M10 14 21 3M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
    arrowdown: '<path d="M12 4v13M6.5 11.5 12 17l5.5-5.5"/><path d="M6 21h12"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
  };
  const ic = (n, s) => `<svg class="i" viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
  const CSS = `
:host{all:initial}
*{box-sizing:border-box;margin:0}
.app{--bg:#f4f7f4;--sf:#fff;--sf2:#edf2ee;--tx:#162921;--mt:#476256;--bd:#d6e2d9;--pr:#076744;--pr2:#054d34;--ac:#2874f0;--on:#fff;--hd:#fff;--ok:#076744;--hot:#a1263f;--sel:#e2f3e8;--wash:#e7f2ec;--im:#f0f5ef;--hero:#e7f2e8;--shadow:0 8px 26px #1734290c;--gutter:clamp(16px,3vw,44px);
 position:absolute;inset:0;overflow:hidden;background:var(--bg);color:var(--tx);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
.app.dark{color-scheme:dark;--bg:#101b18;--sf:#182721;--sf2:#24362e;--tx:#ecf5ef;--mt:#b0c8ba;--bd:#365146;--pr:#a4e4bd;--pr2:#cef3da;--ac:#146d4a;--hd:#17261f;--ok:#a4e4bd;--hot:#ff9bac;--sel:#224434;--wash:#203e31;--im:#22372e;--hero:#203b30;--shadow:0 8px 26px #0003}
button,input,select{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none}
:focus-visible{outline:2px solid var(--pr);outline-offset:2px}
.i{display:block;flex:none}
header{display:flex;align-items:center;gap:8px;padding:0 22px;height:62px;flex:none;background:var(--hd);color:var(--tx);position:relative;border-bottom:1px solid var(--bd)}
.logo{display:flex;align-items:center;gap:11px;white-space:nowrap;margin-right:6px}
.logo .mk{width:38px;height:38px;border-radius:11px;background:var(--ac);color:var(--on);display:grid;place-items:center;flex:none}
.logo b{display:block;font-weight:800;font-size:16px;letter-spacing:-.3px;line-height:1.15}
.logo small{display:block;color:var(--mt);font-weight:600;font-size:11px;line-height:1.3;margin-top:3px}
.flag{font-size:10.5px;font-weight:800;background:var(--sf2);border-radius:5px;padding:0 6px;letter-spacing:.03em;text-transform:uppercase}
.search{flex:99;max-width:540px;min-width:140px;position:relative;display:flex;align-items:center}
.search .i{position:absolute;left:13px;color:#7a808c;pointer-events:none}
.search input{width:100%;height:38px;border:1px solid var(--bd);border-radius:8px;padding:0 40px;background:var(--bg);font-size:14px}
.search button{position:absolute;right:4px;height:30px;width:30px;display:grid;place-items:center;background:var(--sel);color:var(--pr);border-radius:6px}
.search button .i{position:static;color:inherit}
.search input:focus{border-color:var(--pr);background:var(--sf)}
.search input::placeholder{color:#8a8f9b}
.search kbd{position:absolute;right:10px;color:var(--mt);background:var(--sf);border:1px solid var(--bd)}
.sp{flex:1}
.ib,.hb,.sb{height:38px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-weight:700;font-size:13px;white-space:nowrap;position:relative;transition:background .15s}
.ib{width:38px;background:var(--sf2);color:var(--tx)}
.hb{padding:0 12px;background:var(--sf2);color:var(--tx)}
.ib:hover,.hb:hover{background:var(--bd)}
.sb{padding:0 16px;background:var(--ac);color:var(--on);font-weight:800}
.sb:hover{filter:brightness(.95)}
.sb.stop{background:var(--sf2);color:var(--hot)}
.hb .n{background:var(--ac);color:var(--on);border-radius:99px;padding:0 7px;font-size:11px;font-weight:800;line-height:18px}
.dot{position:absolute;top:9px;right:9px;width:8px;height:8px;border-radius:50%;background:var(--mt);box-shadow:0 0 0 2px var(--hd)}
.dot.on{background:#3ddc84}
.build-badge{display:inline-block;background:var(--sel);color:var(--pr);border-radius:99px;padding:2px 7px;font-size:10px;font-weight:700;white-space:nowrap}
.delivery-line,.scan-progress,.update-banner{background:var(--sf);border-bottom:1px solid var(--bd);padding:6px 14px;color:var(--mt);font-size:12px;font-weight:650}
.update-banner{display:flex;gap:8px;align-items:center;justify-content:space-between;padding-inline:var(--gutter);background:var(--sel);color:var(--pr)}.update-banner .btn{width:auto;padding:0 12px}
.scan-progress{display:flex;align-items:center;gap:10px}.scan-progress progress{width:min(140px,30vw);height:8px;accent-color:var(--pr)}
.scope-note{border:1px solid var(--bd);border-radius:8px;background:var(--sel);color:var(--tx);padding:10px 12px;margin:0 0 14px;font-size:13px}
.body{flex:1;display:flex;min-height:0}
aside{position:absolute;z-index:4;inset:0 auto 0 0;width:min(340px,90%);background:var(--sf);border-right:1px solid var(--bd);overflow:auto;padding:18px 16px 40px;display:flex;flex-direction:column;gap:18px;visibility:hidden;transform:translateX(-105%);transition:transform .2s}
aside.open{visibility:visible;transform:none}
.sidehead h3{font-size:16px}
aside h4{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;margin-bottom:12px}
aside h4 .i{color:var(--pr)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{display:inline-flex;align-items:center;gap:5px;height:32px;border:1px solid var(--bd);background:var(--sf);border-radius:99px;padding:0 10px;font-size:12px;font-weight:650;white-space:nowrap}
.chip:hover{border-color:var(--pr)}
.chip.on{background:var(--sel);border-color:var(--pr);color:var(--pr)}
.row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.row b{font-weight:800}
.fld{width:100%;height:38px;padding:0 12px;border:1px solid var(--bd);border-radius:10px;background:var(--bg);outline:0;font-weight:600}
.fld:focus,select:focus{border-color:var(--pr)}
.stack{display:flex;flex-direction:column;gap:8px}
input[type=checkbox]{accent-color:var(--pr);width:16px;height:16px}
.sw{display:flex;gap:10px;align-items:center;cursor:pointer;font-weight:500}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--ac);color:var(--on);border-radius:8px;height:38px;font-weight:700;font-size:13px;width:100%}
.btn:hover{filter:brightness(.95)}
.btn.stop{background:var(--tx);color:var(--bg)}
.btn.ghost{background:var(--sf);color:var(--tx);border:1px solid var(--bd);height:40px;font-size:13.5px;width:auto;padding:0 16px}
.btn.ghost:hover{border-color:var(--tx);filter:none}
.btn.full{width:100%}
.note{color:var(--mt);font-size:12.5px;line-height:1.55}
.note b{color:var(--tx)}
.tgcard{border:1px solid var(--bd);border-radius:14px;padding:14px;background:var(--bg)}
.tgcard.on{border-color:var(--pr)}
main{flex:1;overflow:auto;padding:22px clamp(14px,3vw,42px) 48px;min-width:0}
.workspace{max-width:1560px;margin:0 auto}
.pagehead{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:16px}
.eyebrow{display:block;color:var(--pr);font-size:11px;font-weight:750;letter-spacing:.09em;text-transform:uppercase;margin-bottom:2px}
.pagehead h1{font-size:clamp(23px,3vw,34px);letter-spacing:-.04em;line-height:1.18}
.count{flex:none;border-radius:6px;padding:4px 9px;background:var(--sel);color:var(--pr);font-size:12px;font-weight:750}
.refine{display:grid;gap:10px;background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;margin-bottom:18px;box-shadow:0 2px 6px rgba(16,25,38,.04)}
.facet .label{font-size:11px;color:var(--mt);font-weight:750;letter-spacing:.035em;text-transform:uppercase}
.refinerow{display:flex;flex-wrap:wrap;align-items:center;column-gap:18px;row-gap:10px}
.facet{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0}
.facetmenu{position:relative}
.facetmenu summary{cursor:pointer;list-style:none}
.facetmenu summary::-webkit-details-marker{display:none}
.facetmenu summary::after{content:"⌄";font-size:14px}
.facetmenu .options{position:absolute;top:calc(100% + 6px);left:0;z-index:3;width:min(224px,75vw);max-height:240px;overflow:auto;padding:9px;background:var(--sf);border:1px solid var(--bd);border-radius:12px;box-shadow:0 8px 24px #0002}
.facet select,.facet .chip,.facet input[type=search]{height:32px}
.facet input[type=search]{width:112px;min-width:0;padding:0 8px;border:1px solid var(--bd);border-radius:7px;background:var(--sf);color:var(--tx);font:inherit;font-size:12px}
select{border:1px solid var(--bd);border-radius:7px;background:var(--sf);padding:0 8px;font-size:12px;font-weight:600;max-width:175px}
.refine .reset{color:var(--pr);font-size:12px;font-weight:750;margin-left:auto}
.reset:hover{text-decoration:underline}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
.grid.list{grid-template-columns:1fr;gap:10px}
.card{background:var(--sf);border:1px solid var(--bd);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;position:relative;box-shadow:0 2px 6px rgba(16,25,38,.05);transition:transform .15s,box-shadow .15s}
.card:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(16,25,38,.11)}
.card.oos img{opacity:.5}
.list .card{flex-direction:row}.list .card:hover{transform:none}
.list .im{width:110px;height:110px;flex:none;aspect-ratio:auto}
.im{height:120px;background:var(--im);color:#546473;position:relative;display:grid;place-items:center;padding:10px;border-bottom:1px solid var(--bd)}
.list .im{border-bottom:0;border-right:1px solid var(--bd)}
.im img{width:100%;height:100%;min-height:0;object-fit:contain}
.dc{position:absolute;left:9px;top:9px;display:grid;justify-items:center;line-height:1.05;background:#058552;color:#fff;border-radius:7px;font-size:13px;font-weight:800;padding:6px 8px;box-shadow:0 2px 6px #04553638}
.dc small{font-size:9px;font-weight:700;letter-spacing:.08em}
.tg{display:inline-flex;align-items:center;gap:3px;background:var(--sel);color:var(--pr);border-radius:4px;font-size:10px;font-weight:800;white-space:nowrap;padding:2px 5px}
.fv{position:absolute;top:9px;right:9px;width:30px;height:30px;border-radius:50%;background:var(--sf);color:var(--mt);display:grid;place-items:center;border:1px solid var(--bd)}
.fv:hover{color:var(--hot)}
.fv.on{color:var(--hot)}.fv.on svg{fill:currentColor}
.inf{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px;flex:1;min-width:0}
.brandline{display:flex;justify-content:space-between;align-items:center;gap:4px;min-height:18px}
.brand{font-size:10px;color:var(--mt);font-weight:800;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ti{font-size:13px;font-weight:750;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--tx);text-decoration:none}
.grid:not(.list) .ti{min-height:2.7em}
a.ti:hover{color:var(--pr)}
.ct{font-size:11px;color:var(--mt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-top:2px}
.pr b{font-size:20px;font-weight:800;letter-spacing:-.65px;font-variant-numeric:tabular-nums}
.pr s{color:var(--mt);font-size:12px}
.sv{font-size:11.5px;color:var(--ok);font-weight:750}
.sv i{font-style:normal;color:var(--hot)}
.was{font-size:12px;color:var(--mt)}
.acts{display:flex;gap:6px;margin-top:auto;padding-top:8px}
.acts button{flex:1;min-width:0;height:33px;border-radius:8px;font-size:12px;font-weight:750;background:var(--wash);color:var(--ok);display:inline-flex;align-items:center;justify-content:center;gap:5px}
.acts button:hover,.acts .add.in{background:var(--ac);color:var(--on)}
.acts .hide{flex:none;width:32px;background:var(--sf2);color:var(--mt)}
.acts .hide:hover{background:var(--bd);color:var(--tx)}
.empty{color:var(--mt);background:var(--sf);border:1px solid var(--bd);border-radius:9px;padding:42px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px}
.empty .ei{width:56px;height:56px;border-radius:16px;background:var(--sf2);color:var(--pr);display:grid;place-items:center;margin-bottom:8px}
.empty b{display:block;color:var(--tx);font-size:18px;font-weight:800}
.drawer{position:absolute;top:0;right:0;bottom:0;width:min(420px,100%);background:var(--sf);display:flex;flex-direction:column;transform:translateX(105%);transition:transform .22s;z-index:5;box-shadow:-16px 0 40px rgba(0,0,0,.16)}
.drawer.open{transform:none}
.drawer header{gap:10px}
.drawer header b{flex:1;display:flex;align-items:center;gap:10px;font-size:17px;font-weight:800}
.dl{flex:1;overflow:auto;padding:6px 20px}
.li{display:flex;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--bd)}
.li img{width:52px;height:52px;border-radius:10px;object-fit:cover;background:var(--sf2)}
.li div{flex:1;min-width:0;font-size:13px}.li .ti{-webkit-line-clamp:1;font-size:13.5px}
.li s{color:var(--mt);font-size:12px;margin-left:6px}
.qty{display:flex;align-items:center;gap:8px;font-weight:800}.qty button{width:30px;height:30px;border-radius:9px;background:var(--sf2);display:grid;place-items:center}
.df{padding:18px 20px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:10px}
.df .tot{font-size:24px;font-weight:800;letter-spacing:-.6px}
.toast{position:absolute;left:50%;bottom:24px;transform:translateX(-50%) translateY(80px);background:var(--tx);color:var(--bg);padding:12px 18px;border-radius:12px;opacity:0;transition:.2s;pointer-events:none;z-index:9;max-width:90%;font-weight:600}
.toast.on{transform:translateX(-50%);opacity:1}
kbd{border:1px solid var(--bd);border-radius:5px;padding:0 5px;font-size:11px;font-weight:700}
.tg.low{background:var(--wash);color:var(--ok)}
.up{font-size:12px;color:var(--mt);font-weight:600}
.hist{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--mt);font-weight:600;margin-top:2px}
.hist svg{flex:none}
.watch{background:var(--sf);border:1px solid var(--bd);border-radius:16px;padding:14px 16px;margin-bottom:18px}
.wh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.wh b{display:flex;align-items:center;gap:8px;font-weight:800}.wh b .i{color:var(--hot);fill:var(--hot)}
.wh span{color:var(--mt);font-size:12.5px;font-weight:600}
.wl{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px}
.mini{flex:none;width:230px;display:flex;gap:10px;align-items:center;border:1px solid var(--bd);border-radius:12px;padding:8px;text-decoration:none;color:inherit;background:var(--bg)}
.mini img{width:48px;height:48px;border-radius:9px;object-fit:cover;background:var(--sf2)}
.mini div{min-width:0;font-size:12.5px}.mini .ti{-webkit-line-clamp:1;font-size:13px}
.mini em{font-style:normal;font-weight:700;font-size:11.5px}.mini .dn{color:var(--ok)}.mini .upx{color:var(--hot)}.mini .eq{color:var(--mt)}
.check{max-width:520px;margin:40px auto;background:var(--sf);border:1px solid var(--bd);border-radius:20px;padding:24px}
.check h3{font-size:19px;font-weight:800;margin-bottom:14px;letter-spacing:-.3px}
.scan-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.scan-actions .btn,.refine .btn{width:auto;padding:0 14px}
.scan-help{margin-top:16px;color:var(--mt);font-size:12px}
.scan-help summary{cursor:pointer;padding:5px 0}
.scan-details{margin:0 0 14px;padding:8px 12px;background:var(--sf);border:1px solid var(--bd);border-radius:10px;font-size:12px}
.scan-details summary{cursor:pointer;font-weight:700}
.scan-table{max-height:270px;overflow:auto;margin-top:8px}
.scan-table table{width:100%;border-collapse:collapse;text-align:left}
.scan-table th,.scan-table td{padding:5px 8px;border-bottom:1px solid var(--bd)}
.scan-details .note{margin-top:6px}
.ck{display:flex;gap:12px;padding:10px 0;border-top:1px solid var(--bd)}
.ck>span{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;flex:none}
.ck.ok>span{background:color-mix(in srgb,var(--ok) 16%,var(--sf));color:var(--ok)}
.ck.no>span{background:color-mix(in srgb,var(--hot) 16%,var(--sf));color:var(--hot)}
.ck.q>span{background:var(--sf2);color:var(--mt)}
.ck b{font-weight:700}.ck p{color:var(--mt);font-size:12.5px;margin-top:2px}
.tabs{display:flex;align-items:center;gap:6px;margin-bottom:12px;flex-wrap:wrap;border-bottom:1px solid var(--bd)}
.tabs button{height:35px;padding:0 12px;border-bottom:2px solid transparent;font-weight:700;font-size:13px;color:var(--mt)}
.tabs button.on{color:var(--pr);border-color:var(--pr)}
.live{display:inline-flex;align-items:center;gap:6px;margin-left:auto;font-size:12.5px;font-weight:700;color:var(--pr)}
.live .i{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
.sec{margin-bottom:28px}
.sh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px}
.sh h3{font-size:18px;font-weight:800;letter-spacing:-.3px}
.sh span{color:var(--mt);font-size:12.5px;font-weight:600}
.mob{display:none}
.picker{position:absolute;z-index:7;left:50%;top:50%;transform:translate(-50%,-50%);width:min(580px,calc(100% - 24px));max-height:calc(100% - 40px);display:flex;flex-direction:column;background:var(--sf);border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.3);overflow:hidden;animation:fade .15s}
.ph{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px;border-bottom:1px solid var(--bd)}
.ph b{display:block;font-size:18px;font-weight:800;letter-spacing:-.3px}.ph small{color:var(--mt);font-size:12.5px;font-weight:600}
.ib.soft{background:var(--sf2);color:var(--tx)}.ib.soft:hover{background:var(--bd)}
.pb{padding:18px 20px;overflow:auto}
.scan-fields{display:grid;gap:12px;margin-top:12px}.scan-fields .facet{align-items:center}.scan-fields .row{justify-content:flex-start;gap:8px}
.pf{display:flex;gap:10px;padding:14px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--bd)}.pf .btn{flex:1;width:auto;padding:0 14px}.pf .btn.ghost{flex:0 0 auto}
.btn[disabled]{opacity:.45;pointer-events:none}
.tgb .dot{top:7px;right:7px}
.tgt{display:flex;align-items:center;gap:12px}
.tgi{width:42px;height:42px;border-radius:12px;background:#229ed9;color:#fff;display:grid;place-items:center;flex:none}
.ph small.ok{color:var(--ok)}
.tgs{list-style:none;padding:0;margin:0 0 16px;counter-reset:t;display:flex;flex-direction:column;gap:14px}
.tgs li{counter-increment:t;position:relative;padding-left:40px;display:flex;flex-direction:column;gap:6px}
.tgs li:before{content:counter(t);position:absolute;left:0;top:-1px;width:28px;height:28px;border-radius:9px;background:var(--sel);color:var(--pr);font-weight:800;font-size:13px;display:grid;place-items:center}
.tgs b{font-weight:800}.tgs span{color:var(--mt);font-size:13px}
.tgs code{font:12px ui-monospace,Menlo,monospace;background:var(--sf2);border-radius:5px;padding:0 5px}
.tlink{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 13px;border-radius:99px;background:#229ed9;color:#fff;font-weight:700;font-size:12.5px;text-decoration:none}
.tlink:hover{background:#1c8bc0}
.scrim{position:absolute;inset:0;background:rgba(10,12,16,.45);z-index:4;animation:fade .2s}.scrim.side{z-index:3}@keyframes fade{from{opacity:0}}
.body{position:relative}
.app :focus-visible{outline:2px solid var(--pr);outline-offset:2px}.masthead{gap:10px;height:70px;padding-inline:var(--gutter)}
.masthead .logo{margin-right:18px}.masthead .mk{border-radius:13px}.logo b{font-size:16px}.build-badge{margin-top:2px}.masthead .sp{flex:0 1 48px;margin-inline-start:auto}
.search input,.search button{height:42px}.search input{padding-right:52px}.search button{width:40px;height:40px;right:2px}.search input::placeholder{color:var(--mt)}
.ib,.hb,.sb,.btn,.btn.ghost{height:42px;border-radius:10px}.ib{width:42px}.hb,.sb{min-width:42px}
.delivery-line{padding:3px var(--gutter);display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap}.location-chip{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 10px;color:var(--pr);font-weight:750;border-radius:9px}.location-chip:hover{background:var(--sel)}.location-text{max-width:min(62vw,420px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.location-hint a{color:var(--pr)}
.scan-progress{padding:8px var(--gutter);gap:12px;min-height:34px;background:var(--sel);color:var(--pr)}.scan-progress progress{flex:none;width:clamp(65px,17vw,180px);height:7px;border:0;border-radius:20px;overflow:hidden;background:var(--bd)}.scan-progress progress::-webkit-progress-bar{background:var(--bd)}.scan-progress progress::-webkit-progress-value{background:var(--pr)}
.workspace{max-width:1520px}.pagehead{align-items:center}.pagehead h1{overflow-wrap:anywhere}.pagehead>div{min-width:0}.pagehead .count{max-width:48%;text-align:right}.tabs{gap:8px}.tabs button{height:40px}
.refine{box-shadow:var(--shadow);border-radius:16px}.refine .reset{min-height:40px}.facetmenu .options{position:static;margin-top:4px;max-width:100%;box-shadow:none}.facetmenu .chip{white-space:normal;text-align:left}
.grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,188px),1fr));gap:clamp(10px,1.25vw,20px)}.grid.list{grid-template-columns:1fr}
.card{border-radius:17px;box-shadow:var(--shadow)}.card:focus-within{outline:2px solid var(--pr);outline-offset:2px}.card:hover{box-shadow:var(--shadow)}
.im{height:auto;aspect-ratio:1.55;min-height:106px;padding:14px;color:var(--mt);grid-template-rows:minmax(0,1fr)}.im img{max-width:100%;mix-blend-mode:multiply}.dark .im:has(img){background:#e2e9e2}.dark .im img{mix-blend-mode:normal}
.dc{display:flex;align-items:baseline;gap:3px;border-radius:99px;background:var(--ac);padding:6px 9px}.fv{width:40px;height:40px}.inf{padding:12px 14px 14px;gap:5px}
.brandline{flex-wrap:wrap;justify-content:flex-start}.store-tag{color:var(--ok);background:var(--wash);padding:2px 6px;border-radius:5px;font-size:10px;font-weight:800;white-space:nowrap}.store-tag.unverified{color:var(--hot);background:var(--sf2)}
.pr b{font-size:23px}.acts button{height:40px}.acts .hide{width:40px}.pr,.sv,.up{overflow-wrap:anywhere}
.empty{border-radius:17px}.loading-grid{margin-top:14px}.skeleton{min-height:190px;border:1px solid var(--bd);border-radius:17px;background:var(--sf);overflow:hidden}.skeleton span{display:block;height:110px;background:var(--sf2)}.skeleton i{display:block;height:8px;width:65%;background:var(--sf2);border-radius:8px;margin:12px}.skeleton i:last-child{width:45%}
.drawer:not(.open){display:none}.qty button{width:40px;height:40px}.drawer header{padding:12px 16px;height:auto;min-height:62px}.drawer header b{min-width:0}
.check.setup{max-width:820px;margin:clamp(4px,3vh,32px) auto;padding:clamp(14px,2.8vw,28px);border-radius:24px;box-shadow:var(--shadow)}
.setup-intro{padding:clamp(14px,2.6vw,28px);margin-bottom:16px;border:1px solid var(--bd);border-radius:17px;background:linear-gradient(115deg,var(--hero),var(--sf))}
.setup-intro h1{font-size:clamp(24px,4vw,38px);line-height:1.08;letter-spacing:-.045em;margin:5px 0 7px}
.scan-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:0}.scan-fields .facet{display:grid;gap:7px;align-content:start}.scan-fields .setup-wide{grid-column:1/-1}
.scan-fields .label{color:var(--tx);letter-spacing:.08em}.scan-fields .mode-field .chips{gap:3px;background:var(--sf2);padding:4px;border-radius:13px;width:max-content;max-width:100%}.mode-field .chip{border-radius:9px;background:transparent;border-color:transparent}.mode-field .chip.on{background:var(--sf);border-color:var(--bd);box-shadow:0 1px 3px #0001}
.scan-fields .sort-field{grid-template-columns:auto minmax(0,210px);align-items:center}.scan-fields .sort-field select{width:100%;max-width:none}
.preset-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.preset-tile{display:flex;align-items:center;text-align:left;gap:9px;min-height:64px;padding:9px 12px;border-radius:13px;border:1px solid var(--bd);background:var(--bg)}.preset-tile .i{color:var(--pr)}.preset-tile b,.preset-tile small{display:block;line-height:1.24}.preset-tile b{font-size:13px}.preset-tile small{color:var(--mt);font-size:11px;margin-top:3px}.preset-tile:hover,.preset-tile[aria-pressed=true]{border-color:var(--pr);background:var(--sel)}
.setup .scan-actions .btn:not(.ghost),.pf .btn:not(.ghost){min-width:145px;box-shadow:0 4px 12px #0874482c}.scan-help summary{min-height:40px;padding-block:9px}
.picker{width:min(690px,calc(100% - 24px))}.picker .ph>div{min-width:0;overflow-wrap:anywhere}.picker .ph button{flex:none}
.mobile-actions{display:none}.tools-shortcuts{gap:6px;flex-wrap:wrap}.tlink{background:#136588}.tlink:hover{background:#104d6a}.tgi{background:#136588}
@media(max-width:1050px){
 .tools-shortcuts{display:flex}.masthead .head-secondary,.masthead .sp{display:none}
 .masthead .logo{flex:1 1 0;margin-right:0;min-width:0}.logo>div{min-width:0}.logo b{overflow:hidden;text-overflow:ellipsis}.masthead .search{min-width:0;max-width:none}
 main{padding:clamp(12px,2vw,24px) var(--gutter) 26px}
}
@media(max-width:600px){
 .masthead{height:auto;padding:8px 12px;gap:7px;flex-wrap:wrap}.masthead .logo{gap:8px}.logo .mk{width:34px;height:34px}.logo b{font-size:14px}
 .masthead .search{order:9;flex-basis:100%}.masthead .hb,.masthead .sb{width:42px;padding:0}.masthead .lb{display:none}
 .picker{top:auto;bottom:0;left:0;transform:none;width:100%;max-height:92%;border-radius:20px 20px 0 0}.ph,.pb,.pf{padding-inline:14px}
 .facet select,.facet .chip,.facet input[type=search],.chip,.fld,.tlink{height:40px}.facet .chip,.chip{padding-inline:8px}
}
@media(max-width:480px){
 .app{--gutter:12px}.delivery-line{gap:2px 8px}.location-chip{padding-inline:4px}.location-hint{padding-bottom:5px}
 .check.setup{margin:0 auto;padding:12px;border-radius:17px}.setup-intro{margin-bottom:12px;padding:13px}.setup .scan-actions{position:sticky;bottom:0;z-index:2;margin-top:11px;padding:6px 0;background:var(--sf)}.setup .scan-actions .btn:not(.ghost){width:100%}
 .scan-fields{grid-template-columns:minmax(0,1fr);gap:11px}.preset-grid{gap:5px}.preset-tile{display:block;min-height:67px;padding:6px}.preset-tile .i{display:none}.preset-tile b{font-size:11.5px}.preset-tile small{font-size:10px}
 .pagehead{gap:8px;margin-bottom:9px}.pagehead .count{font-size:11px}.tabs{gap:4px}.tabs button{padding-inline:9px}.live{font-size:10px}
 .desktop-sort,.refine:not(.expanded){display:none}.refine{padding:10px}.refinerow{gap:9px}.facet{gap:5px}.facet select{max-width:135px}
 .mobile-actions{display:grid;grid-template-columns:minmax(0,.75fr) minmax(0,.8fr) minmax(0,1.35fr);gap:6px;align-items:center;padding:7px var(--gutter) max(7px,env(safe-area-inset-bottom));background:var(--sf);border-top:1px solid var(--bd);box-shadow:0 -4px 18px #0001}.mobile-actions button{padding:0 5px;gap:4px}.mobile-sort{display:flex;align-items:center;gap:4px;font-size:11px;font-weight:750;padding:0 6px;border:1px solid var(--bd);height:42px;border-radius:10px}.mobile-sort select{min-width:0;width:100%;height:40px;border:0;background:transparent;padding:0;font-size:11px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.grid.list{grid-template-columns:1fr}.grid .card:hover{transform:none}.im{aspect-ratio:1.4;min-height:90px;padding:9px}.list .im{width:80px;height:auto}.inf{padding:8px;gap:4px}.ti{font-size:12.5px}.brand{font-size:9.5px}.pr b{font-size:19px}.pr s{font-size:11px}.up{font-size:10px}.dc{font-size:12px;left:6px;top:6px;padding:4px 6px}.fv{right:5px;top:5px}.acts button{font-size:11px;gap:3px}.acts .add .i{display:none}
 .sh h3{font-size:15px}.sh span{text-align:right;font-size:11px}.toast{bottom:calc(68px + env(safe-area-inset-bottom))}
}
@media(max-width:340px){
 .grid:not(.list){grid-template-columns:minmax(0,1fr)}.masthead .logo .mk{display:none}.mobile-actions .btn .i{display:none}
}
@media(prefers-reduced-motion:reduce){
 *,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}
}
/* store skin */
.app{--bg:#f1f3f6;--sf:#fff;--sf2:#f0f4ff;--tx:#212121;--mt:#5f6368;--bd:#e0e0e0;--pr:#2874f0;--pr2:#1c5fd1;--ac:#c9440a;--on:#fff;--ok:#388e3c;--hot:#d32f2f;--sel:#e8f0fe;--wash:#eef4ff;--im:#fff;--hero:#e8f0fe;--hbg:#2370e8;--htx:#fff;--hmt:#dbe7ff;--hib:rgba(0,0,0,.16);--mk:#ffe500;--mkt:#2874f0;--hsb:#ffe500;--hsbt:#212121}
.app.dark{--bg:#0f1420;--sf:#172030;--sf2:#1f2b40;--tx:#eef2fa;--mt:#a9b4c8;--bd:#2b3850;--pr:#6ea8ff;--pr2:#9cc3ff;--ac:#c9440a;--on:#fff;--ok:#6fcf73;--hot:#ff8a80;--sel:#1d2c47;--wash:#1a2840;--im:#1b2436;--hero:#1a2840;--hbg:#172337}
header{background:var(--hbg);color:var(--htx);border-bottom:0;box-shadow:0 2px 8px rgba(0,0,0,.14)}header .logo small,header .flag{color:var(--hmt)}header .flag{background:var(--hib)}header .logo .mk{background:var(--mk);color:var(--mkt)}header .ib,header .hb{background:var(--hib);color:var(--htx);border-color:transparent}header .ib:hover,header .hb:hover{background:var(--hib);filter:brightness(1.15)}header .search input{background:#fff;color:#111;border-color:transparent}header .search input:focus{background:#fff;border-color:var(--hsb)}header .sb{background:var(--hsb);color:var(--hsbt)}header .dot{box-shadow:none}
.card{border-radius:4px;border:0;box-shadow:0 1px 2px rgba(0,0,0,.16)}.card:hover{transform:none;box-shadow:0 3px 12px rgba(0,0,0,.18)}.grid{gap:10px}.btn,.sb,.ib,.hb,.search input,.search button,.fld{border-radius:2px}.chip{border-radius:4px}
header .search input::placeholder{color:#5f6368;opacity:1}
/* Tools: a pop-up, never a sidebar */
.app.dark{color-scheme:dark}
aside{position:absolute;z-index:6;inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 24px));max-height:calc(100% - 32px);padding:18px 20px 24px;gap:16px;border:0;border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.3);transition:none;visibility:hidden;scrollbar-width:thin;scrollbar-color:var(--bd) transparent}
aside.open{transform:translate(-50%,-50%);visibility:visible;box-shadow:0 24px 70px rgba(0,0,0,.3)}
aside>*{flex:none}.scrim.side{display:block;z-index:5}
aside>.toolhead,aside>.sidehead{position:sticky;top:-18px;z-index:1;margin:-18px -20px 0;padding:16px 20px 8px;background:var(--sf)}
.toolhead{display:flex;align-items:center;justify-content:space-between;gap:12px}.toolhead h3{font-size:18px}
@media(max-width:900px){aside,aside.open{left:0;top:auto;bottom:0;transform:none;width:100%;max-height:88%;border-radius:20px 20px 0 0;padding-bottom:calc(24px + env(safe-area-inset-bottom))}}
`;
  root.innerHTML = '<style>' + CSS + '</style><div class="app" id="app"></div>';
  const app = root.getElementById('app');

  const locationKey = KEY + ':delivery-pincode';
  let sideOpen = false, locationHint = false, locationRequested = false, lastPincode = '';
  try { if (!OFFSITE) lastPincode = sessionStorage.getItem(locationKey) || ''; } catch (e) { /* storage unavailable */ }
  function syncDeliveryLocation() {
    const { pincode } = deliveryInfo();
    if (pincode && pincode !== lastPincode) {
      if (lastPincode || locationRequested) {
        S.locationChanged = true;
        if (S.scanning) {
          S.ctl.disposed = true; stopScan();
          if (rq) { clearTimeout(rq); rq = 0; }
          S.scanning = false; S.tried = true; S.finishedAt = Date.now();
          for (const detail of S.scanDetails) if (!detail.stop) detail.stop = 'Delivery location changed';
        }
        save();
      }
      locationHint = false;
      lastPincode = pincode;
      try { sessionStorage.setItem(locationKey, pincode); } catch (e) { /* storage unavailable */ }
    }
    return pincode;
  }
  let locationLoading = false, locationWatch = 0;
  async function refreshDeliveryLocation() {
    if (OFFSITE || locationLoading || retired) return;
    locationLoading = true;
    if (host.style.display !== 'none' && !deliveryInfo().pincode) render();
    try { await fetchDeliveryInfo(lifecycle.signal); } catch (e) { /* offline, signed out or closed */ }
    locationLoading = false;
    if (!retired && host.style.display !== 'none') render();
  }
  function watchLocationChange() {
    const where = () => { const { pincode, label } = deliveryInfo(); return pincode ? pincode + '|' + label : ''; };
    const before = where();
    let ticks = 0;
    clearInterval(locationWatch);
    locationWatch = setInterval(() => {
      ticks++;
      if (retired || ticks > 120) { clearInterval(locationWatch); return; }
      if (ticks % 3 === 0) void refreshDeliveryLocation();
      const now = where();
      if (now && now !== before) { clearInterval(locationWatch); api.show(); }
    }, 1000);
  }
  const chip = (act, id, label, selected) => `<button class="chip${selected ? ' on' : ''}" data-act="${act}" data-id="${esc(id)}" aria-pressed="${selected}">${esc(label)}</button>`;
  function scanUI() {
    return `<div><h4>${ic('scan', 15)}Scan</h4>
  ${P.locUI(store, esc)}
  <p class="note" style="margin-top:6px">Deep scan checks only the categories you choose. Auto search looks for everyday products and your own words.</p></div>
 ${S.scanning ? `<button class="btn stop" data-act="stop">${ic('stop')}Stop scan</button>` : `<button class="btn" data-act="deep">${ic('scan')}Deep scan</button><button class="btn ghost full" data-act="auto">${ic('search', 16)}Auto search</button>`}`;
  }
  function scanDraft(mode, keyword, inline) {
    const draft = { mode, keyword, inline, groups: store.groups.filter(id => BROWSE_GROUPS.some(g => g.id === id)), minDisc: store.minDisc, maxPrice: store.maxPrice,
      discounts: selected(store.discountBands), prices: selected(store.priceBand), sort: store.sort };
    if (mode === 'top' && !keyword && !store.scanConfigured && draft.minDisc === 50
      && !draft.maxPrice && !draft.discounts.length && !draft.prices.length) applyScanPreset(draft, 'steals');
    return draft;
  }
  function applyScanPreset(pick, id) {
    Object.assign(pick, { mode: pick.mode === 'auto' ? 'auto' : 'top', minDisc: id === 'steals' ? 70 : id === 'high' ? 80 : 50,
      discounts: [], prices: id === 'steals' ? ['under50'] : [], maxPrice: 0 });
  }
  const BROWSE_GROUPS = GROUPS;
  function scanFields(pick) {
    const deep = pick.mode === 'deep', auto = pick.mode === 'auto' && !pick.keyword;
    return `<div class="scan-fields">
 ${pick.keyword ? '' : `<div class="facet setup-wide mode-field" role="group" aria-label="Scan mode"><span class="label">Mode</span><div class="chips">${chip('pmode', 'top', 'Top discounts', !deep && !auto)}${chip('pmode', 'auto', 'Auto search', auto)}${chip('pmode', 'deep', 'Deep scan', deep)}</div></div>`}
 ${auto ? `<div class="facet setup-wide" role="group" aria-label="Search lists"><span class="label">What to look for</span><div class="chips">${AUTO_LISTS.map(([id, label]) => chip('alist', id, label, store.autoLists.includes(id))).join('')}</div>
 <div class="row"><button class="chip" data-act="alistall">Select all</button><button class="chip" data-act="alistnone">Clear</button></div>
 <input class="fld" data-in="autoWords" type="text" enterkeyhint="go" autocomplete="off" aria-label="Your own searches, separated by commas" placeholder="Your own, e.g. basmati rice, nutella" value="${esc(store.autoWords)}" maxlength="400">
 <p class="note">Checks every Flipkart Minutes aisle and keeps the deals that match. Separate your own with commas, up to ${OWN_WORDS_MAX}. Hunter remembers them.</p></div>` : ''}
 ${!deep && !pick.keyword ? `<div class="facet setup-wide" role="group" aria-label="Scan presets"><span class="label">Presets</span><div class="preset-grid">${[
    ['steals', 'Grocery steals', '70%+ under ₹50', '70%+ under ₹50 (grocery steals)', 70, 'under50', 'bag'],
    ['high', 'Biggest discounts', '80%+ off', 'Biggest discounts · 80%+ off', 80, '', 'tag'],
    ['wide', 'Wider search', '50%+ · Any price', 'Wider search · 50%+ · Any price', 50, '', 'scan']
  ].map(([id, label, description, accessible, min, price, icon]) => `<button class="preset-tile" data-act="pscanpreset" data-id="${id}" aria-label="${accessible}"
    aria-pressed="${!pick.discounts.length && !pick.maxPrice && pick.minDisc === min && pick.prices.join() === price}">${ic(icon, 16)}<span><b>${label}</b><small>${description}</small></span></button>`).join('')}</div></div>` : ''}
 <div class="facet" role="group" aria-label="Discount bands"><span class="label">Discount</span><div class="chips">${chip('pdiscount', '', 'Any', !pick.discounts.length && !pick.minDisc)}${DISCOUNT_TIERS.map((lo, i) => chip('pdiscount', lo, DISCOUNT_TIERS[i + 1] ? `${lo}–${DISCOUNT_TIERS[i + 1] - 1}%` : `${lo}%+`, pick.discounts.includes(lo))).join('')}${pick.minDisc ? `<span class="count">Min ${pick.minDisc}%</span>` : ''}</div></div>
 <div class="facet" role="group" aria-label="Price bands"><span class="label">Price</span><div class="chips">${chip('pprice', '', 'Any price', !pick.prices.length && !pick.maxPrice)}${Object.entries(PRICE_BANDS).map(([id, [label]]) => chip('pprice', id, label, pick.prices.includes(id))).join('')}${pick.maxPrice ? `<span class="count">Up to ${$inr(pick.maxPrice)}</span>` : ''}</div></div>
 <label class="facet setup-wide sort-field"><span class="label">Sort</span><select data-in="psort">${Object.entries(SORTS).map(([id, [label]]) => `<option value="${id}"${id === pick.sort ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
 ${deep ? `<div class="facet setup-wide" role="group" aria-label="Categories"><span class="label">Categories</span><div class="chips">${BROWSE_GROUPS.map(g => chip('grp', g.id, g.name, pick.groups.includes(g.id))).join('')}</div>
 <div class="row"><button class="chip" data-act="all">Select all</button><button class="chip" data-act="none">Clear</button></div></div>` : ''}
 </div>`;
  }
  const autoLabel = () => { const n = autoWords().length; return `Look for ${n} ${n === 1 ? 'product' : 'products'}`; };
  function startScanButton(pick) {
    const auto = pick.mode === 'auto' && !pick.keyword;
    return `<button class="btn" data-act="pstart" ${(pick.mode === 'deep' && !pick.groups.length) || (auto && !autoWords().length) ? 'disabled' : ''}>${ic('scan')}<span id="pgo">${auto ? autoLabel() : 'Scan'}</span></button>`;
  }
  function pickerUI() {
    return `<div class="scrim" data-act="pclose" style="z-index:6"></div><div class="picker" role="dialog" aria-label="Choose what to scan">
 <div class="ph"><div><b>Choose your scan filters</b><small>${S.pick.keyword ? 'Search: ' + esc(S.pick.keyword) : esc(PLATFORM)}</small></div><button class="ib soft" data-act="pclose" title="Close">${ic('x')}</button></div>
 <div class="pb">${scanFields(S.pick)}</div>
 <div class="pf"><button class="btn ghost" data-act="pclose">Cancel</button>${startScanButton(S.pick)}</div></div>`;
  }
  function openPicker(mode, keyword = '') {
    if (OFFSITE) { toast('Open ' + PLATFORM + ' to fetch live deals.'); return; }
    if (typeof captureUI === 'function') { autoScroll(); return; }
    if (S.scanning) return;
    sideOpen = false; S.pick = scanDraft(mode, keyword, !keyword && !S.tried && !S.products.size); render();
  }
  // Telegram setup, opened from the header.
  function tgModal() {
    const t = store.tg, ready = tgReady();
    const status = ready ? (t.on ? 'Connected · alerts on' : 'Connected · alerts off') : 'Not set up yet · about 2 minutes';
    return `<div class="scrim" data-act="tgclose" style="z-index:6"></div><div class="picker" role="dialog" aria-label="Telegram alerts">
 <div class="ph"><div class="tgt"><span class="tgi">${ic('send', 20)}</span><div><b>Telegram alerts</b><small class="${ready && t.on ? 'ok' : ''}">${status}</small></div></div><button class="ib soft" data-act="tgclose" title="Close">${ic('x')}</button></div>
 <div class="pb">
  <ol class="tgs">
   <li><b>Create a bot</b><span>Open BotFather, send <code>/newbot</code>, follow the prompts and copy the token.</span><a class="tlink" href="https://t.me/BotFather" target="_blank" rel="noopener">${ic('ext', 14)}Open @BotFather</a></li>
   <li><b>Press Start in your new bot</b><span>So it is allowed to message you.</span></li>
   <li><b>Get your chat ID</b><span>Userinfobot replies with a number: that is your chat ID.</span><a class="tlink" href="https://t.me/userinfobot" target="_blank" rel="noopener">${ic('ext', 14)}Open @userinfobot</a></li>
   <li><b>Paste both here</b>
    <input class="fld" type="password" data-in="tgToken" placeholder="Bot token" value="${esc(tgToken)}" autocomplete="off">
    <input class="fld" data-in="tgChat" placeholder="Chat ID" value="${esc(t.chat)}" autocomplete="off" inputmode="numeric"></li>
  </ol>
  <div class="tgcard ${t.on ? 'on' : ''} stack">
   <label class="sw"><input type="checkbox" data-in="tgOn" ${t.on ? 'checked' : ''}> <b>Send deals to Telegram</b></label>
   <label class="row" style="margin-top:4px"><span>Alert from (%)</span><input class="fld" style="width:96px" type="number" min="20" max="90" value="${t.minDisc}" data-in="tgMin"></label>
   <label class="sw"><input type="checkbox" data-in="tgDrops" ${t.drops ? 'checked' : ''}> Any price drop</label>
   <label class="sw"><input type="checkbox" data-in="tgWatch" ${t.watch ? 'checked' : ''}> Saved items that get cheaper</label>
  </div>
  <p class="note" style="margin-top:12px">Alerts go out after each scan. Each deal is sent once, and again only if it gets cheaper. The token is not saved; re-enter it after reloading the page. If the test fails on this store, install the userscript.</p>
 </div>
 <div class="pf"><button class="btn ghost" data-act="tgtest">${ic('send', 16)}Send test</button><button class="btn" data-act="tgclose">Done</button></div></div>`;
  }
  function sidebar() {
    return `<aside id="workspace-tools" class="${sideOpen ? 'open' : ''}" role="dialog" aria-label="Tools and settings">
 <div class="row sidehead"><h3>Tools and settings</h3><button class="ib soft" data-act="side" aria-label="Close tools">${ic('x', 17)}</button></div>
 <div class="mob tools-shortcuts"><button class="chip" data-act="theme">${ic('moon', 14)}Theme</button><button class="chip" data-act="tgopen">${ic('send', 14)}Telegram ${store.tg.on && tgReady() ? 'on' : 'off'}</button><button class="chip" data-act="panel">${ic('bag', 14)}Shopping list</button></div>
 ${typeof captureUI === 'function' && !OFFSITE ? captureUI() : scanUI()}
 <div><h4>${ic('sliders', 15)}Custom deal filters</h4>
  <label class="row"><span>Min discount (%)</span><input class="fld" style="width:100px" type="number" min="0" max="100" value="${store.minDisc}" data-in="minDisc"></label>
  <label class="row" style="margin-top:8px"><span>Max price (₹)</span><input class="fld" style="width:100px" type="number" min="0" step="any" placeholder="Any" value="${store.maxPrice || ''}" data-in="maxPrice"></label>
  ${[...S.products.values()].some(p => p.inStock === false) ? `<label class="sw" style="margin-top:16px"><input type="checkbox" data-in="stockOnly" ${store.stockOnly ? 'checked' : ''}> In stock only</label>` : ''}
  <label class="sw" style="margin-top:16px"><input type="checkbox" data-in="favOnly" ${S.favOnly ? 'checked' : ''}> Saved only</label>
  <label class="sw" style="margin-top:10px"><input type="checkbox" data-in="newOnly" ${S.newOnly ? 'checked' : ''}> New or price dropped</label></div>
 <div><h4>${ic('download', 15)}Export</h4><div class="chips"><button class="chip" data-act="csv">${ic('download', 14)}CSV</button><button class="chip" data-act="json">${ic('download', 14)}JSON</button><button class="chip" data-act="selftest">${ic('check', 14)}Self-test</button><button class="chip" data-act="copyall">${ic('copy', 14)}Copy top 20</button><button class="chip" data-act="unhide">${ic('eyeoff', 14)}Unhide (${store.hidden.length})</button></div>
  <p class="note" style="margin-top:14px"><kbd>/</kbd> search &nbsp;<kbd>S</kbd> scan &nbsp;<kbd>Esc</kbd> close</p></div>
 <div><h4>${ic('info', 15)}Diagnostics</h4><button class="btn ghost" data-act="debugreport">${ic('copy', 14)}Copy debug report</button><p class="note">Includes your delivery pincode. Review before sharing.</p></div>
</aside>`;
  }
  function spark(p) {
    const pts = (store.hist[p.id] || []).map(x => x[1]);
    if (pts[pts.length - 1] !== p.price) pts.push(p.price);
    if (pts.length < 2) return '';
    const lo = Math.min(...pts), hi = Math.max(...pts), w = 64, h = 18, n = pts.length - 1;
    const xy = pts.map((v, i) => [Math.round(i / n * w), hi === lo ? h / 2 : Math.round(2 + (hi - v) / (hi - lo) * (h - 4))]);
    const last = xy[xy.length - 1];
    return `<div class="hist"><svg width="${w + 4}" height="${h}" viewBox="-2 0 ${w + 4} ${h}"><polyline points="${xy.map(a => a.join(',')).join(' ')}" fill="none" stroke="var(--pr)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.6" fill="var(--pr)"/></svg>Low ${$inr(lo)} · high ${$inr(hi)}</div>`;
  }
  function offsiteCard() {
    return `<div class="check"><h3>Open ${esc(PLATFORM)} to see live deals</h3><p class="note" style="font-size:14px">PriceDrop Hunter reads live prices inside your own ${esc(PLATFORM)} tab, so it can only fetch deals there.</p><p class="note" style="font-size:14px;margin-top:8px"><b>Userscript installed?</b> Hunter opens by itself on the store. <b>Using the bookmark?</b> After the store opens, tap your PriceDrop Hunter bookmark again on that page.</p><a class="btn" href="${STORE_URL}#pricedrop" target="_blank" rel="noopener" style="margin-top:16px;text-decoration:none">${ic('ext')}Open ${esc(PLATFORM)}</a></div>`;
  }
  function scanStatus() {
    const reasons = [...S.fetchErrors].map(([reason, count]) => esc(reason) + (count > 1 ? ` (×${count})` : ''));
    const result = S.products.size ? ['top', 'auto'].includes(S.scanMode) ? '; some sources could not be loaded.' : `; ${S.errors} ${S.errors === 1 ? 'category failed' : 'categories failed'}.` : '.';
    const empty = S.scanMode === 'auto' && !S.diag?.loggedOut ? 'No deals matched these words. Pick more lists, or try Top discounts.' : S.fetched ? 'No products could be verified as Flipkart Minutes. Try Deep scan for products from Flipkart Minutes category feeds.' : 'Flipkart returned no products. Check your Flipkart Minutes delivery address, or try the other scan mode.';
    return `<p class="note" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:12px 14px;margin-bottom:14px">Last scan fetched <b>${S.fetched} product${S.fetched === 1 ? '' : 's'}</b>${result}${reasons.length ? `<br><b>Fetch problem${reasons.length === 1 ? '' : 's'}:</b><br>${reasons.join('<br>')}` : '<br>' + empty}</p>`;
  }
  function debugReport() {
    const { minDisc, discountBands, priceBand, maxPrice, groups, sort, stockOnly } = store;
    const { requests, firstEmptyHtml, delivery } = S.ctl.debug || {};
    return JSON.stringify({ build: BUILD, delivery: { pincode: (delivery || deliveryInfo()).pincode }, filters: { minDisc, discountBands,
      priceBand, maxPrice, groups, sort, stockOnly, tab: S.tab, categories: S.cat, brand: S.brand,
      unit: S.unitBase, preset: S.preset, savedOnly: S.favOnly, newOnly: S.newOnly },
      usingFallback: !!S.usingFallback, requests: requests || [], firstEmptyHtml: firstEmptyHtml || null }, null, 2);
  }
  function scanDetails() {
    if (!S.scanDetails?.length) return '';
    const pages = S.scanDetails.reduce((sum, source) => sum + source.pages, 0);
    const notNow = S.scanDetails.reduce((sum, source) => sum + source.notNow, 0);
    const rows = S.scanDetails.map(source => `<tr><td>${esc(source.name)}</td><td>${source.pages}</td><td>${source.parsed}</td><td>${source.kept}</td><td>${source.notNow}</td><td>${esc(source.stop || 'In progress / queued')}</td></tr>`).join('');
    return `<details class="scan-details"><summary>Scan details · ${pages} pages · ${S.fetched} parsed · ${S.usingFallback ? S.products.size + ' unverified shown' : S.products.size + ' kept'}${notNow ? ' · ' + notNow + ' not verified' : ''}</summary>
 <div class="scan-table"><table><thead><tr><th>Source</th><th>Pages</th><th>Parsed</th><th>Verified kept</th><th>Not verified</th><th>Stop reason</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="note">Kept counts new unique products before filters. A deal listed by multiple sources is counted only once.</p></details>`;
  }
  function checklist() {
    const capture = typeof captureUI === 'function';
    const loc = typeof fkLocCheck === 'function' ? fkLocCheck() : (typeof P !== 'undefined' && P.locCheck ? P.locCheck() : null);
    const rows = [
      [true, 'You are on ' + PLATFORM, ''],
      [loc, 'Delivery location set', loc === false ? 'Set your delivery address on ' + PLATFORM + ', then reopen Hunter.' : 'Make sure your delivery address is set on ' + PLATFORM + '.'],
      [typeof GM_xmlhttpRequest === 'function' ? true : null, 'Userscript installed', 'Optional. Recommended for reliable Telegram alerts.'],
      [tgReady() ? true : null, 'Telegram connected', 'Optional. Open Telegram alerts from the header or Tools.']
    ];
    return `<div class="check setup"><div class="setup-intro"><span class="eyebrow">Flipkart Minutes · Deal finder</span><h1>Find the biggest discounts</h1>
 ${S.tried ? scanStatus() + scanDetails() : '<p class="note">Set your budget and discount range before you scan.</p>'}</div>
 ${S.pick?.inline ? scanFields(S.pick) + `<div class="scan-actions">${startScanButton(S.pick)}</div>` : `<div class="scan-actions"><button class="btn" data-act="${capture ? 'deep' : 'top'}">${ic('scan')}${capture ? 'Auto-scroll page' : 'Top discounts'}</button>${capture ? '' : '<button class="btn ghost" data-act="auto">Auto search</button><button class="btn ghost" data-act="deep">Deep scan</button><button class="btn ghost" data-act="editfilters">Edit filters</button>'}</div>`}
 <details class="scan-help"><summary>Delivery setup &amp; help</summary>${rows.map(([ok, t, hint]) => `<div class="ck ${ok ? 'ok' : ok === false ? 'no' : 'q'}"><span>${ic(ok ? 'check' : ok === false ? 'x' : 'info', 15)}</span><div><b>${t}</b>${!ok && hint ? `<p>${hint}</p>` : ''}</div></div>`).join('')}</details></div>`;
  }
  function card(p, fav, qtyMap) {
    const inList = qtyMap[p.id];
    const status = p.lowEver ? `<span class="tg low">${ic('star', 11)}Lowest ever</span>` : p.was ? `<span class="tg">${ic('arrowdown', 11)}Price drop</span>` : p.isNew ? '<span class="tg">New</span>' : '';
    return `<article class="card ${p.inStock ? '' : 'oos'}">
 <div class="im">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ic('bag', 26)}
  <span class="dc">${p.disc}% <small>OFF</small></span>
  <button class="fv ${fav ? 'on' : ''}" data-act="fav" data-id="${esc(p.id)}" aria-label="Save deal" aria-pressed="${fav}" title="${fav ? 'Saved' : 'Save'}">${ic('heart', 16)}</button></div>
 <div class="inf"><div class="brandline"><span class="store-tag ${p.unverified ? 'unverified' : ''}">${p.unverified ? 'Unverified' : 'Flipkart Minutes'}</span>${status}</div>
  ${p.brand ? `<span class="brand">${esc(p.brand)}</span>` : ''}
  <a class="ti" ${p.url ? `href="${esc(p.url)}" target="_blank" rel="noopener"` : ''}>${esc(p.title)}</a>
  <div class="ct">${esc(p.cat)}</div>
  <div class="pr"><b>${$inr(p.price)}</b><s>${$inr(p.mrp)}</s></div>
  <div class="sv">Save ${$inr(p.save)}${p.inStock ? '' : ' · <i>Out of stock</i>'}</div>
  ${p.unit ? `<div class="up">${unitLabel(p)}</div>` : ''}
  ${spark(p)}
  <div class="acts"><button class="add ${inList ? 'in' : ''}" data-act="add" data-id="${esc(p.id)}">${inList ? ic('check', 16) + 'In list · ' + inList : ic('plus', 16) + 'Add to list'}</button><button class="hide" data-act="hide" data-id="${esc(p.id)}" aria-label="Hide deal" title="Hide">${ic('eyeoff', 16)}</button></div></div></article>`;
  }
  function bestView(list) {
    if (!list.length) return '';
    return `<section class="sec"><div class="sh"><h3>Best deals right now</h3><span>${SORTS[effectiveSort()][0]}</span></div>${dealGrid(list, 'grid')}</section>`;
  }
  function dealGrid(list, view) {
    const fav = new Set(store.favs);
    return `<div class="grid ${view}">${list.slice(0, S.shown).map(p => card(p, fav.has(p.id), store.list)).join('')}</div>
 ${list.length > S.shown ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" data-act="more">Show more (${list.length - S.shown} left)</button></div>` : ''}`;
  }
  function refinementUI() {
    const products = [...S.products.values()];
    const categories = [...new Set(products.flatMap(categoriesOf).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const brands = brandOptions(products, S.brandQuery, S.brand);
    const units = new Set(products.map(p => p.unit?.base));
    const cats = selected(S.cat), prices = selected(store.priceBand), discounts = selected(store.discountBands);
    for (const c of cats) if (!categories.includes(c)) categories.push(c);
    if (S.unitBase) units.add(S.unitBase);
    const menu = (id, label, count, items) => `<details class="facetmenu" id="${id}" name="deal-facets"><summary class="chip ${count ? 'on' : ''}" data-menu="${id}">${label}${count ? ' · ' + count : ''}</summary><div class="options chips" role="group" aria-label="${label}">${items}</div></details>`;
    const option = (value, label, selected) => `<option value="${esc(value)}"${selected ? ' selected' : ''}>${esc(label)}</option>`;
    return `<section id="deal-filters" class="refine${S.filtersOpen ? ' expanded' : ''}" aria-label="Deal filters">
 <div class="refinerow">
  <div class="facet" role="group" aria-label="Discount bands"><span class="label">Discount</span><div class="chips">${chip('discount', '', 'Any', !discounts.length && !store.minDisc)}${DISCOUNT_TIERS.map((lo, i) => chip('discount', lo, DISCOUNT_TIERS[i + 1] ? `${lo}–${DISCOUNT_TIERS[i + 1] - 1}%` : `${lo}%+`, discounts.includes(lo))).join('')}${store.minDisc ? `<span class="count">Min ${store.minDisc}%</span>` : ''}</div></div>
  ${categories.length > 1 ? menu('categories', 'Category', cats.length, chip('category', '', 'All categories', !cats.length) + categories.map(c => chip('category', c, c, cats.includes(c))).join('')) : ''}
  ${menu('priceoptions', 'Price', prices.length || Number(!!store.maxPrice), chip('priceband', '', 'Any price', !prices.length && !store.maxPrice) + Object.entries(PRICE_BANDS).map(([id, [label]]) => chip('priceband', id, label, prices.includes(id))).join('') + (store.maxPrice ? `<span class="count">Up to ${$inr(store.maxPrice)}</span>` : ''))}
  ${brands.length || S.brandQuery ? `<div class="facet"><label class="label" for="brand-search">Brand</label><input id="brand-search" type="search" data-in="brandQuery" value="${esc(S.brandQuery || '')}" placeholder="Find a brand"><select data-in="brand" aria-label="Filter by brand">${option('', 'All brands', !S.brand)}${brands.map(({ key, label, count }) => option(key, label + ' (' + count + ')', S.brand === key)).join('')}</select></div>` : ''}
  ${Object.keys(UNIT_LABELS).some(unit => units.has(unit)) ? `<label class="facet"><span class="label">Compare</span><select data-in="unitBase">${option('', 'Any unit', !S.unitBase)}${Object.entries(UNIT_LABELS).filter(([unit]) => units.has(unit)).map(([unit, label]) => option(unit, label, S.unitBase === unit)).join('')}</select></label>` : ''}
  <label class="facet desktop-sort"><span class="label">Sort</span>${resultSort()}</label>
  ${S.tab !== 'best' ? `<div class="facet" role="group" aria-label="Card layout">${chip('view', 'grid', 'Grid', store.view === 'grid')}${chip('view', 'list', 'List', store.view === 'list')}</div>` : ''}
  ${menu('signals', 'Deal signals', Number(!!S.preset), Object.entries(PRESETS).map(([id, [label]]) => chip('preset', id, label, S.preset === id)).join(''))}
  ${S.scanning ? '' : '<button class="btn ghost" data-act="editfilters">Edit filters</button>'}
  <button class="reset" data-act="resetfilters">Reset filters</button>
 </div></section>`;
  }
  function resultSort() {
    const sort = effectiveSort();
    return `<select data-in="sort" aria-label="Sort deals">${Object.entries(SORTS).map(([id, [label]]) => `<option value="${id}"${sort === id ? ' selected' : ''}>${label}</option>`).join('')}</select>`;
  }
  function mainView() {
    if (OFFSITE) return `<main id="main">${offsiteCard()}</main>`;
    if (!S.tried && !S.products.size && !S.scanning) return `<main id="main">${checklist()}</main>`;
    const list = filtered();
    const tabs = [['best', 'Best deals'], ['all', 'All deals'], ['saved', 'Saved' + (store.favs.length ? ' · ' + store.favs.length : '')]];
    const head = `<div class="pagehead"><div><span class="eyebrow">Flipkart Minutes</span><h1>${S.searchTerm ? 'Deals for “' + esc(S.searchTerm) + '”' : 'Deal finder'}</h1></div><span class="count">${list.length} of ${S.products.size} deals${list.length < S.products.size ? ' shown by filters' : ''}</span></div>
 <div class="tabs" role="group" aria-label="Deal view">${tabs.map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}" data-act="tab" data-id="${k}">${l}</button>`).join('')}${S.scanning ? `<span class="live">${ic('scan', 14)}${S.scanMode === 'top' ? 'Fetching top discounts…' : `Scanning ${S.done}/${S.total}`}</span>` : ''}</div>`;
    let body;
    if (S.tab === 'best') {
      body = bestView(list) || `<div class="empty"><span class="ei">${ic(S.scanning ? 'scan' : 'tag', 26)}</span><b>${S.scanning ? 'Finding the best deals…' : 'No matching deals'}</b>${S.scanning ? 'Deals appear here as Flipkart returns them.' : 'Try another discount or price band, or reset your filters.'}</div>
       ${S.scanning ? `<div class="grid loading-grid" aria-hidden="true">${'<div class="skeleton"><span></span><i></i><i></i></div>'.repeat(4)}</div>` : ''}`;
    } else {
      const fav = new Set(store.favs);
      const noSaves = S.tab === 'saved' && !fav.size;
      body = list.length ? dealGrid(list, store.view)
        : `<div class="empty"><span class="ei">${ic(noSaves ? 'heart' : 'tag', 26)}</span><b>${noSaves ? 'Nothing saved yet' : 'No matching deals'}</b>${noSaves ? 'Tap the heart on any deal to keep an eye on it.' : 'Try another price band or reset your filters.'}</div>`;
    }
    return `<main id="main"><div class="workspace">${head}${refinementUI()}${S.usingFallback ? '<p class="scope-note" role="status">Showing unverified deals from Flipkart Minutes search URLs. Check Flipkart Minutes availability before buying, or try Deep scan.</p>' : ''}${!S.scanning && (!S.products.size || S.fetchErrors.size) ? scanStatus() : ''}${scanDetails()}${body}</div></main>`;
  }
  function drawer() {
    const items = Object.entries(store.list).map(([id, q]) => [listProduct(id), q]).filter(x => x[0]);
    const tot = items.reduce((s, [p, q]) => s + p.price * q, 0), mrp = items.reduce((s, [p, q]) => s + p.mrp * q, 0);
    return `<div class="drawer ${S.panel ? 'open' : ''}"><header><b>${ic('bag', 20)}Shopping list</b><button class="hb" data-act="clearlist">Clear</button><button class="ib" data-act="closepanel" title="Close">${ic('x')}</button></header>
 <div class="dl">${items.length ? items.map(([p, q]) => `<div class="li"><img src="${esc(p.img)}" alt=""><div><a class="ti">${esc(p.title)}</a>${p.unverified ? '<span class="tg">Unverified</span>' : ''}<b>${$inr(p.price * q)}</b><s>${$inr(p.mrp * q)}</s></div><div class="qty"><button data-act="dec" data-id="${esc(p.id)}">−</button>${q}<button data-act="inc" data-id="${esc(p.id)}">+</button></div></div>`).join('') : `<div class="empty"><span class="ei">${ic('bag', 26)}</span><b>Your list is empty</b>Tap “Add to list” on any deal.</div>`}</div>
 <div class="df"><div class="row"><span class="note">Total</span><span class="tot">${$inr(tot)}</span></div><div class="row"><span class="note">You save</span><b style="color:var(--ok);font-size:16px">${$inr(mrp - tot)}</b></div>
 <div class="row" style="gap:10px;margin-top:4px"><button class="btn ghost" style="flex:1" data-act="copylist">${ic('copy', 16)}Copy list</button><button class="btn" style="flex:1" data-act="openlinks">${ic('ext', 16)}Open all</button></div></div></div>`;
  }
  function isDarkTheme() { return store.themeChoice === 'dark'; }
  function render() {
    const dark = isDarkTheme();
    const keepScroll = (root.getElementById('main') || {}).scrollTop || 0;
    const sideScroll = (root.querySelector('aside') || {}).scrollTop || 0;
    const pickScroll = (root.querySelector('.picker .pb') || {}).scrollTop, openMenu = root.querySelector('.facetmenu[open]');
    const openDetails = !!root.querySelector('.scan-details[open]');
    const menuScroll = openMenu?.querySelector('.options').scrollTop;
    const active = root.activeElement, focused = active?.dataset;
    const brandCaret = focused?.in === 'brandQuery' ? [active.selectionStart, active.selectionEnd] : null;
    const count = Object.values(store.list).reduce((a, b) => a + b, 0);
    const pincode = OFFSITE ? '' : syncDeliveryLocation();
    const deliveryLabel = OFFSITE ? '' : deliveryInfo().label;
    const where = pincode ? 'Delivering to ' + (deliveryLabel.includes(pincode) ? deliveryLabel : pincode)
      : deliveryLabel ? 'Delivering to ' + deliveryLabel : locationLoading ? 'Detecting location…' : 'Set location';
    const pages = S.scanDetails?.reduce((sum, source) => sum + source.pages, 0) || 0;
    const capture = typeof captureUI === 'function' && !OFFSITE;
    app.className = 'app' + (dark ? ' dark' : '');
    app.innerHTML = `<header class="masthead">
 <div class="logo"><span class="mk">${ic('arrowdown', 20)}</span><div><b>Flipkart Minutes Deals</b><span class="build-badge">v${BUILD.version}</span></div></div>
 <form class="search">${ic('search', 17)}<input data-in="q" aria-label="Search deals" placeholder="Filter results or search Flipkart Minutes" value="${esc(S.q)}">${!OFFSITE && !S.scanning ? `<button type="submit" aria-label="Search Flipkart Minutes by keyword" title="Search Flipkart Minutes by keyword">${ic('ext', 15)}</button>` : ''}</form><span class="sp"></span>
 <button class="hb" data-act="side" aria-label="Tools and settings" aria-controls="workspace-tools" aria-expanded="${sideOpen}">${ic('sliders', 16)}<span class="lb">Tools</span></button>
 ${capture || OFFSITE ? '' : S.scanning ? `<button class="sb stop" data-act="stop" aria-label="Stop scan">${ic('stop', 16)}<span class="lb">Stop</span></button>` : `<button class="sb" data-act="top" aria-label="Fetch top discounts">${ic('scan', 16)}<span class="lb">Top discounts</span></button>`}
 <button class="hb tgb head-secondary" data-act="tgopen" aria-label="Telegram alerts" title="Telegram alerts">${ic('send', 16)}<span class="lb">Telegram</span><span class="dot ${store.tg.on && tgReady() ? 'on' : ''}"></span></button>
 <button class="ib head-secondary" data-act="theme" title="${dark ? 'Light' : 'Dark'} mode">${ic(dark ? 'sun' : 'moon')}</button>
 <button class="hb head-secondary" data-act="panel" aria-label="Shopping list" title="Shopping list">${ic('bag')}<span class="lb">List</span>${count ? `<span class="n">${count}</span>` : ''}</button>
 <button class="ib" data-act="close" title="Close (Esc)">${ic('x')}</button></header>
 ${updateVersion ? `<div class="update-banner"><span role="status">Update available v${esc(updateVersion)}</span><button class="btn ghost" data-act="update">Reload</button></div>` : ''}
 ${!OFFSITE ? `<div class="delivery-line"><button class="location-chip" data-act="delivery">${ic('bag', 15)}<span class="location-text">${esc(where)}</span>${ic('ext', 12)}</button>
   ${locationHint ? '<span class="location-hint">Change your pincode from the location bar at the top of Flipkart Minutes, then scan again.</span>'
    : S.locationChanged ? '<span class="location-hint" role="status">Location changed. Scan again for this area.</span>' : ''}</div>` : ''}
 ${S.scanning || S.finishedAt ? `<div class="scan-progress" role="status">${S.scanning
   ? `<progress aria-label="Scan sources complete" max="${S.total}" value="${S.done}"></progress><span>${pages} pages · ${S.fetched} items · ${S.done}/${S.total} sources</span>`
   : `<span>${S.ctl.stop ? 'Stopped' : S.ctl.limited ? 'Rate limited' : S.errors ? 'Done with errors' : 'Done'} in ${Math.round((S.finishedAt - S.startedAt) / 1000)}s · ${S.products.size} deals · ${pages} pages</span>`}</div>` : ''}
 <div class="body">${sideOpen ? '<div class="scrim side" data-act="side"></div>' : ''}${sidebar()}${mainView()}</div>
 ${!OFFSITE && !capture && (S.tried || S.scanning || S.products.size) ? `<nav class="mobile-actions" aria-label="Deal controls">
   <button class="btn" data-act="${S.scanning ? 'stop' : 'top'}">${ic(S.scanning ? 'stop' : 'scan', 16)}${S.scanning ? 'Stop' : 'Scan'}</button>
   <button class="btn ghost" data-act="refine" aria-controls="deal-filters" aria-expanded="${!!S.filtersOpen}">${ic('sliders', 16)}Filters</button>
   <label class="mobile-sort"><span>Sort</span>${resultSort()}</label>
 </nav>` : ''}
 ${S.panel ? '<div class="scrim" data-act="closepanel"></div>' : ''}${drawer()}${S.pick && !S.pick.inline ? pickerUI() : ''}${S.tgm ? tgModal() : ''}<div class="toast" id="toast"></div>`;
    const m = root.getElementById('main'); if (m) m.scrollTop = keepScroll;
    const a = root.querySelector('aside'); if (a) a.scrollTop = sideScroll;
    if (pickScroll !== undefined) { // an open dialog keeps its place and does not fade in again
      const pb = root.querySelector('.picker .pb'); if (pb) pb.scrollTop = pickScroll;
      root.querySelectorAll('.picker,.scrim').forEach(el => { el.style.animation = 'none'; });
    }
    const menu = openMenu && root.getElementById(openMenu.id);
    if (menu) { menu.open = true; menu.querySelector('.options').scrollTop = menuScroll; }
    if (openDetails) {
      const details = root.querySelector('.scan-details');
      if (details) details.open = true;
    }
    if (focused?.in === 'q') { const i = root.querySelector('[data-in=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    else if (focused) {
      const controls = root.querySelectorAll('.refine [data-act],.refine [data-in],.refine [data-menu],.tabs [data-act],aside [data-in],.scan-fields [data-act],.scan-fields [data-in],.mobile-actions [data-act],.mobile-actions [data-in]');
      const next = [...controls].find(({ dataset, offsetWidth }) => offsetWidth && (focused.in ? dataset.in === focused.in : focused.menu ? dataset.menu === focused.menu : focused.act && dataset.act === focused.act && dataset.id === focused.id));
      if (next) {
        next.focus({ preventScroll: true });
        if (brandCaret) next.setSelectionRange(...brandCaret);
      }
    }
  }
  let rq = 0;
  const scheduleRender = () => {
    if (rq) return;
    const wait = S.lastScanRender === undefined ? 0 : Math.max(0, SCAN_RENDER_MS - (performance.now() - S.lastScanRender));
    rq = setTimeout(() => { rq = 0; S.lastScanRender = performance.now(); render(); }, wait);
  };
  let tt;
  function toast(msg) {
    const t = root.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600);
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg || 'Copied'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(msg || 'Copied'); }
  }
  function listProduct(id) {
    const live = S.products.get(id), cached = store._cache?.[id];
    return live?.unverified && cached && !cached.unverified ? cached : live || cached;
  }
  function listText() {
    const lines = Object.entries(store.list).map(([id, q]) => { const p = listProduct(id); return p ? `- ${p.title}${p.unverified ? ' (unverified)' : ''} x${q}: ${$inr(p.price * q)}${p.url ? '\n  ' + p.url : ''}` : null; }).filter(Boolean);
    return lines.join('\n');
  }
  // Add products from any source (scan, passive capture) with price-history flags.
  function ingest(items) {
    let fresh = 0;
    for (const p of items) {
      if (!allowed(p)) continue;
      const existing = S.products.get(p.id);
      if (existing) {
        const categories = categoryPathsOf(existing);
        if (!categories.includes(p.cat)) existing.categories = [...categories, p.cat];
        continue;
      }
      const prev = store.prices[p.id];
      p.isNew = prev == null; p.was = prev != null && prev > p.price ? prev : 0;
      p.unit = unitOf(p.title);
      const hs = store.hist[p.id];
      if (hs && hs.length) {
        const ps = hs.map(x => x[1]), lo = Math.min(...ps), hi = Math.max(...ps);
        p.low = Math.min(lo, p.price); p.lowEver = p.price < lo || (p.price === lo && hi > lo);
      }
      S.products.set(p.id, p); fresh++;
    }
    return fresh;
  }

  // ───────────────────────── Telegram alerts ─────────────────────────
  store.tg = Object.assign({ on: false, chat: '', minDisc: 60, drops: true, watch: true }, store.tg || {});
  if (Object.hasOwn(store.tg, 'token')) { delete store.tg.token; save(); }
  store.sent = store.sent || {};
  const tgReady = () => !!(tgToken && store.tg.chat);
  async function tgSend(text) {
    const url = 'https://api.telegram.org/bot' + tgToken + '/sendMessage';
    // Form encoding keeps this a simple request: a JSON body triggers a CORS preflight that Telegram does not answer.
    const data = new URLSearchParams({ chat_id: store.tg.chat, text, parse_mode: 'HTML', disable_web_page_preview: 'true' }).toString();
    // Userscript: GM_xmlhttpRequest is not limited by the shop's Content-Security-Policy.
    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((res, rej) => GM_xmlhttpRequest({
        method: 'POST', url, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, data,
        onload: r => { let j = {}; try { j = JSON.parse(r.responseText); } catch (e) { /* ignore */ } if (r.status === 200) res(); else rej(new Error(j.description || 'HTTP ' + r.status)); },
        onerror: () => rej(new Error('network error'))
      }));
    }
    let r;
    try { r = await W.fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: data }); }
    catch (e) { throw new Error('this site blocks direct requests to Telegram. Use the userscript version for alerts.'); }
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.description || 'HTTP ' + r.status); }
  }
  const tgLine = p => `<b>${p.disc}% off</b> · ${esc(p.title.slice(0, 90))}\n${$inr(p.price)} <s>${$inr(p.mrp)}</s>${p.was ? ' · was ' + $inr(p.was) : ''}${p.url ? `\n<a href="${esc(p.url)}">Open on ${esc(PLATFORM)}</a>` : ''}`;
  async function notify() {
    if (OFFSITE || !store.tg.on || !tgReady()) return;
    const fav = new Set(store.favs), out = [];
    S.products.forEach(p => {
      if (!p.inStock) return;
      const hit = p.disc >= store.tg.minDisc || (store.tg.drops && p.was) || (store.tg.watch && fav.has(p.id) && (p.was || store.favAt[p.id] > p.price));
      const last = store.sent[p.id];
      if (hit && (last == null || p.price < last)) out.push(p);
    });
    if (!out.length) return;
    out.sort(SORTS.score[1]);
    const top = out.slice(0, 12);
    const head = `<b>PriceDrop Hunter · ${esc(PLATFORM)}</b>\n${out.length} new deal${out.length > 1 ? 's' : ''}${out.length > top.length ? ', best ' + top.length + ' below' : ''}`;
    try {
      await tgSend(head + '\n\n' + top.map(tgLine).join('\n\n'));
      top.forEach(p => { store.sent[p.id] = p.price; });
      const ks = Object.keys(store.sent); if (ks.length > 4000) ks.slice(0, ks.length - 4000).forEach(k => delete store.sent[k]);
      save(); toast(`Sent ${top.length} deal${top.length > 1 ? 's' : ''} to Telegram`);
    } catch (e) { toast('Telegram: ' + e.message); }
  }
  const notifySoon = debounce(() => notify(), 4000);
  async function tgTest() {
    if (!tgReady()) { S.tgm = true; render(); toast('Paste your bot token and chat ID first'); return; }
    try { await tgSend(`<b>PriceDrop Hunter</b> is connected for ${esc(PLATFORM)}.\nDeals from ${store.tg.minDisc}% off will arrive here.`); toast('Test message sent. Check Telegram.'); }
    catch (e) { toast('Telegram: ' + e.message); }
  }
  // ───────────────────────── Events ─────────────────────────
  const reFilter = debounce(() => { S.shown = CARD_BATCH; render(); }, 150);
  root.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.in; if (!k) return;
    if (k === 'autoWords') { store.autoWords = e.target.value; save(); const b = root.getElementById('pgo'); if (b) { b.textContent = autoLabel(); b.parentNode.disabled = !autoWords().length; } return; }
    if (k === 'q') { S.q = e.target.value; reFilter(); return; }
    if (k === 'brandQuery') { S.brandQuery = e.target.value; reFilter(); return; }
    if (P.locInput(k, e.target.value)) return;
    if (k === 'tgToken') { tgToken = e.target.value.trim(); return; }
    if (k === 'tgChat') { store.tg.chat = e.target.value.trim(); save(); return; }
    if (k === 'maxPrice') {
      if (e.target.validity?.valid === false) return;
      store[k] = +e.target.value;
      if (k === 'maxPrice') store.priceBand = '';
      save();
    }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && e.target.dataset?.in === 'autoWords') { e.preventDefault(); root.querySelector('[data-act=pstart]')?.click(); }
  });
  root.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.in; if (!k || k === 'autoWords') return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (k === 'psort' && S.pick) { S.pick.sort = v; return; }
    if (k === 'tgMin') {
      if (!v || !e.target.validity.valid) { e.target.value = store.tg.minDisc; return; }
      store.tg.minDisc = +v; save(); return;
    }
    if (k === 'tgOn' || k === 'tgDrops' || k === 'tgWatch') {
      store.tg[{ tgOn: 'on', tgDrops: 'drops', tgWatch: 'watch' }[k]] = v; save(); render();
      if (k === 'tgOn' && v && !tgReady()) toast('Add your bot token and chat ID too');
      return;
    }
    if (k === 'minDisc') {
      if (!e.target.validity.valid) { e.target.value = store.minDisc; return; }
      store.minDisc = +v; store.discountBands = []; save();
    }
    if (k === 'minDisc' || k === 'maxPrice') { S.shown = CARD_BATCH; render(); return; }
    if (k === 'stockOnly') { store.stockOnly = v; save(); }
    else if (k === 'sort') { store.sort = v; save(); }
    else if (k === 'favOnly') S.favOnly = v; else if (k === 'newOnly') S.newOnly = v;
    else if (k === 'brand' || k === 'unitBase') S[k] = v;
    else return;
    S.shown = CARD_BATCH; render();
  });
  root.addEventListener('submit', e => {
    if (!e.target.matches('.search')) return;
    e.preventDefault();
    const keyword = S.q.trim();
    if (keyword) openPicker('top', keyword);
  });
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    store._cache = store._cache || {};
    switch (a) {
      case 'close': api.hide(); break;
      case 'update': void reloadBuild(); break;
      case 'delivery': {
        const button = nativeLocationButton();
        if (button) { locationRequested = true; api.hide(); button.click(); watchLocationChange(); }
        else { locationHint = !locationHint; render(); root.querySelector('[data-act=delivery]')?.focus(); }
        break;
      }
      case 'theme': store.themeChoice = isDarkTheme() ? 'light' : 'dark'; save(); render(); break;
      case 'side':
        sideOpen = !sideOpen; render();
        root.querySelector(sideOpen ? 'aside [data-act=side]' : 'header [data-act=side]')?.focus();
        break;
      case 'panel': sideOpen = false; S.panel = !S.panel; render(); break;
      case 'refine':
        S.filtersOpen = !S.filtersOpen; render();
        if (S.filtersOpen) {
          const panel = root.getElementById('deal-filters');
          panel?.querySelector('button')?.focus({ preventScroll: true });
          panel?.scrollIntoView({ block: 'start' });
        } else root.querySelector('[data-act=refine]')?.focus({ preventScroll: true });
        break;
      case 'closepanel': S.panel = false; render(); break;
      case 'grp': S.pick.groups = toggle(S.pick.groups, id); render(); break;
      case 'all': S.pick.groups = BROWSE_GROUPS.map(g => g.id); render(); break;
      case 'none': S.pick.groups = []; render(); break;
      case 'pmode': S.pick.mode = id; render(); break;
      case 'pscanpreset': applyScanPreset(S.pick, id); render(); break;
      case 'pdiscount': S.pick.discounts = toggle(S.pick.discounts, id === '' ? '' : +id); S.pick.minDisc = 0; render(); break;
      case 'pprice': S.pick.prices = toggle(S.pick.prices, id); S.pick.maxPrice = 0; render(); break;
      case 'top': case 'auto': case 'deep': openPicker(a); break;
      case 'alist': store.autoLists = store.autoLists.includes(id) ? store.autoLists.filter(x => x !== id) : store.autoLists.concat(id); save(); render(); break;
      case 'alistall': store.autoLists = AUTO_LISTS.map(l => l[0]); save(); render(); break;
      case 'alistnone': store.autoLists = []; save(); render(); break;
      case 'editfilters': openPicker(S.scanMode || 'top', S.searchTerm); break;
      case 'pstart': {
        const pick = S.pick;
        if (!pick || S.scanning || (pick.mode === 'deep' && !pick.groups.length) || (pick.mode === 'auto' && !pick.keyword && !autoWords().length)) break;
        if (pick.mode === 'deep') store.groups = pick.groups;
        Object.assign(store, { minDisc: pick.minDisc, discountBands: pick.discounts,
          maxPrice: pick.maxPrice, priceBand: pick.prices, sort: pick.sort, scanConfigured: true });
        S.pick = false; save(); scan(pick.keyword && pick.mode === 'auto' ? 'top' : pick.mode, pick.keyword); break;
      }
      case 'pclose': S.pick = false; render(); break;
      case 'stop': stopScan(); toast('Stopping…'); break;
      case 'debugreport': copy(debugReport(), 'Debug report copied'); break;
      case 'autoscroll': if (typeof autoScroll === 'function') autoScroll(); break;
      case 'tgtest': tgTest(); break;
      case 'bell': case 'tgopen': sideOpen = false; S.pick = false; S.tgm = true; render(); break;
      case 'tgclose': S.tgm = false; render(); break;
      case 'view': store.view = id; save(); render(); break;
      case 'more': S.shown += CARD_BATCH; render(); break;
      case 'fav':
        if (store.favs.includes(id)) { store.favs = store.favs.filter(x => x !== id); delete store.favAt[id]; }
        else { store.favs = store.favs.concat(id); const p = S.products.get(id); if (p) store.favAt[id] = p.price; }
        save(); render(); break;
      case 'preset': S.preset = S.preset === id ? '' : id; S.shown = CARD_BATCH; render(); break;
      case 'category': S.cat = toggle(S.cat, id); S.shown = CARD_BATCH; render(); break;
      case 'discount': store.discountBands = toggle(store.discountBands, id === '' ? '' : +id); store.minDisc = 0; S.shown = CARD_BATCH; save(); render(); break;
      case 'priceband': store.priceBand = toggle(store.priceBand, id); store.maxPrice = 0; S.shown = CARD_BATCH; save(); render(); break;
      case 'resetfilters':
        S.q = S.cat = S.brand = S.brandQuery = S.unitBase = S.preset = '';
        store.priceBand = '';
        store.discountBands = [];
        S.favOnly = S.newOnly = false; S.shown = CARD_BATCH;
        store.minDisc = store.maxPrice = 0; store.stockOnly = defaults.stockOnly; save(); render();
        break;
      case 'tab': S.tab = id; S.shown = CARD_BATCH; render(); { const m = root.getElementById('main'); if (m) m.scrollTop = 0; } break;
      case 'hide': store.hidden.push(id); save(); render(); toast('Hidden — undo via Tools › Unhide'); break;
      case 'unhide': store.hidden = []; save(); render(); break;
      case 'add': store.list[id] = (store.list[id] || 0) + 1; { const p = listProduct(id); if (p) store._cache[id] = p; } save(); render(); break;
      case 'inc': store.list[id]++; save(); render(); break;
      case 'dec': if (--store.list[id] <= 0) delete store.list[id]; save(); render(); break;
      case 'clearlist': store.list = {}; save(); render(); break;
      case 'copylist': copy(listText() || 'Empty list', 'List copied'); break;
      case 'openlinks': {
        const ids = Object.keys(store.list);
        const live = [], cached = [];
        for (const id of ids) (S.products.has(id) ? live : cached).push(id);
        [...live, ...cached].map(listProduct).filter(p => p && p.url).forEach(p => window.open(p.url, '_blank', 'noopener'));
        break;
      }
      case 'copyall': copy(filtered().slice(0, 20).map(p => `${p.disc}% off · ${p.title} · ${$inr(p.price)} (MRP ${$inr(p.mrp)})${p.url ? '\n' + p.url : ''}`).join('\n'), 'Top 20 deals copied'); break;
      case 'csv': {
        const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([toCSV(filtered())], { type: 'text/csv' })); a2.download = 'flipkart-minutes-deals.csv'; a2.click(); toast('CSV downloaded'); break;
      }
      case 'json': {
        const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([JSON.stringify(filtered(), null, 2)], { type: 'application/json' })); a2.download = 'flipkart-minutes-deals.json'; a2.click(); toast('JSON downloaded'); break;
      }
      case 'selftest': {
        const r = selfTest();
        toast(r.pass ? `Self-test passed · ${r.got}/${r.total} products parsed` : `Self-test FAILED · ${r.got}/${r.total} parsed, ${r.bad} bad`);
        break;
      }
    }
  });
  const lifecycle = new AbortController();
  const stopScan = () => { S.ctl.stop = true; S.ctl.controller?.abort(); };
  document.addEventListener('keydown', e => {
    if (host.style.display === 'none') return;
    const typing = root.activeElement && /INPUT|SELECT/.test(root.activeElement.tagName);
    if (e.key === 'Escape' && sideOpen) { sideOpen = false; render(); root.querySelector('header [data-act=side]')?.focus(); }
    else if (e.key === 'Escape' && (S.pick || S.tgm)) { S.pick = false; S.tgm = false; render(); }
    else if (e.key === 'Escape') {
      if (S.panel) { S.panel = false; render(); }
      else if (typing) root.activeElement.blur();
      else api.hide();
    }
    else if (!typing && !e.metaKey && !e.ctrlKey) {
      if (e.key === '/') { e.preventDefault(); const i = root.querySelector('[data-in=q]'); i && i.focus(); }
      else if (e.key.toLowerCase() === 's' && !S.pick && !S.tgm) S.scanning ? stopScan() : openPicker('top');
    }
    if (!typing || e.key === 'Escape') e.stopPropagation();
  }, { capture: true, signal: lifecycle.signal });

  // ───────────────────────── Public API ─────────────────────────
  let prevOverflow = '';
  // Floating button left on the store page while the panel is closed (drag it up or down).
  const accent = (CSS.match(/--ac:(#[0-9a-f]{3,8})/i) || [])[1] || '#06734a';
  const fab = document.createElement('div');
  fab.style.cssText = 'all:initial;position:fixed;z-index:2147483646;right:14px;display:none';
  const fabRoot = fab.attachShadow({ mode: 'open' });
  fabRoot.innerHTML = `<style>
.f{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:9px;padding:7px 15px 7px 7px;border-radius:999px;background:${accent};color:#fff;font:800 15px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28),0 0 0 2px rgba(255,255,255,.9);user-select:none;-webkit-user-select:none;touch-action:none;transition:transform .15s}
.f:hover{transform:translateY(-2px)}.f.drag{cursor:grabbing;transform:scale(1.04)}
.f:focus-visible{outline:2px solid white;outline-offset:2px}
.mk{width:34px;height:34px;border-radius:50%;background:#ebf7ef;color:#06734a;display:grid;place-items:center}
.n{background:#ebf7ef;color:#06734a;border-radius:99px;padding:3px 8px;font-size:12px}.n:empty{display:none}
.x{all:unset;position:absolute;top:-7px;left:-7px;width:20px;height:20px;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;font:700 12px/1 sans-serif;cursor:pointer;opacity:.85}
.x:hover{opacity:1}
</style><div style="position:relative"><button class="f" title="Open PriceDrop Hunter · drag to move"><span class="mk"><svg viewBox="0 0 16 16" width="18" height="18"><path d="M8 2.5v8M4.5 7.2 8 11l3.5-3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 13.8h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Deals<span class="n"></span></button><button class="x" title="Hide this button on this page" aria-label="Hide">×</button></div>`;
  const fabBtn = fabRoot.querySelector('.f');
  const placeFab = () => { fab.style.bottom = Math.max(8, Math.min(window.innerHeight - 64, +store.fabY || 24)) + 'px'; };
  let drag = null;
  fabBtn.addEventListener('pointerdown', e => { drag = { y: e.clientY, b: parseFloat(fab.style.bottom) || 24, moved: false }; try { fabBtn.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ } });
  fabBtn.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 5) { drag.moved = true; fabBtn.classList.add('drag'); }
    if (drag.moved) { store.fabY = drag.b - dy; placeFab(); }
  });
  fabBtn.addEventListener('pointerup', () => {
    const moved = drag && drag.moved; drag = null; fabBtn.classList.remove('drag');
    if (moved) save(); else api.show();
  });
  fabBtn.addEventListener('click', e => { if (e.detail === 0) api.show(); });
  fabRoot.querySelector('.x').addEventListener('click', () => { fab.remove(); });
  function updateFab() {
    const n = S.products.size ? filtered().length : 0;
    fabRoot.querySelector('.n').textContent = n ? String(n) : '';
  }
  let updateVersion = '', checkingUpdate = false, reloadingBuild = false;
  async function releaseFile(path) {
    const response = await fetch(RELEASE_URL + path + '?t=' + Date.now(), { cache: 'no-store', signal: lifecycle.signal });
    if (!response.ok) throw new Error('Release unavailable');
    return response;
  }
  async function checkForUpdate() {
    if (checkingUpdate) return;
    checkingUpdate = true;
    try {
      const { version } = await (await releaseFile('version.json')).json();
      const newer = isNewerVersion(version, BUILD.version) ? version : '';
      if (!retired && newer !== updateVersion) {
        updateVersion = newer;
        if (host.style.display !== 'none') render();
      }
    } catch (e) { /* offline or blocked by the page */ }
    finally { checkingUpdate = false; }
  }
  async function reloadBuild() {
    if (reloadingBuild || !updateVersion) return;
    reloadingBuild = true;
    try {
      const code = await (await releaseFile('dist/deals.js')).text();
      if (retired) return;
      const incoming = code.match(/^\/\*! Flipkart Minutes Deals release: (\d+\.\d+\.\d+) \*\//)?.[1];
      if (!isNewerVersion(incoming, BUILD.version)) throw new Error('Release is not yet available');
      api.takeUpdateToken = () => {
        delete api.takeUpdateToken;
        return tgToken;
      };
      if (typeof GM_xmlhttpRequest === 'function') {
        new Function('window', 'GM_xmlhttpRequest', 'unsafeWindow', code)(window, GM_xmlhttpRequest, W);
      } else {
        (0, eval)(code);
      }
      if (!isNewerVersion(window.__FKM__?.build?.version, BUILD.version)) throw new Error('Release did not start');
    } catch (e) { if (!retired || !window.__FKM__) location.reload(); }
    finally { delete api.takeUpdateToken; reloadingBuild = false; }
  }
  const api = {
    build: BUILD,
    runSelfTest() { return selfTest(); },
    show() {
      if (host.style.display === 'none') prevOverflow = document.documentElement.style.overflow;
      fab.style.display = 'none'; host.style.display = 'block'; document.documentElement.style.overflow = 'hidden';
      if (!OFFSITE && typeof captureUI !== 'function' && !S.scanning && !S.tried && !S.products.size && !S.pick) S.pick = scanDraft('top', '', true);
      render();
      void checkForUpdate();
      void refreshDeliveryLocation();
    },
    hide() { host.style.display = 'none'; document.documentElement.style.overflow = prevOverflow; updateFab(); placeFab(); fab.style.display = 'block'; },
    destroy() {
      retired = true; lifecycle.abort(); S.ctl.disposed = true; stopScan(); clearTimeout(rq); clearTimeout(tt); clearInterval(locationWatch);
      tgToken = '';
      if (host.style.display !== 'none') document.documentElement.style.overflow = prevOverflow;
      host.remove(); fab.remove(); delete window.__FKM__;
    },
    toggle() { host.style.display === 'none' ? api.show() : api.hide(); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && host.style.display !== 'none') void refreshDeliveryLocation(); }, { signal: lifecycle.signal });
  window.__FKM__ = api;
  console.log('[Flipkart Minutes Deals] v' + BUILD.version);
  document.body.appendChild(host);
  document.body.appendChild(fab);
  api.show();
  if (typeof P !== 'undefined' && P.install && !OFFSITE) P.install(ingest);
})();
