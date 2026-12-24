// NO ROAD BACK - the interface's own little pictures: one set of 24x24 glyphs, drawn in the colour of the text around
// them, so they look the same on every machine (unlike the symbols of a font, which some draw as coloured emoji).
(function (root) {
  'use strict';
  const G = root.G || (root.G = {});
  const S = function (d, w) { return '<g fill="none" stroke="currentColor" stroke-width="' + (w || 2.3) + '" stroke-linecap="round" stroke-linejoin="round">' + d + '</g>'; };
  const P = {
    play: '<path d="M7.5 4.8v14.4c0 .8.9 1.3 1.6.8l11-7.2c.6-.4.6-1.2 0-1.6l-11-7.2c-.7-.5-1.6 0-1.6.8z"/>',
    ff2: '<path d="M2.5 6.2v11.6c0 .7.8 1.1 1.4.7l8.1-5.8c.5-.4.5-1.1 0-1.4L3.9 5.5c-.6-.4-1.4 0-1.4.7zM12 6.2v11.6c0 .7.8 1.1 1.4.7l8.1-5.8c.5-.4.5-1.1 0-1.4l-8.1-5.8c-.6-.4-1.4 0-1.4.7z"/>',
    ff3: '<path d="M1 7.4v9.2c0 .6.7.9 1.2.6l6.2-4.6c.4-.3.4-.9 0-1.2L2.2 6.8C1.7 6.5 1 6.8 1 7.4zM8.4 7.4v9.2c0 .6.7.9 1.2.6l6.2-4.6c.4-.3.4-.9 0-1.2L9.6 6.8c-.5-.3-1.2 0-1.2.6zM15.8 7.4v9.2c0 .6.7.9 1.2.6l6.2-4.6c.4-.3.4-.9 0-1.2L17 6.8c-.5-.3-1.2 0-1.2.6z"/>',
    pause: '<rect x="6" y="4.5" width="4.5" height="15" rx="1.3"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.3"/>',
    // the march's speed: one, two or three chevrons
    sp1: S('<path d="M9 5l7 7-7 7"/>', 3),
    sp2: S('<path d="M5.5 5l7 7-7 7M12.5 5l7 7-7 7"/>', 3),
    sp3: S('<path d="M2.5 5.5l6 6.5-6 6.5M9 5.5l6 6.5-6 6.5M15.5 5.5l6 6.5-6 6.5"/>', 2.8),
    slow: S('<path d="M15 5l-7 7 7 7"/>', 3),
    // Recall's two: Instant, four arrows home on one star; Form, a wedge of six
    rinst: S('<path d="M12 9.3l.85 1.85 1.85.85-1.85.85L12 14.7l-.85-1.85L9.3 12l1.85-.85z" fill="currentColor" stroke-width="1"/><path d="M3.6 3.6l4.3 4.3M8 4.7V8H4.7M20.4 3.6l-4.3 4.3M16 4.7V8h3.3M3.6 20.4l4.3-4.3M8 19.3V16H4.7M20.4 20.4l-4.3-4.3M16 19.3V16h3.3"/>', 2.1),
    rform: '<circle cx="12" cy="5.2" r="2.3"/><circle cx="7.9" cy="11.6" r="2.3"/><circle cx="16.1" cy="11.6" r="2.3"/><circle cx="3.9" cy="18.2" r="2.3"/><circle cx="12" cy="18.2" r="2.3"/><circle cx="20.1" cy="18.2" r="2.3"/>',
    // Recall: a ring of runes round a four-pointed star
    recall: S('<circle cx="12" cy="12" r="9" stroke-dasharray="3.4 2.2"/><path d="M12 6.3l1.6 4.1 4.1 1.6-4.1 1.6-1.6 4.1-1.6-4.1-4.1-1.6 4.1-1.6z" fill="currentColor" stroke-width="1.1"/>', 1.9),      // the slower button: one chevron back
    // a rolled letter: the menu, and the dispatches behind it
    scroll: '<path fill-rule="evenodd" d="M6.2 5.8h11.6v12.4H6.2zM8.7 8.9h6.6v1.5H8.7zm0 2.8h6.6v1.5H8.7zm0 2.8h4.2v1.5H8.7z"/><rect x="3.4" y="2.8" width="17.2" height="4.4" rx="2.2"/><rect x="3.4" y="16.8" width="17.2" height="4.4" rx="2.2"/>',
    meter: '<rect x="3.4" y="11.5" width="4.6" height="9.5" rx="1.1"/><rect x="9.7" y="3.5" width="4.6" height="17.5" rx="1.1"/><rect x="16" y="7.5" width="4.6" height="13.5" rx="1.1"/>',
    gem: '<path d="M7 3.5h10l4 5.2L12 21 3 8.7z"/><path d="M3 8.7h18M8 8.7L12 3.5l4 5.2M8 8.7L12 21l4-12.3" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.2" stroke-linejoin="round"/>',
    // the relic count: a cut gem, in its own colours
    relic: '<path d="M7 3.5h10l4 5.2L12 21 3 8.7z" fill="#e9c66c" stroke="#5c4014" stroke-width="1.1" stroke-linejoin="round"/><path d="M3 8.7h18M8 8.7L12 3.5l4 5.2M9.6 3.5L8 8.7 12 21l4-12.3-1.6-5.2" fill="none" stroke="#5c4014" stroke-width=".9" stroke-linejoin="round"/><path d="M8.4 4.6h2.2L9.3 7.7H6.4z" fill="#fff6d0" opacity=".7"/>',
    heart: '<path d="M12 20.6c-.3 0-.6-.1-.8-.3C8 17.8 3.2 14 3.2 9.3c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.2.9 4.1 2.3.9-1.4 2.4-2.3 4.1-2.3 2.6 0 4.7 2.1 4.7 4.8 0 4.7-4.8 8.5-8 11-.2.2-.5.3-.8.3z"/>',
    skull: '<path fill-rule="evenodd" d="M12 2.6c-4.7 0-8.2 3.3-8.2 7.8 0 2.6 1.2 4.5 3 5.6v2.7c0 .9.7 1.6 1.6 1.6h7.2c.9 0 1.6-.7 1.6-1.6V16c1.8-1.1 3-3 3-5.6 0-4.5-3.5-7.8-8.2-7.8zM9 9.2a2 2 0 1 0 0 4 2 2 0 1 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4zm-3 4.7l-1.2 2.2h2.4zm-1.7 3.7h1.1v2.7h-1.1zm2.3 0h1.1v2.7h-1.1z"/>',
    coin: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#000" stroke-opacity=".32" stroke-width="1.6"/>',
    star: '<path d="M12 2.4l2.8 6.1 6.7.7-5 4.5 1.4 6.6L12 16.9l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z"/>',
    swords: S('<path d="M4 4l12.2 12.2M20 4L7.8 16.2"/><path d="M13.8 18.6l4.8-4.8M5.4 13.8l4.8 4.8" stroke-width="2.1"/><path d="M16.6 16.6l3.4 3.4M7.4 16.6L4 20" stroke-width="2.7"/>', 2.4),
    bolt: '<path d="M13.6 1.8L4.5 13.6h6l-1.2 8.6 9.2-12h-6.1z"/>',
    moon: '<path d="M15 2.6a9.6 9.6 0 1 0 6.4 14.6A7.8 7.8 0 0 1 15 2.6z"/>',
    leaf: '<path d="M20.5 3.5C10.2 3.6 4 8.8 4 15.6c0 1.6.4 3 1.1 4.2C6.7 13.8 10.6 10.3 16 8.2c-4.6 2.9-7.9 6.6-9.6 12.2 1.2.5 2.5.7 3.9.7 6.6 0 10.3-6.2 10.2-17.6z"/>',
    cross: '<path d="M9.6 3h4.8c.3 0 .5.2.5.5v5.6h5.6c.3 0 .5.2.5.5v4.8c0 .3-.2.5-.5.5h-5.6v5.6c0 .3-.2.5-.5.5H9.6c-.3 0-.5-.2-.5-.5v-5.6H3.5c-.3 0-.5-.2-.5-.5V9.6c0-.3.2-.5.5-.5h5.6V3.5c0-.3.2-.5.5-.5z"/>',
    shield: '<path d="M12 2.2l8.3 3.1v6.4c0 5.2-3.5 8.9-8.3 10.9-4.8-2-8.3-5.7-8.3-10.9V5.3z"/>',
    flame: '<path d="M12.2 1.8c.9 4.6 6.6 6.6 6.6 12.6 0 4.2-3 7.4-6.8 7.4s-6.8-3.2-6.8-7.2c0-2.9 1.4-4.7 2.9-6.3.2 2.2 1.2 3.4 2.4 3.8-.6-3.6.1-7.2 1.7-10.3z"/>',
    snow: S('<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4.3L12 6.6l2.5-2.3M9.5 19.7l2.5-2.3 2.5 2.3" stroke-width="1.8"/>', 2.1),
    hourglass: '<path d="M6 2.5h12v2.2h-1.3c-.1 3.4-2.2 5.2-3.6 7.3 1.4 2.1 3.5 3.9 3.6 7.3H18v2.2H6v-2.2h1.3c.1-3.4 2.2-5.2 3.6-7.3-1.4-2.1-3.5-3.9-3.6-7.3H6z"/>',
    flask: '<path d="M9 2h6v2.2h-1.2v3.4c3.2 1.3 5.2 4.2 5.2 7.4 0 4-3 7-7 7s-7-3-7-7c0-3.2 2-6.1 5.2-7.4V4.2H9z"/>',
    person: '<circle cx="12" cy="7.3" r="4.3"/><path d="M3.5 22c0-5.6 3.6-9.1 8.5-9.1s8.5 3.5 8.5 9.1z"/>',
    crown: '<path d="M3.2 8.4l4.6 4.2L12 5.2l4.2 7.4 4.6-4.2-1.6 9.4H4.8z"/><rect x="4.8" y="18.6" width="14.4" height="2.8" rx="1"/><circle cx="3.2" cy="7.5" r="1.6"/><circle cx="12" cy="4.3" r="1.6"/><circle cx="20.8" cy="7.5" r="1.6"/>',
    helm: '<path fill-rule="evenodd" d="M12 2.5c-4.6 0-7.8 3.3-7.8 7.9V20c0 .8.7 1.5 1.5 1.5h12.6c.8 0 1.5-.7 1.5-1.5v-9.6c0-4.6-3.2-7.9-7.8-7.9zM6.8 10.4h10.4v2H6.8zm4.2 3.8h2v5.4h-2z"/>',
    drop: '<path d="M12 2.2c4 5.9 7 9.3 7 13a7 7 0 0 1-14 0c0-3.7 3-7.1 7-13z"/>',
    // an affliction: a heart with a crack down it
    broken: '<path fill-rule="evenodd" d="M12 20.6c-.3 0-.6-.1-.8-.3C8 17.8 3.2 14 3.2 9.3c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.2.9 4.1 2.3.9-1.4 2.4-2.3 4.1-2.3 2.6 0 4.7 2.1 4.7 4.8 0 4.7-4.8 8.5-8 11-.2.2-.5.3-.8.3zM11.2 6.9L9 11.6l2.5 2.4-1.8 3.6L12 20.1l-.6-2.5 1.9-3.7-2.4-2.4 2.1-4.6z"/>',
    lock: '<path fill-rule="evenodd" d="M7 10.2V7.6a5 5 0 0 1 10 0v2.6h.8c.9 0 1.6.7 1.6 1.6v8.1c0 .9-.7 1.6-1.6 1.6H6.2c-.9 0-1.6-.7-1.6-1.6v-8.1c0-.9.7-1.6 1.6-1.6zm2.5 0h5V7.6a2.5 2.5 0 0 0-5 0z"/>',
    arrow: '<path d="M12 2l8 9h-5v11H9V11H4z"/>',
    question: S('<path d="M8.4 8.6a3.8 3.8 0 1 1 5.9 3.2c-1.3.9-2.3 1.6-2.3 3.3"/>', 2.9) + '<circle cx="12" cy="19.6" r="1.8"/>',
    check: S('<path d="M4.5 12.5l5 5L19.5 6.5"/>', 3),
    flag: '<path d="M5 1.8h2.3v20.4H5z"/><path d="M7.3 2.8h12.2l-3.4 4.7 3.4 4.7H7.3z"/>',      // where a march began (the road rail, for a retry)
    dagger: '<path d="M11 1.8h2l.6 11.4h-3.2zM6.5 13.2h11v1.9h-11zM10.9 15.1h2.2v4.4h-2.2z"/><circle cx="12" cy="20.6" r="1.6"/>',
    // a unit's type, on its portrait in shops, offers and the Status panel (ui.js typeTag): a long sword for infantry, a
    // bow for marksmen, a horse's head for chargers, a catapult for siege engines, a paw for a summoned beast (the shield,
    // the dagger, the spark and the cross stand for guardians, skirmishers, casters and support)
    sword: '<g transform="rotate(45 12 12)"><path d="M12 .6l1.8 2.5V15h-3.6V3.1z"/><rect x="6.4" y="15" width="11.2" height="2.3" rx="1"/><rect x="10.9" y="17.3" width="2.2" height="3.3"/><circle cx="12" cy="21.9" r="1.7"/></g>',
    bow: S('<path d="M7 2.6C14.6 6.2 14.6 17.8 7 21.4"/><path d="M3.2 12h16.6"/><path d="M16.6 8.7l3.3 3.3-3.3 3.3" stroke-width="2"/><path d="M3.2 12L1.6 9.6M3.2 12l-1.6 2.4" stroke-width="1.6"/>', 2.3) +
      '<path d="M6.4 2.6h1.2v18.8H6.4z"/>',
    horse: '<path fill-rule="evenodd" d="M7.6 22h12c0-3.3-.4-6.5-1.4-9.5-.8-2.6-1.7-5-3.1-6.8l.7-3.9-2.6 2.2c-1.3-.3-2.7-.2-3.9.4C6.9 5.9 5.2 8.6 4 11.5c-.5 1.2-.1 2.3.9 2.9.9.5 2 .4 2.8-.3l1.8-1.6c.8.1 1.7-.1 2.4-.5.1 2.4-1 4.5-2.3 6.4-.8 1.2-1.7 2.3-2 3.6zM10.4 7.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 1 0 0-2.2z"/>',
    catapult: '<circle cx="6.4" cy="19.4" r="2.5"/><circle cx="17.6" cy="19.4" r="2.5"/><rect x="2.8" y="14.8" width="18.4" height="2.4" rx="1"/><path d="M12.6 14.8l1.3-5.2h2l1.3 5.2z"/>' +
      S('<path d="M20.2 11.6L6.6 5.4"/>', 2.3) + '<circle cx="5.4" cy="5" r="2.6"/>',
    paw: '<ellipse cx="5.4" cy="10.2" rx="2.1" ry="2.7" transform="rotate(-22 5.4 10.2)"/><ellipse cx="9.5" cy="5.6" rx="2.2" ry="2.9" transform="rotate(-8 9.5 5.6)"/><ellipse cx="14.5" cy="5.6" rx="2.2" ry="2.9" transform="rotate(8 14.5 5.6)"/><ellipse cx="18.6" cy="10.2" rx="2.1" ry="2.7" transform="rotate(22 18.6 10.2)"/>' +
      '<path d="M12 11.2c-3.2 0-6.6 4.2-6.6 7 0 1.9 1.5 3 3.2 3 1.3 0 2.2-.8 3.4-.8s2.1.8 3.4.8c1.7 0 3.2-1.1 3.2-3 0-2.8-3.4-7-6.6-7z"/>',
    // a unit's card: a boot for speed, a spark for spell power
    boot: '<path d="M7 2.5h6.2v9.3l5.6 2.2a3 3 0 0 1 1.9 2.8V19H6.2A3.2 3.2 0 0 1 3 15.8v-.6c0-.8.4-1.5 1.1-1.9L7 12V2.5z"/><path d="M3 20.4h17.7V22H3z"/>',
    egg: '<path d="M12 2.4c-3.9 0-7.1 6.2-7.1 11 0 4.3 3.1 7.6 7.1 7.6s7.1-3.3 7.1-7.6c0-4.8-3.2-11-7.1-11z"/><path d="M7.4 12.6l2.3-1.6 1.8 2 2.1-2.4 1.9 1.9 1.8-1.2" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.3" stroke-linejoin="round"/><ellipse cx="9.6" cy="7.6" rx="1.3" ry="2" fill="#fff" fill-opacity=".45"/>',      // a summons: the token that calls one
    spark: '<path d="M11 3c.6 5.2 2.5 7.6 8.6 9.2-6.1 1.6-8 4-8.6 9.3-.6-5.3-2.5-7.7-8.6-9.3C8.5 10.6 10.4 8.2 11 3z"/><path d="M19.2 1.6l.6 2.2 2.2.6-2.2.6-.6 2.2-.6-2.2-2.2-.6 2.2-.6z"/>',
    // the four corners of a screen: full screen
    full: S('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', 2.4),
  };
  // the colours the item texts give their little pictures (see data_items FX)
  const TINT = { heart: '#f08a7a', swords: '#f2b26a', shield: '#8fc2f2', bolt: '#f3d35a', snow: '#a9dcff', cross: '#9ad36f', flame: '#ff9a4a', hourglass: '#d2bd8e', skull: '#e8e0d0', star: '#f3c652',
    leaf: '#9ad36f', coin: '#f0c860', drop: '#ff8a80', moon: '#b8c8f0', broken: '#c890ff', spark: '#c8a8ff', lock: '#9ae07a', egg: '#f4d9a8' };
  G.ICONS = P; G.ICON_TINT = TINT;
  G.icon = function (name, cls, col) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"' + (col ? ' style="color:' + col + '"' : '') + '>' + (P[name] || P.question) + '</svg>';
  };
  // "{heart} +30% health" -> the same, with the picture drawn in
  G.glyphs = function (s) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return P[k] ? G.icon(k, 'ii', TINT[k]) : m; }); };
})(typeof window !== 'undefined' ? window : globalThis);
