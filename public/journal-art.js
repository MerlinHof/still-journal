/** A deterministic landscape with dawn and dusk palettes. All geometry lives inside the cropped art layer. */
function landscape() {
  let seed = 43;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (n, draw) => Array.from({
    length: n
  }, (_, i) => draw(i)).join('');
  const gradient = (id, colors) => `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  function ridge(points, color, trees = 0) {
    const samples = [];
    let forest = '';
    for (let x = 0; x <= 1200; x += 3) {
      const i = Math.min(Math.floor(x / 100), 11);
      const y = points[i] + (points[i + 1] - points[i]) * (x / 100 - i) + 3 * Math.sin(x / 17) + 1.4 * Math.cos(x / 6) + random() * 2;
      samples.push(x + ',' + y.toFixed(1));
      if (trees) {
        const h = trees * (.22 + random() ** 3);
        forest += `M${x - 4} ${Math.round(y + 3)}l4 -${h.toFixed(1)} 4 ${h.toFixed(1)}Z`;
      }
    }
    return `<path fill="${color}" d="M${samples.join(' ')}V348H0Z${forest}"/>`;
  }
  const stars = repeat(85, () => `<circle cx="${Math.floor(random() * 1200)}" cy="${Math.floor(random() * 177)}" r="${(.35 + random()).toFixed(2)}"/>`);
  const glints = repeat(84, i => {
    const w = 2 + random() * (5 + i / 4);
    return `M${Math.round(885 + (random() - .5) * (i * 1.6 + 20) - w / 2)} ${Math.round(348 + i * 1.6)}h${Math.round(w)}`;
  });
  const pines = repeat(24, i => {
    const x = 992 + 10 * i;
    const h = 15 + (i + 1) * (.9 + random() * 5);
    return `<use href="#pine" transform="translate(${x} ${Math.round(460 - i * 3)}) scale(${(h / 100).toFixed(2)})"/>`;
  });
  return `<svg viewBox="0 0 1200 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   ${gradient('sky', ['var(--scene-sky-top,#474672)', 'var(--scene-sky-mid,#99779a)', 'var(--scene-sky-peach,#eb9c91)', 'var(--scene-sky-gold,#ffc599)', 'var(--scene-sky-edge,#ed9c87)'])}
   ${gradient('lake', ['var(--scene-water-top,#fdb49b)', 'var(--scene-water-mid,#c18798)', 'var(--scene-water-bottom,#685783)'])}
   <radialGradient id="light"><stop stop-color="var(--scene-halo-center,#ffe2ae)" stop-opacity=".75"/><stop offset="1" stop-color="var(--scene-halo-edge,#ffbf9d)" stop-opacity="0"/></radialGradient>
   <path id="pine" fill="var(--scene-foreground,#252641)" d="M0-100L-7-72 -3-75 -12-58 -6-60 -15-43 -8-46 -20-25 -11-28 -23-7 -2-12 -2 0H2V-12L23-7 12-29 19-25 8-46 15-43 6-60 12-58 3-75 7-72Z"/>
   <filter id="grain"><feTurbulence baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
  </defs>
  <rect width="1200" height="480" fill="url(#sky)"/>
  <circle class="dusk-halo" cx="885" cy="210" r="248" fill="url(#light)"/>
  <g fill="#fff5da" class="stars">${stars}</g>
  <circle cx="885" cy="186" r="52" fill="var(--scene-disc,#fff2cc)"/>
  <path class="dusk-clouds" fill="#ffe2bf" opacity=".38" d="M662 212q89-15 162-4l97 4Zm229-53 96-3q60-9 137 3ZM520 151q74-14 145 0Z"/>
  <g class="dusk-birds" fill="none" stroke="var(--scene-birds,#49334e)" stroke-width="2.8" stroke-linecap="round"><path d="M733 152q8-1 12 5 4-7 12-8m12 27q6 0 9 4 3-5 8-6m-85-7q5-1 8 3 2-4 7-5"/></g>
  ${ridge([180, 138, 182, 134, 170, 213, 198, 235, 264, 248, 213, 228, 154], 'var(--scene-ridge-far,#bb7785)')}
  ${ridge([174, 220, 200, 194, 228, 181, 223, 261, 274, 295, 250, 195, 203], 'var(--scene-ridge-mid,#865d82)')}
  ${ridge([187, 221, 201, 240, 245, 222, 266, 280, 318, 303, 279, 257, 205], 'var(--scene-ridge-near,#634f75)', 10)}
  ${ridge([230, 254, 265, 231, 249, 230, 282, 312, 331, 343, 318, 282, 249], 'var(--scene-ridge-shore,#413d61)', 22)}
  <path fill="url(#lake)" d="M0 347h1200v133H0z"/>
  <path class="glints" stroke="#fff1ba" opacity=".84" stroke-linecap="round" stroke-width="1.7" d="${glints}"/>
  <path fill="var(--scene-bank,#363557)" d="M0 230L510 285 713 347 823 356 700 365 621 387 709 397 0 445ZM1200 301L958 367 1114 377 1200 416Z"/>
  <path fill="var(--scene-foreground,#252641)" d="M0 260L489 364 835 480H0ZM1200 364Q1118 391 1040 432L897 480H1200Z"/>
  ${pines}<use href="#pine" transform="translate(1165 399) scale(2.1)"/>
  <rect width="100%" height="100%" opacity=".09" filter="url(#grain)"/>
  </svg>`;
}
let scene;
export function journalArt() {
  return scene ??= landscape();
}
