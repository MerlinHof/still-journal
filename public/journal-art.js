/** Drawn for Still. No image downloads, fonts, or layout-dependent dimensions. */
export function journalArt(kind='page'){
 const cover=kind==='cover',closed=kind==='closed',id=cover?'cover':closed?'closed':'page';
 const glyph=closed?'<path d="m219 131 15 15 29-34" fill="none" stroke="#71947c" stroke-width="3"/><circle cx="242" cy="128" r="31" fill="none" stroke="#a2b6a2" stroke-width="1"/>':'<path d="M259 109c16-16 39-21 56-23-8 22-23 42-49 48l-17 4-10 14m10-14 40-35m-44 66h61m-61 13h51" fill="none" stroke="#759584" stroke-width="2"/>';
 return `<svg viewBox="0 0 490 354" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>
 <linearGradient id="${id}-leaf" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f8ecd5"/><stop offset="1" stop-color="#d0dfc8"/></linearGradient>
 <radialGradient id="${id}-pool"><stop stop-color="#cba366" stop-opacity=".30"/><stop offset="1" stop-color="#d0b181" stop-opacity="0"/></radialGradient>
 <pattern id="${id}-paper" width="7" height="9" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".38" fill="#523b20" opacity=".22"/><circle cx="5" cy="6" r=".4" fill="#fff" opacity=".65"/></pattern>
 </defs><ellipse cx="273" cy="171" rx="211" ry="161" fill="url(#${id}-pool)"/><circle cx="343" cy="90" r="49" fill="#c99658" opacity=".15"/>
 <g fill="none" stroke="#9eb198" stroke-width="1.15" opacity=".8"><path d="M357 236q-97 7-183 31M378 245q-86 7-146 29M371 258q-58 6-92 17"/><path d="M167 253c-28-12-47-40-60-73m26 47c-26-2-42-9-53-27 21 3 39 15 53 27Zm-13-20c4-17 1-28-10-43-6 15-3 29 10 43Z"/></g>
 <g transform="rotate(-12 257 185)" stroke-linecap="round" stroke-linejoin="round"><path d="M160 73h187a10 10 0 0 1 10 10v177a10 10 0 0 1-10 10H160Z" fill="#566d5e" opacity=".35" transform="translate(9 12)"/><rect x="144" y="74" width="204" height="201" rx="15" fill="#8ca58e"/><rect x="150" y="72" width="190" height="191" rx="12" fill="url(#${id}-leaf)"/><rect x="150" y="72" width="190" height="191" rx="12" fill="url(#${id}-paper)"/>
 <path d="M174 75v185m7-182v178" stroke="#788e78" opacity=".55" fill="none"/><path d="M195 198h116m-116 13h116m-116 13h97m-97 13h79" stroke="#8da38c" opacity=".48" fill="none"/>
 ${glyph}<path d="M207 260v30l10-7 11 7v-30" fill="#bb815c" opacity=".86"/></g>
 <path d="M397 108v20m-10-10h20M96 124v12m-6-6h12" stroke="#aa8651" opacity=".65" fill="none" stroke-linecap="round"/>
 </svg>`;
}
