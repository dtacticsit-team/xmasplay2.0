export interface FinaleSprites {
  factoryCanvas: HTMLCanvasElement | null;
  gifts: HTMLImageElement[];
  santaSleigh: HTMLImageElement | null;
  reindeer: HTMLImageElement | null;
  wavingElf: HTMLImageElement | null;
}

function svgToImage(svg: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Removes the exterior pure-white background from factory-exterior.png using
 * an edge-connected BFS flood-fill so snow on the roof and chimney smoke
 * enclosed/attached to the illustration remain completely intact.
 */
function loadFactoryTransparentCanvas(): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        // Scale down slightly to max 960px wide for crisp fast 60fps compositing
        const scale = Math.min(1, 960 / img.naturalWidth);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isNearWhite = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          return r >= 236 && g >= 236 && b >= 236 && Math.max(r, g, b) - Math.min(r, g, b) <= 18;
        };

        // Seed BFS from all 4 outer edges
        for (let x = 0; x < w; x++) {
          const top = x;
          const bot = (h - 1) * w + x;
          if (!visited[top] && isNearWhite(top)) {
            visited[top] = 1;
            queue[tail++] = top;
          }
          if (!visited[bot] && isNearWhite(bot)) {
            visited[bot] = 1;
            queue[tail++] = bot;
          }
        }
        for (let y = 1; y < h - 1; y++) {
          const left = y * w;
          const right = y * w + (w - 1);
          if (!visited[left] && isNearWhite(left)) {
            visited[left] = 1;
            queue[tail++] = left;
          }
          if (!visited[right] && isNearWhite(right)) {
            visited[right] = 1;
            queue[tail++] = right;
          }
        }

        while (head < tail) {
          const cur = queue[head++];
          const p = cur * 4;
          data[p + 3] = 0; // transparent background

          const cx = cur % w;
          const cy = (cur - cx) / w;

          if (cx > 0) {
            const n = cur - 1;
            if (!visited[n] && isNearWhite(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cx < w - 1) {
            const n = cur + 1;
            if (!visited[n] && isNearWhite(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cy > 0) {
            const n = cur - w;
            if (!visited[n] && isNearWhite(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cy < h - 1) {
            const n = cur + w;
            if (!visited[n] && isNearWhite(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
        }

        // Soft 1px edge feathering on pixels adjacent to removed background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const touchesBg =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (touchesBg) {
              const p = idx * 4;
              const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
              if (lum > 205) {
                data[p + 3] = Math.round(data[p + 3] * 0.45);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = './images/factory-exterior.png';
  });
}

function makeGiftBoxSvg(
  boxDark: string,
  boxMid: string,
  boxLight: string,
  ribDark: string,
  ribLight: string,
  pattern: 'stars' | 'stripes' | 'dots' | 'holly'
): string {
  const deco =
    pattern === 'stars'
      ? `<circle cx="38" cy="70" r="2.2" fill="#fff3c4" opacity="0.7"/><circle cx="84" cy="64" r="2" fill="#fff3c4" opacity="0.7"/><circle cx="76" cy="86" r="2.4" fill="#fff3c4" opacity="0.65"/><circle cx="44" cy="90" r="1.8" fill="#fff3c4" opacity="0.65"/>`
      : pattern === 'dots'
        ? `<circle cx="36" cy="68" r="3" fill="rgba(255,255,255,0.22)"/><circle cx="48" cy="84" r="3" fill="rgba(255,255,255,0.22)"/><circle cx="76" cy="70" r="3" fill="rgba(255,255,255,0.22)"/><circle cx="86" cy="88" r="3" fill="rgba(255,255,255,0.22)"/>`
        : pattern === 'stripes'
          ? `<path d="M28 58 L46 96 M40 58 L54 88 M72 62 L88 94" stroke="rgba(255,255,255,0.16)" stroke-width="3" stroke-linecap="round"/>`
          : `<ellipse cx="52" cy="36" rx="7" ry="3.5" transform="rotate(-24 52 36)" fill="#246342"/><ellipse cx="68" cy="36" rx="7" ry="3.5" transform="rotate(24 68 36)" fill="#246342"/><circle cx="60" cy="38" r="2.6" fill="#d92b30"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
    <defs>
      <linearGradient id="topG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${boxLight}"/>
        <stop offset="100%" stop-color="${boxMid}"/>
      </linearGradient>
      <linearGradient id="leftG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${boxMid}"/>
        <stop offset="100%" stop-color="${boxDark}"/>
      </linearGradient>
      <linearGradient id="rightG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${boxDark}"/>
        <stop offset="100%" stop-color="#19100b"/>
      </linearGradient>
      <linearGradient id="ribG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${ribLight}"/>
        <stop offset="100%" stop-color="${ribDark}"/>
      </linearGradient>
    </defs>
    <!-- Soft shadow -->
    <ellipse cx="60" cy="105" rx="38" ry="10" fill="rgba(0,0,0,0.28)"/>
    <!-- Isometric Gift Box Body -->
    <polygon points="22,52 60,68 60,104 22,86" fill="url(#leftG)" stroke="#2b190d" stroke-width="1.6"/>
    <polygon points="98,52 60,68 60,104 98,86" fill="url(#rightG)" stroke="#2b190d" stroke-width="1.6"/>
    ${deco}
    <!-- Lid overhang -->
    <polygon points="18,45 60,29 102,45 60,62" fill="url(#topG)" stroke="#2b190d" stroke-width="1.6"/>
    <polygon points="18,45 60,62 60,70 18,53" fill="${boxMid}" stroke="#2b190d" stroke-width="1.4"/>
    <polygon points="102,45 60,62 60,70 102,53" fill="${boxDark}" stroke="#2b190d" stroke-width="1.4"/>
    <!-- Satin Cross Ribbons -->
    <polygon points="36,53 45,57 45,97 36,92" fill="url(#ribG)"/>
    <polygon points="75,57 84,53 84,92 75,97" fill="url(#ribG)"/>
    <polygon points="35,41 44,37 85,53 76,57" fill="url(#ribG)"/>
    <polygon points="35,53 76,37 85,41 44,57" fill="url(#ribG)"/>
    <!-- Sculpted Bow Loops -->
    <path d="M60,40 C42,20 26,34 45,44 Z" fill="url(#ribG)" stroke="#3d240b" stroke-width="1.2"/>
    <path d="M60,40 C78,20 94,34 75,44 Z" fill="url(#ribG)" stroke="#3d240b" stroke-width="1.2"/>
    <path d="M56,42 L44,56 L53,56 Z" fill="${ribDark}"/>
    <path d="M64,42 L76,56 L67,56 Z" fill="${ribDark}"/>
    <circle cx="60" cy="41" r="6" fill="${ribLight}" stroke="#3d240b" stroke-width="1.2"/>
    <circle cx="58.5" cy="39.5" r="2" fill="#ffffff" opacity="0.7"/>
  </svg>`;
}

/**
 * Richly illustrated Smiling Jolly Santa Claus waving warmly inside an ornate
 * crimson-and-gold sleigh (with visible space in the sleigh bed for incoming gifts).
 */
const SANTA_SLEIGH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <defs>
    <linearGradient id="sleighRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e33d42"/>
      <stop offset="55%" stop-color="#b51f24"/>
      <stop offset="100%" stop-color="#6e1014"/>
    </linearGradient>
    <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff0b8"/>
      <stop offset="50%" stop-color="#e4b252"/>
      <stop offset="100%" stop-color="#8c5e18"/>
    </linearGradient>
    <radialGradient id="santaSkin" cx="45%" cy="38%" r="55%">
      <stop offset="0%" stop-color="#ffe6cf"/>
      <stop offset="70%" stop-color="#f7c4a0"/>
      <stop offset="100%" stop-color="#e29d76"/>
    </radialGradient>
    <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff9cf" stop-opacity="1"/>
      <stop offset="45%" stop-color="#ffd46b" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#ffaa2b" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Sleigh back gift sack -->
  <ellipse cx="90" cy="96" rx="34" ry="26" fill="#704224" stroke="#3b200e" stroke-width="2"/>
  <path d="M68,78 Q90,66 112,78" fill="none" stroke="#c99546" stroke-width="3"/>

  <!-- Santa Claus seated & leaning happily -->
  <!-- Waving left arm -->
  <path d="M138,76 Q116,58 106,42" fill="none" stroke="#c4272d" stroke-width="15" stroke-linecap="round"/>
  <ellipse cx="106" cy="43" rx="8" ry="5" transform="rotate(-35 106 43)" fill="#faf2e4"/>
  <circle cx="103" cy="35" r="7.5" fill="#235c3f" stroke="#10301f" stroke-width="1.5"/>

  <!-- Santa Suit Torso -->
  <path d="M126,72 Q154,64 172,78 L178,120 L120,120 Z" fill="#c4272d" stroke="#5e1014" stroke-width="2"/>
  <rect x="145" y="70" width="9" height="48" fill="#faf2e4"/>
  <rect x="122" y="99" width="54" height="8" rx="3" fill="#2d1a0d"/>
  <rect x="143" y="97" width="12" height="12" rx="2" fill="url(#goldTrim)" stroke="#3d240b" stroke-width="1.3"/>

  <!-- Right arm holding golden reins -->
  <path d="M168,82 Q188,92 198,104" fill="none" stroke="#b51f24" stroke-width="14" stroke-linecap="round"/>
  <circle cx="198" cy="104" r="6" fill="#faf2e4"/>
  <circle cx="202" cy="107" r="6.5" fill="#235c3f" stroke="#10301f" stroke-width="1.4"/>

  <!-- Santa Head & Big Joyful Smile! -->
  <circle cx="152" cy="52" r="20" fill="url(#santaSkin)" stroke="#c78865" stroke-width="1.4"/>
  <!-- Rosy cheerful cheeks -->
  <ellipse cx="143" cy="56" rx="5.2" ry="3.4" fill="rgba(232,88,88,0.52)"/>
  <ellipse cx="163" cy="56" rx="5.2" ry="3.4" fill="rgba(232,88,88,0.52)"/>
  <!-- Happy twinkling eyes with laugh crinkles -->
  <path d="M141,47 Q145,42 149,47" fill="none" stroke="#2b1a12" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M157,47 Q161,42 165,47" fill="none" stroke="#2b1a12" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Cute round nose -->
  <circle cx="154" cy="53" r="4.2" fill="#eb8a78" stroke="#c96b59" stroke-width="0.9"/>
  <!-- Fluffy Beard -->
  <path d="M132,54 Q130,84 153,89 Q176,84 172,54 Q165,64 153,64 Q141,64 132,54 Z" fill="#fffaf0" stroke="#d8cbb2" stroke-width="1.3"/>
  <!-- Open Joyful Laughing Smile! -->
  <path d="M144,61 Q154,73 164,61 Z" fill="#9c292e" stroke="#611418" stroke-width="1.2"/>
  <path d="M148,65 Q154,69 160,65" fill="none" stroke="#f29292" stroke-width="2" stroke-linecap="round"/>
  <!-- Curly White Mustache -->
  <path d="M153,58 Q144,54 137,61 Q145,65 153,60 Z" fill="#ffffff" stroke="#ded2bb" stroke-width="0.9"/>
  <path d="M153,58 Q162,54 169,61 Q161,65 153,60 Z" fill="#ffffff" stroke="#ded2bb" stroke-width="0.9"/>
  <!-- Eyebrows -->
  <path d="M139,41 Q144,37 149,40" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
  <path d="M157,40 Q162,37 167,41" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>

  <!-- Santa Red Hat & Fluffy Pom -->
  <path d="M132,42 Q134,14 156,14 Q170,15 174,30 Q162,28 168,42 Z" fill="#c4272d" stroke="#6e1014" stroke-width="1.6"/>
  <rect x="130" y="37" width="43" height="10" rx="5" fill="#fffaf0" stroke="#d8cbb2" stroke-width="1.2"/>
  <circle cx="174" cy="29" r="6.5" fill="#fffaf0" stroke="#d8cbb2" stroke-width="1.2"/>

  <!-- Ornate Crimson & Gold Sleigh Body -->
  <path d="M52,100 Q44,144 84,152 L212,148 Q242,142 246,102 Q232,96 226,112 L192,116 Q178,116 172,102 L120,104 Q108,118 88,108 Q72,94 52,100 Z" fill="url(#sleighRed)" stroke="url(#goldTrim)" stroke-width="3.5"/>
  <!-- Gold filigree swirl along sleigh side -->
  <path d="M74,126 Q110,140 154,132 Q196,124 226,130" fill="none" stroke="url(#goldTrim)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="110" cy="133" r="3" fill="#ffeaa0"/>
  <circle cx="154" cy="132" r="3.5" fill="#ffeaa0"/>
  <circle cx="198" cy="127" r="3" fill="#ffeaa0"/>
  <!-- Holly accent on sleigh flank -->
  <ellipse cx="148" cy="118" rx="6" ry="3" transform="rotate(-20 148 118)" fill="#215e3d"/>
  <ellipse cx="158" cy="118" rx="6" ry="3" transform="rotate(20 158 118)" fill="#215e3d"/>
  <circle cx="153" cy="119" r="2.8" fill="#e63035"/>

  <!-- Glowing Brass Front Lantern -->
  <circle cx="244" cy="96" r="20" fill="url(#lanternGlow)"/>
  <circle cx="244" cy="96" r="6.5" fill="#fff5b8" stroke="#d69c3a" stroke-width="2"/>

  <!-- Curved Golden Sleigh Runners & Struts -->
  <line x1="92" y1="150" x2="88" y2="168" stroke="url(#goldTrim)" stroke-width="4.5" stroke-linecap="round"/>
  <line x1="152" y1="149" x2="150" y2="167" stroke="url(#goldTrim)" stroke-width="4.5" stroke-linecap="round"/>
  <line x1="208" y1="147" x2="210" y2="162" stroke="url(#goldTrim)" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M46,162 Q132,178 238,154 Q264,146 254,128" fill="none" stroke="url(#goldTrim)" stroke-width="6.5" stroke-linecap="round"/>
</svg>`;

/**
 * Illustrated leaping reindeer with golden harness bell and glowing Rudolph nose support.
 */
const REINDEER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 86" width="110" height="86">
  <defs>
    <linearGradient id="fur" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9e6b43"/>
      <stop offset="60%" stop-color="#784c2b"/>
      <stop offset="100%" stop-color="#4d2e17"/>
    </linearGradient>
  </defs>
  <!-- Back legs -->
  <path d="M32,54 L14,72 L19,75 L38,57 Z" fill="#59361d"/>
  <path d="M42,54 L30,76 L35,78 L48,56 Z" fill="#6e4425"/>
  <!-- Front leaping legs -->
  <path d="M68,52 L88,66 L85,71 L63,56 Z" fill="#59361d"/>
  <path d="M72,50 L96,55 L95,60 L70,54 Z" fill="#784c2b"/>
  <!-- Fluffy white tail -->
  <ellipse cx="22" cy="44" rx="5" ry="4" fill="#f7ebd4"/>
  <!-- Body & chest -->
  <ellipse cx="50" cy="46" rx="25" ry="12" transform="rotate(-8 50 46)" fill="url(#fur)" stroke="#3d220f" stroke-width="1.3"/>
  <ellipse cx="64" cy="48" rx="9" ry="7" fill="#e6cfa8" opacity="0.85"/>
  <!-- Neck & Head -->
  <path d="M64,42 L78,22 L87,26 L75,48 Z" fill="url(#fur)" stroke="#3d220f" stroke-width="1.2"/>
  <ellipse cx="86" cy="24" rx="11" ry="7" transform="rotate(14 86 24)" fill="url(#fur)" stroke="#3d220f" stroke-width="1.2"/>
  <!-- Ear & Eye -->
  <ellipse cx="77" cy="18" rx="4.5" ry="2.2" transform="rotate(-35 77 18)" fill="#784c2b"/>
  <circle cx="86" cy="22" r="2" fill="#1c110a"/>
  <circle cx="85.4" cy="21.4" r="0.7" fill="#ffffff"/>
  <!-- Antlers -->
  <path d="M80,17 L75,4 M77,11 L70,7 M78,8 L84,4" fill="none" stroke="#452813" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M83,17 L86,3 M85,10 L92,7" fill="none" stroke="#452813" stroke-width="2.2" stroke-linecap="round"/>
  <!-- Festive Red Harness & Golden Jingle Bell -->
  <path d="M65,36 L74,47" stroke="#c92e33" stroke-width="4" stroke-linecap="round"/>
  <circle cx="74" cy="48" r="3.6" fill="#ffd966" stroke="#855814" stroke-width="1"/>
</svg>`;

/**
 * Cute waving Elf Engineer illustration standing beside the factory loading ramp.
 */
const WAVING_ELF_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 120" width="96" height="120">
  <ellipse cx="48" cy="112" rx="22" ry="6" fill="rgba(0,0,0,0.28)"/>
  <!-- Boots -->
  <rect x="33" y="96" width="12" height="14" rx="4" fill="#5e3619" stroke="#241307" stroke-width="1.4"/>
  <rect x="51" y="96" width="12" height="14" rx="4" fill="#5e3619" stroke="#241307" stroke-width="1.4"/>
  <!-- Green Tunic & Belt -->
  <path d="M32,62 L64,62 L69,98 L27,98 Z" fill="#276e4b" stroke="#0d291b" stroke-width="1.6"/>
  <rect x="27" y="92" width="42" height="7" rx="3" fill="#f2e7d0"/>
  <rect x="30" y="77" width="36" height="6" fill="#4f2f16"/>
  <rect x="44" y="75.5" width="8" height="9" rx="1.5" fill="#ecc46b" stroke="#452a0c" stroke-width="1"/>
  <!-- Waving arms -->
  <path d="M32,68 Q18,56 16,42" fill="none" stroke="#276e4b" stroke-width="9" stroke-linecap="round"/>
  <circle cx="16" cy="40" r="5" fill="#6b4423"/>
  <path d="M64,68 Q78,56 80,40" fill="none" stroke="#276e4b" stroke-width="9" stroke-linecap="round"/>
  <circle cx="80" cy="38" r="5" fill="#6b4423"/>
  <!-- Scarf -->
  <rect x="34" y="57" width="28" height="7" rx="3.5" fill="#c73236"/>
  <!-- Head & big smile -->
  <polygon points="31,42 22,36 32,48" fill="#f7cfa8"/>
  <polygon points="65,42 74,36 64,48" fill="#f7cfa8"/>
  <circle cx="48" cy="43" r="15" fill="#f9d4b0" stroke="#c48e6a" stroke-width="1.2"/>
  <circle cx="42" cy="42" r="2.2" fill="#23160f"/>
  <circle cx="54" cy="42" r="2.2" fill="#23160f"/>
  <circle cx="41.4" cy="41.3" r="0.8" fill="#ffffff"/>
  <circle cx="53.4" cy="41.3" r="0.8" fill="#ffffff"/>
  <ellipse cx="38" cy="46" rx="3.2" ry="1.8" fill="rgba(232,102,102,0.5)"/>
  <ellipse cx="58" cy="46" rx="3.2" ry="1.8" fill="rgba(232,102,102,0.5)"/>
  <path d="M43,49 Q48,54 53,49" fill="none" stroke="#99473a" stroke-width="2" stroke-linecap="round"/>
  <!-- Red Hat + Brass Goggles -->
  <path d="M33,34 Q42,10 66,22 Q58,32 63,34 Z" fill="#c42c32" stroke="#6b1418" stroke-width="1.4"/>
  <rect x="31" y="31" width="34" height="7" rx="3.5" fill="#f7ebd4"/>
  <circle cx="67" cy="22" r="4.5" fill="#fffaf0"/>
  <circle cx="43" cy="32" r="4.8" fill="#7be5f5" stroke="#dca94e" stroke-width="2"/>
  <circle cx="54" cy="32" r="4.8" fill="#7be5f5" stroke="#dca94e" stroke-width="2"/>
</svg>`;

let cachedSpritesPromise: Promise<FinaleSprites> | null = null;

export function loadFinaleSprites(): Promise<FinaleSprites> {
  if (cachedSpritesPromise) return cachedSpritesPromise;

  const giftSpecs: [string, string, string, string, string, 'stars' | 'stripes' | 'dots' | 'holly'][] = [
    ['#8f1e22', '#c73236', '#e85a5e', '#c9902e', '#ffe082', 'stars'],
    ['#174a33', '#246e4b', '#389668', '#a32125', '#f26165', 'holly'],
    ['#1c3f70', '#2b5ca3', '#4980cf', '#c99842', '#fff0bf', 'dots'],
    ['#9e6816', '#cf9129', '#f2bd52', '#9c1f24', '#eb4d52', 'stripes'],
  ];

  cachedSpritesPromise = Promise.all([
    loadFactoryTransparentCanvas(),
    Promise.all(giftSpecs.map((args) => svgToImage(makeGiftBoxSvg(...args)))),
    svgToImage(SANTA_SLEIGH_SVG),
    svgToImage(REINDEER_SVG),
    svgToImage(WAVING_ELF_SVG),
  ]).then(([factoryCanvas, giftImgs, santaSleigh, reindeer, wavingElf]) => ({
    factoryCanvas,
    gifts: giftImgs.filter((g): g is HTMLImageElement => g !== null),
    santaSleigh,
    reindeer,
    wavingElf,
  }));

  return cachedSpritesPromise;
}
