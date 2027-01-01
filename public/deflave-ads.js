/* Deflave kit for games: ads, play time for signed-in players, and the Deflave frame (see deflave-frame.js). Copy this file into a game and load it with a normal script tag:
 *
 *   <script src="deflave-ads.js" data-auto="over"></script>
 *
 * It records play time on the player's Deflave profile, and shows full-screen ads inside the game: one before the first match, and one after a match. It works
 * wherever a game on a deflave.com address is opened, in a frame on the website or by itself, and does
 * nothing on other addresses. The CMS decides which ad runs and how often a player may see one.
 *
 * data-auto is for games that put the name of their screen in <body data-screen="...">, with "play"
 * during a match. "over" is the name of the result screen. While <body data-online="1"> is set there are
 * no ads after a match, so nobody keeps a friend waiting. Other games leave data-auto out and call:
 *
 *   DeflaveAds.pause()            when a match has ended
 *   DeflaveAds.play()             when a match starts: an ad that is still loading is dropped
 *   DeflaveAds.onResume = fn      called when the player continues
 *   await DeflaveAds.board('id')  { image, alt, seen() } for a sign in the game world, or null */
(() => {
  const SITE = 'https://deflave.com', KEY = 'deflave-ad-from', name = /^([a-z0-9-]+)\.deflave\.com$/.exec(location.hostname)?.[1], me = document.currentScript;
  const at = new URL(location.href), lang = at.searchParams.get('lang') === 'en' ? 'en' : 'id';   // the English website opens games with ?lang=en
  if (at.searchParams.has('lang')) { at.searchParams.delete('lang'); try { history.replaceState(null, '', at); } catch { /* keep the longer address */ } }
  let open = false, turn = 0;
  const resting = () => { try { return Date.now() < +localStorage.getItem(KEY); } catch { return false; } };
  const rest = m => { try { localStorage.setItem(KEY, Date.now() + m * 60000); } catch { /* private mode */ } };
  const load = async place => { try { const r = await fetch(`${SITE}/spot/${name}/${place}?lang=${lang}`); return r.ok ? (await r.json()).ad : null; } catch { return null; } };
  const count = ad => fetch(ad.seen, {method: 'POST', keepalive: true}).catch(() => {});
  const picture = src => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); setTimeout(() => r(false), 6000); i.src = src; });
  const el = (tag, css, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.style.cssText = css; e.append(...kids.filter(Boolean)); return e; };

  async function show(place) {
    if (!name || open || resting()) return;
    open = true; const mine = ++turn, ad = await load(place);
    if (!ad || (ad.image && !await picture(ad.image)) || mine !== turn) { open = false; return; }   // no ad, or the match has started
    const pill = 'all:unset;box-sizing:border-box;cursor:pointer;border-radius:99px;padding:13px 26px;font:700 18px/1.3 system-ui,sans-serif;text-align:center;';
    const inside = ad.image ? el('img', 'display:block;max-width:100%;max-height:calc(100vh - 160px);border-radius:26px', {src: ad.image, alt: ad.alt})
      : el('span', `display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:14px;box-sizing:border-box;width:100%;min-height:min(52vh,400px);padding:32px;border-radius:30px;background:${ad.color};color:${ad.light ? '#fff' : '#23083F'};font:500 18px/1.45 system-ui,sans-serif`, {},
        el('b', 'font-size:32px;line-height:1.15', {textContent: ad.title}), ad.body && el('span', '', {textContent: ad.body}), el('span', pill + 'background:#fff;color:#23083F;font-size:16px;padding:11px 22px', {textContent: ad.button}));
    const link = el('a', `display:block;text-decoration:none;${ad.image ? '' : 'width:100%'}`, {href: ad.go, target: '_blank', rel: 'sponsored noopener'}, inside);
    const go = el('button', pill, {type: 'button', disabled: true});
    const box = el('div', 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:auto;padding:18px;box-sizing:border-box;background:#0F0220;pointer-events:auto;touch-action:manipulation', {},
      el('div', 'display:grid;gap:14px;justify-items:center;width:min(100%,470px)', {}, ad.label && el('small', 'font:500 14px system-ui,sans-serif;color:#CDBCE6', {textContent: ad.label}), link, go));
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', ad.label || 'Deflave'); box.id = 'deflave-ad';
    for (const k of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'click']) box.addEventListener(k, e => e.stopPropagation());   // the game underneath hears nothing
    document.body.append(box); link.focus({preventScroll: true}); rest(ad.gap); count(ad);
    let n = ad.wait; const tick = () => { if (!box.isConnected) return; go.disabled = n > 0; go.style.background = n > 0 ? '#4B3466' : '#FFD01A'; go.style.color = n > 0 ? '#fff' : '#23083F'; go.style.cursor = n > 0 ? 'default' : 'pointer'; go.textContent = n > 0 ? ad.hold.replace(':n', n) : ad.next; if (n-- > 0) setTimeout(tick, 1000); else go.focus(); };
    tick();
    go.onclick = () => { box.remove(); open = false; window.focus(); kit.onResume?.(); };
  }

  // Only says "still playing". The website does the counting, and answers guests with nothing to do.
  async function track() {
    const send = path => fetch(SITE + path, {method: 'POST', credentials: 'include', headers: {Accept: 'application/json'}, keepalive: true});
    try {
      const r = await send(`/beat/${name}/start`), {play, every} = r.ok ? await r.json() : {}; if (!play) return;
      const beat = () => send('/beat/' + play).catch(() => {});
      setInterval(() => document.hidden || beat(), every * 1000); document.addEventListener('visibilitychange', beat);
    } catch { /* the game itself keeps working without this */ }
  }

  // The bar with the way back to Deflave. One copy for all games, kept by the website. Not needed inside a page of the website itself.
  function frame() { if (window.top !== window) return; const s = document.createElement('script'); s.async = true; s.src = SITE + '/frame.js'; s.dataset.game = name; s.dataset.lang = lang; document.head.append(s); }

  const kit = window.DeflaveAds = {
    onResume: null, pause: () => show('break'), play: () => { turn++; },
    async board(l = lang) {
      if (!name) return null;
      try { const {ad} = await (await fetch(`${SITE}/spot/${name}/board?lang=${l}`)).json(); return ad && {image: ad.image, alt: ad.alt, seen: () => count(ad)}; } catch { return null; }
    },
  };
  const screen = me?.dataset.auto; let timer;
  const watch = () => { const d = document.body.dataset; clearTimeout(timer); if (d.screen === 'play') kit.play(); else if (screen && d.screen === screen && d.online !== '1') timer = setTimeout(kit.pause, 2500); };   // first the result, then the ad
  const begin = () => { if (screen) new MutationObserver(watch).observe(document.body, {attributes: true, attributeFilter: ['data-screen']}); if (name) { show('start'); track(); frame(); } };
  document.body ? begin() : addEventListener('DOMContentLoaded', begin);
})();
