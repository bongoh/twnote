/* TalesWeaver DB - Custom Pastel Fairy-Tale RPG SVG Icon Library
 * Plain global namespace (window.TWIcons) compatible with file:// and static hosting.
 */
(function (global) {
  "use strict";

  var BRAND_LOGO =
    '<svg viewBox="0 0 36 36" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path d="M9 19c-4.5-2.5-6.5-6.8-5.2-10 3.2-.5 6.8 1.5 8.5 5.2" fill="#DCEEFF" stroke="#6AA9EC" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M27 19c4.5-2.5 6.5-6.8 5.2-10-3.2-.5-6.8 1.5-8.5 5.2" fill="#DCEEFF" stroke="#6AA9EC" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M7 13.5c0-1.4 1.1-2.5 2.5-2.5H15c1.7 0 3 1.3 3 3v12.5c0-1.1-.9-2-2-2H8.5C7.7 24.5 7 23.8 7 23V13.5z" fill="#FFF8E8" stroke="#D9A36B" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M29 13.5c0-1.4-1.1-2.5-2.5-2.5H21c-1.7 0-3 1.3-3 3v12.5c0-1.1.9-2 2-2h7.5c.8 0 1.5-.7 1.5-1.5V13.5z" fill="#FFFDF7" stroke="#D9A36B" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M18 14v12.5" stroke="#D9A36B" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="18" cy="8.5" r="2.2" fill="#F6C85F" stroke="#DE9D2D" stroke-width="1"/>' +
      '<path d="M18 4.2v1.6M18 11.2v1.6M13.8 8.5h1.5M20.7 8.5h1.5" stroke="#F6C85F" stroke-width="1.4" stroke-linecap="round"/>' +
    "</svg>";

  var CAT_SVGS = {
    // Parchment scroll with sky ribbon
    story:
      '<svg viewBox="0 0 40 40" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="9" y="8" width="22" height="24" rx="5" fill="#FFF4DC" stroke="#D89E66" stroke-width="2"/>' +
        '<path d="M7 10.5C7 8.6 8.6 7 10.5 7h19C31.4 7 33 8.6 33 10.5S31.4 14 29.5 14h-19C8.6 14 7 12.4 7 10.5z" fill="#FFE6B8" stroke="#D89E66" stroke-width="1.8"/>' +
        '<path d="M7 29.5C7 27.6 8.6 26 10.5 26h19c1.9 0 3.5 1.6 3.5 3.5S31.4 33 29.5 33h-19C8.6 33 7 31.4 7 29.5z" fill="#FFE6B8" stroke="#D89E66" stroke-width="1.8"/>' +
        '<path d="M14 18.5h12M14 22.5h8" stroke="#C58B55" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="29" cy="18" r="4" fill="#6BB3F0" stroke="#458AD0" stroke-width="1.4"/>' +
        '<path d="M32 6l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2z" fill="#F6C85F"/>' +
      "</svg>",
    // Lavender-sky prism crystal
    limit:
      '<svg viewBox="0 0 40 40" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<polygon points="20,5 31,14 27,31 13,31 9,14" fill="#DDD7FF" stroke="#8574E2" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="20,5 26,15 20,31 14,15" fill="#EDE9FF" opacity="0.9"/>' +
        '<path d="M9 14h22M20 5v26" stroke="#9B8CF2" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="15" cy="13" r="1.8" fill="#FFFFFF" opacity="0.95"/>' +
        '<path d="M33 7l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9.9-2z" fill="#77B9F4"/>' +
        '<circle cx="8" cy="28" r="1.8" fill="#F6C85F"/>' +
      "</svg>",
    // Warm peach alchemy potion
    system:
      '<svg viewBox="0 0 40 40" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="16" y="6" width="8" height="5" rx="2" fill="#E3B381" stroke="#B77E49" stroke-width="1.6"/>' +
        '<path d="M16 11h8v5l6.5 9.5A6.5 6.5 0 0 1 25.1 35H14.9a6.5 6.5 0 0 1-5.4-9.5L16 16v-5z" fill="#FFF7EB" stroke="#DF9665" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M11.6 25.2c2.5-1.5 5.4-1.5 8.4 0s5.9 1.5 8.4 0l.8 1.2A5.3 5.3 0 0 1 24.8 33.8H15.2a5.3 5.3 0 0 1-4.4-7.4l.8-1.2z" fill="#FDB88B"/>' +
        '<circle cx="17" cy="29" r="1.7" fill="#FFFDF9" opacity="0.85"/>' +
        '<circle cx="22.5" cy="27.5" r="1.2" fill="#FFFDF9" opacity="0.8"/>' +
        '<path d="M31 11l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8.8-1.8z" fill="#F6C85F"/>' +
      "</svg>",
    // Mint crossed sword & shield emblem
    dungeon:
      '<svg viewBox="0 0 40 40" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M10 30L28 12M29 10l-4 1 3 3 1-4z" stroke="#52B790" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M20 7l10 4v8.2c0 6.5-4.3 11.4-10 13.8-5.7-2.4-10-7.3-10-13.8V11l10-4z" fill="#D9F6EA" stroke="#45B086" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M20 11.5v16.5" stroke="#8AD7B8" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M14.5 18.5h11" stroke="#8AD7B8" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="20" cy="18.5" r="2.8" fill="#FFF7D6" stroke="#E0B146" stroke-width="1.4"/>' +
      "</svg>"
  };

  var SLOT_SVGS = {
    "무기":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M16 40L39 17l5-5-5 1-23 23 4 4z" fill="#E8F3FF" stroke="#5798E3" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M20 36L40 16" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M14 31l11 11" stroke="#E3A64B" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="M13 43l5-5" stroke="#C08448" stroke-width="3.2" stroke-linecap="round"/>' +
        '<circle cx="11.5" cy="44.5" r="2.6" fill="#F7CE68" stroke="#D1942C" stroke-width="1.4"/>' +
        '<path d="M16 14l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3 1.3-3z" fill="#F6C85F"/>' +
        '<circle cx="42" cy="36" r="2" fill="#9B8CF2" opacity="0.7"/>' +
      "</svg>",
    "갑옷":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M18 11l10 4 10-4 8 8-5 7-4-2v20H19V24l-4 2-5-7 8-8z" fill="#FFF1E4" stroke="#E39762" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M23 14.5l5 5 5-5" stroke="#D98148" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="22" y="29" width="12" height="5" rx="2.5" fill="#F7CE68" stroke="#D1942C" stroke-width="1.4"/>' +
        '<circle cx="28" cy="23.5" r="2.6" fill="#77B9F4" stroke="#4A8ED6" stroke-width="1.3"/>' +
      "</svg>",
    "손목":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M28 9l15 5.5v11.8c0 9.6-6.4 17-15 20.7-8.6-3.7-15-11.1-15-20.7V14.5L28 9z" fill="#E3F0FF" stroke="#5B9AE2" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M28 14.5l10 3.7v7.8c0 6.8-4.3 12-10 14.8-5.7-2.8-10-8-10-14.8v-7.8l10-3.7z" fill="#F4F9FF" stroke="#9AC4F4" stroke-width="1.4"/>' +
        '<path d="M31.5 21.5a6.8 6.8 0 1 0 0 11.4 5.4 5.4 0 1 1 0-11.4z" fill="#F7CE68" stroke="#D1942C" stroke-width="1.3"/>' +
      "</svg>",
    "투구":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M13 24c-4-2-6-6-5-10 4 0 7.5 2.5 9.2 6.2" fill="#DCEEFF" stroke="#64A3E6" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M43 24c4-2 6-6 5-10-4 0-7.5 2.5-9.2 6.2" fill="#DCEEFF" stroke="#64A3E6" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M15 29c0-8 5.8-14 13-14s13 6 13 14v8c0 2-1.5 3.5-3.5 3.5h-4.5v-5.5a5 5 0 0 0-10 0v5.5h-4.5C16.5 40.5 15 39 15 37v-8z" fill="#FFF3DC" stroke="#DF9D5D" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M28 15v10" stroke="#F0BD5E" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="28" cy="25.5" r="3" fill="#6BB3F0" stroke="#4588CC" stroke-width="1.4"/>' +
      "</svg>",
    "머리":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M11 35l5-15 8 7 4-11 4 11 8-7 5 15H11z" fill="#FFF0C9" stroke="#DC9E3C" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="11" y="34" width="34" height="6.5" rx="3" fill="#FFE2A0" stroke="#DC9E3C" stroke-width="2"/>' +
        '<circle cx="28" cy="28" r="3.4" fill="#9B8CF2" stroke="#7061C9" stroke-width="1.3"/>' +
        '<circle cx="19" cy="30" r="2.2" fill="#6BB3F0"/>' +
        '<circle cx="37" cy="30" r="2.2" fill="#5BC59C"/>' +
      "</svg>",
    "몸":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M26 28C19 23 11 13 9 18c-2 5 2 13 10 15-4 2-6 7-2 9 4 2 9-4 10-9" fill="#E8E4FF" stroke="#8F7CE8" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M30 28c7-5 15-15 17-10 2 5-2 13-10 15 4 2 6 7 2 9-4 2-9-4-10-9" fill="#DCEEFF" stroke="#64A3E6" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="28" cy="28" r="3.6" fill="#FFF6DA" stroke="#DDA03A" stroke-width="1.6"/>' +
        '<path d="M28 11l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2 1.2-2.8z" fill="#F6C85F"/>' +
      "</svg>",
    "손":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M18 33V21a2.5 2.5 0 0 1 5 0v6v-9a2.5 2.5 0 0 1 5 0v9v-8a2.5 2.5 0 0 1 5 0v8v-5a2.5 2.5 0 0 1 5 0v13c0 7-4.5 11.5-10 11.5S18 40 18 33z" fill="#E2F7EF" stroke="#4BB58D" stroke-width="2.1" stroke-linejoin="round"/>' +
        '<rect x="19" y="34.5" width="18" height="6" rx="3" fill="#FFF2CE" stroke="#D9A045" stroke-width="1.5"/>' +
      "</svg>",
    "다리":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M16 20c-4-1.5-6-5-5-8.5 3.5 0 6.5 2 8 5" fill="#DCEEFF" stroke="#64A3E6" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<path d="M19 14h12v18l11 4.5a4 4 0 0 1 2.5 3.7v2.3H16V33l3-19z" fill="#FFEFE2" stroke="#E09460" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M16 39h28.5" stroke="#D98249" stroke-width="2"/>' +
        '<rect x="19" y="14" width="12" height="5" rx="2" fill="#FFF7D6" stroke="#DDA03A" stroke-width="1.4"/>' +
      "</svg>",
    "아티팩트":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<polygon points="28,7 41,20 35,44 21,44 15,20" fill="#DDF8F1" stroke="#4AB694" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<polygon points="28,7 35,21 28,44 21,21" fill="#F0EBFF" opacity="0.9"/>' +
        '<path d="M15 20h26M28 7v37" stroke="#75A8EA" stroke-width="1.4"/>' +
        '<circle cx="22" cy="18" r="2.2" fill="#FFFFFF"/>' +
        '<path d="M44 10l1.1 2.5 2.5 1.1-2.5 1.1-1.1 2.5-1.1-2.5-2.5-1.1 2.5-1.1 1.1-2.5z" fill="#F6C85F"/>' +
        '<circle cx="12" cy="36" r="2" fill="#F6C85F"/>' +
      "</svg>",
    "효과":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<circle cx="28" cy="28" r="17" fill="#F2EDFF" stroke="#8C7CE6" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<path d="M28 11l3.6 10.4L42 25l-10.4 3.6L28 39l-3.6-10.4L14 25l10.4-3.6L28 11z" fill="#FFF7DA" stroke="#DDA03A" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<circle cx="28" cy="25" r="3" fill="#78B4F2"/>' +
        '<circle cx="42" cy="14" r="2.2" fill="#F6C85F"/>' +
        '<circle cx="14" cy="40" r="2" fill="#68C3A3"/>' +
      "</svg>",
    "렐릭":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M28 9v6" stroke="#D9A045" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="28" cy="29" r="14" fill="#FFF5DF" stroke="#D99B3C" stroke-width="2.2"/>' +
        '<circle cx="28" cy="29" r="9.5" fill="#DCEEFF" stroke="#64A3E6" stroke-width="1.7"/>' +
        '<path d="M28 21.5l2.2 5 5.3.6-4 3.6 1.2 5.3-4.7-2.8-4.7 2.8 1.2-5.3-4-3.6 5.3-.6 2.2-5z" fill="#F7CE68" stroke="#CE8F29" stroke-width="1.1" stroke-linejoin="round"/>' +
      "</svg>",
    "칭호":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M18 33l-4 13 10-4.5 4 3.5V33" fill="#DCEEFF" stroke="#5B9AE2" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M38 33l4 13-10-4.5-4 3.5V33" fill="#E8E4FF" stroke="#8C7CE6" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<circle cx="28" cy="23" r="12" fill="#FFF4D8" stroke="#DC9E3C" stroke-width="2.2"/>' +
        '<path d="M28 15.5l2.1 4.4 4.9.6-3.6 3.4.9 4.8-4.3-2.4-4.3 2.4.9-4.8-3.6-3.4 4.9-.6 2.1-4.4z" fill="#F7CE68" stroke="#CE8F29" stroke-width="1.1" stroke-linejoin="round"/>' +
      "</svg>",
    "아바타":
      '<svg viewBox="0 0 56 56" width="{S}" height="{S}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M21 11l7 4 7-4 5 7-4 4v21H20V22l-4-4 5-7z" fill="#FFE8F0" stroke="#E07C9F" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M20 31h16" stroke="#E07C9F" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M28 15v28" stroke="#F4B2C9" stroke-width="1.5"/>' +
        '<circle cx="28" cy="23" r="2.8" fill="#FFF6DA" stroke="#D9A045" stroke-width="1.3"/>' +
      "</svg>"
  };

  function getCategoryIcon(cat, size) {
    var s = size || 34;
    var tpl = CAT_SVGS[cat] || CAT_SVGS.story;
    return tpl.replace(/\{S\}/g, String(s));
  }

  function getSlotIcon(slot, size) {
    var s = size || 44;
    var tpl = SLOT_SVGS[slot] || SLOT_SVGS["아티팩트"];
    return tpl.replace(/\{S\}/g, String(s));
  }

  function starIcon(size) {
    var s = size || 12;
    return '<svg viewBox="0 0 20 20" width="' + s + '" height="' + s + '" fill="currentColor" aria-hidden="true"><path d="M10 1.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L10 1.8z"/></svg>';
  }

  function checkIcon(size) {
    var s = size || 14;
    return '<svg viewBox="0 0 20 20" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4.5 10.5 8.5 14.5 15.8 6.2"/></svg>';
  }

  global.TWIcons = {
    brandLogo: BRAND_LOGO,
    getCategoryIcon: getCategoryIcon,
    getSlotIcon: getSlotIcon,
    starIcon: starIcon,
    checkIcon: checkIcon
  };
})(window);
