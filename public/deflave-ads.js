/* Deflave ad kit for games. Copy this file into a game and load it with a normal script tag.
 *
 *   DeflaveAds.pause()            call this when a match has ended: Deflave may show a full-screen ad
 *   DeflaveAds.play()             call this when a match starts: an ad that is still loading is dropped
 *   DeflaveAds.onResume = fn      called when the player continues
 *   await DeflaveAds.board('bultang', 'id')   { image, alt, seen() } for a sign in the game world, or null
 *
 * <script src="deflave-ads.js" data-auto="over"></script> does the first two by itself for games that
 * put the name of their screen in <body data-screen="...">, with "play" during a match. While
 * <body data-online="1"> is set there are no ads, so nobody keeps a friend waiting.
 * Outside Deflave the kit does nothing, so a game also works on its own address. */
(() => {
  const inside = window.top !== window, me = document.currentScript, SITE = 'https://deflave.com';
  const kit = window.DeflaveAds = {
    onResume: null,
    pause() { if (inside) window.top.postMessage({type: 'deflave:break'}, '*'); },
    play() { if (inside) window.top.postMessage({type: 'deflave:play'}, '*'); },
    async board(game, lang = 'id') {
      try {
        const {ad} = await (await fetch(`${SITE}/spot/${game}/board?lang=${lang}`)).json(); if (!ad) return null;
        return {image: ad.image, alt: ad.alt, seen: () => fetch(ad.seen, {method: 'POST', keepalive: true}).catch(() => {})};
      } catch { return null; }
    },
  };
  addEventListener('message', e => { if (e.source === window.top && e.data?.type === 'deflave:resume') kit.onResume?.(); });
  const screen = me?.dataset.auto; if (!screen || !inside) return;
  let timer; const watch = () => { const d = document.body.dataset; clearTimeout(timer); if (d.screen === 'play') kit.play(); else if (d.screen === screen && d.online !== '1') timer = setTimeout(kit.pause, 2500); };   // first the result, then the ad
  const begin = () => new MutationObserver(watch).observe(document.body, {attributes: true, attributeFilter: ['data-screen']});
  document.body ? begin() : addEventListener('DOMContentLoaded', begin);
})();
