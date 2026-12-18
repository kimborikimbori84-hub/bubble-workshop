// 귀여운 스티커 모음. 그림 파일 없이 코드(SVG)로 그렸어요.
// 새 스티커를 넣고 싶으면 STICKERS에 { id, name, body } 를 추가하거나
// EMOJIS에 이모지를 추가하면 돼요.

const O = 'stroke="#5b4b5a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

// 눈, 입, 볼터치
function face(cx, cy) {
  return `
    <circle cx="${cx - 8}" cy="${cy}" r="2.8" fill="#5b4b5a"/>
    <circle cx="${cx + 8}" cy="${cy}" r="2.8" fill="#5b4b5a"/>
    <path d="M${cx - 4} ${cy + 5} q4 4 8 0" fill="none" stroke="#5b4b5a" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="${cx - 14}" cy="${cy + 6}" r="3.6" fill="#ff8fab" opacity=".55"/>
    <circle cx="${cx + 14}" cy="${cy + 6}" r="3.6" fill="#ff8fab" opacity=".55"/>`;
}

function petals() {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 * Math.PI) / 180;
    s += `<circle cx="${50 + 24 * Math.sin(a)}" cy="${50 - 24 * Math.cos(a)}" r="17" fill="#ffc4d6" ${O}/>`;
  }
  return s;
}

export const STICKERS = [
  { id: 'heart', name: '하트', body: `
    <path d="M50 86 C20 63 8 46 8 30 C8 17 18 8 30 8 C40 8 46 14 50 22 C54 14 60 8 70 8 C82 8 92 17 92 30 C92 46 80 63 50 86Z" fill="#ffb3c7" ${O}/>
    <ellipse cx="28" cy="27" rx="7" ry="4.5" fill="#fff" opacity=".8" transform="rotate(-30 28 27)"/>` },
  { id: 'star', name: '별', body: `
    <polygon points="50,6 62,36 94,38 69,58 78,91 50,73 22,91 31,58 6,38 38,36" fill="#ffe58f" ${O}/>
    ${face(50, 52)}` },
  { id: 'cloud', name: '구름', body: `
    <path d="M26 76 A18 18 0 0 1 24 40 A23 23 0 0 1 66 32 A18 18 0 0 1 88 52 A13 13 0 0 1 82 76 Z" fill="#dff3ff" ${O}/>
    ${face(54, 56)}` },
  { id: 'ribbon', name: '리본', body: `
    <path d="M47 55 L34 88 L44 83 L49 91 L54 57Z" fill="#b9a0ff" ${O}/>
    <path d="M53 55 L66 88 L56 83 L51 91 L46 57Z" fill="#b9a0ff" ${O}/>
    <path d="M50 50 C35 28 10 26 10 45 C10 64 35 67 50 50Z" fill="#cdb4ff" ${O}/>
    <path d="M50 50 C65 28 90 26 90 45 C90 64 65 67 50 50Z" fill="#cdb4ff" ${O}/>
    <circle cx="50" cy="50" r="9" fill="#e5dcff" ${O}/>` },
  { id: 'flower', name: '꽃', body: `${petals()}<circle cx="50" cy="50" r="14" fill="#ffe58f" ${O}/>` },
  { id: 'rainbow', name: '무지개', body: `
    <path d="M14 74 A36 36 0 0 1 86 74" fill="none" stroke="#ffb3c7" stroke-width="11" stroke-linecap="round"/>
    <path d="M25 74 A25 25 0 0 1 75 74" fill="none" stroke="#ffe58f" stroke-width="11" stroke-linecap="round"/>
    <path d="M36 74 A14 14 0 0 1 64 74" fill="none" stroke="#b5ead7" stroke-width="11" stroke-linecap="round"/>
    <circle cx="14" cy="78" r="10" fill="#fff" ${O}/><circle cx="86" cy="78" r="10" fill="#fff" ${O}/>` },
  { id: 'bear', name: '곰돌이', body: `
    <circle cx="25" cy="30" r="13" fill="#e8c7a8" ${O}/><circle cx="75" cy="30" r="13" fill="#e8c7a8" ${O}/>
    <circle cx="25" cy="30" r="6" fill="#ffc4d6"/><circle cx="75" cy="30" r="6" fill="#ffc4d6"/>
    <circle cx="50" cy="56" r="32" fill="#e8c7a8" ${O}/>
    <circle cx="39" cy="50" r="3.2" fill="#5b4b5a"/><circle cx="61" cy="50" r="3.2" fill="#5b4b5a"/>
    <ellipse cx="50" cy="65" rx="12" ry="9" fill="#fff4ea"/>
    <ellipse cx="50" cy="61" rx="4.5" ry="3.2" fill="#5b4b5a"/>
    <circle cx="30" cy="62" r="4.5" fill="#ff8fab" opacity=".5"/><circle cx="70" cy="62" r="4.5" fill="#ff8fab" opacity=".5"/>` },
  { id: 'sparkle', name: '반짝', body: `
    <path d="M45 10 C49 38 56 45 84 49 C56 53 49 60 45 88 C41 60 34 53 6 49 C34 45 41 38 45 10Z" fill="#b5ead7" ${O}/>
    <path d="M80 8 C81 17 84 20 92 21 C84 22 81 25 80 34 C79 25 76 22 68 21 C76 20 79 17 80 8Z" fill="#ffe58f" ${O}/>` },
  { id: 'cherry', name: '체리', body: `
    <path d="M32 66 C38 40 48 22 66 12 M68 64 C66 40 66 26 66 12" fill="none" stroke="#7bbf8e" stroke-width="4" stroke-linecap="round"/>
    <path d="M66 12 C76 6 88 10 90 18 C80 22 72 20 66 12Z" fill="#b5ead7" ${O}/>
    <circle cx="30" cy="72" r="17" fill="#ff9aa2" ${O}/><circle cx="68" cy="72" r="17" fill="#ff9aa2" ${O}/>
    <circle cx="24" cy="66" r="4" fill="#fff" opacity=".8"/><circle cx="62" cy="66" r="4" fill="#fff" opacity=".8"/>` },
  { id: 'love', name: 'LOVE', body: `
    <rect x="6" y="28" width="88" height="44" rx="22" fill="#fff3b8" ${O}/>
    <text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Jua, sans-serif" font-size="27" fill="#ff7aa2">LOVE</text>` },
];

export const EMOJIS = ['🐰', '🐻', '🐱', '🐶', '🐥', '🍓', '🍰', '🌷', '🍀', '🎀', '☁️', '🌈', '⭐', '💖', '📷', '✨'];

// ---------- 🗓️ 계절 스티커 ----------
// 새 스티커 id는 '계절-이름' 모양이라 예전 스티커 id와 절대 겹치지 않아요.
// 새 스티커를 넣으려면 아래 계절 목록에 { id, name, body } 를 추가하면 돼요.
const C = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${O}/>`;
const shine = (cx, cy, rx = 5, ry = 3) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".75" transform="rotate(-30 ${cx} ${cy})"/>`;

const SPRING = [
  { id: 'spring-blossom', name: '벚꽃', body: (() => {
    let s = '';
    for (let i = 0; i < 5; i++) s += `<path d="M50 50 C38 36 40 18 50 14 L53 20 L56 14 C64 20 62 36 50 50Z" fill="#ffd1dc" ${O} transform="rotate(${i * 72} 50 50)"/>`;
    return s + C(50, 50, 8, '#ffe58f');
  })() },
  { id: 'spring-tulip', name: '튤립', body: `
    <path d="M50 92 L50 56" stroke="#7bbf8e" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 80 C40 78 30 70 28 60 C40 62 48 70 50 80Z" fill="#b5ead7" ${O}/>
    <path d="M30 22 L40 34 L50 18 L60 34 L70 22 C74 44 68 58 50 60 C32 58 26 44 30 22Z" fill="#ffb3c7" ${O}/>
    ${face(50, 40)}` },
  { id: 'spring-chick', name: '병아리', body: `
    <path d="M44 16 C46 8 54 8 54 14" fill="none" ${O}/>
    ${C(50, 54, 34, '#fff1a6')}
    <path d="M45 58 L55 58 L50 66Z" fill="#ffb26b" ${O}/>
    <circle cx="39" cy="48" r="3.2" fill="#5b4b5a"/><circle cx="61" cy="48" r="3.2" fill="#5b4b5a"/>
    <circle cx="30" cy="60" r="4.5" fill="#ff8fab" opacity=".55"/><circle cx="70" cy="60" r="4.5" fill="#ff8fab" opacity=".55"/>
    <path d="M18 62 C10 58 10 70 20 72" fill="#ffe680" ${O}/>` },
  { id: 'spring-butterfly', name: '나비', body: `
    <path d="M48 46 C30 18 6 24 12 44 C16 56 34 56 48 50Z" fill="#cdb4ff" ${O}/>
    <path d="M52 46 C70 18 94 24 88 44 C84 56 66 56 52 50Z" fill="#ffc4d6" ${O}/>
    <path d="M48 54 C32 58 22 76 34 82 C44 86 50 70 49 56Z" fill="#dff3ff" ${O}/>
    <path d="M52 54 C68 58 78 76 66 82 C56 86 50 70 51 56Z" fill="#fff1a6" ${O}/>
    <rect x="45" y="36" width="10" height="44" rx="5" fill="#5b4b5a"/>
    <path d="M47 37 C44 26 38 22 34 22 M53 37 C56 26 62 22 66 22" fill="none" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>` },
  { id: 'spring-sprout', name: '새싹', body: `
    <path d="M22 64 L78 64 L70 92 L30 92Z" fill="#e8c7a8" ${O}/>
    <path d="M50 64 L50 44" stroke="#7bbf8e" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 46 C36 46 22 36 22 22 C38 20 50 30 50 46Z" fill="#b5ead7" ${O}/>
    <path d="M50 42 C60 42 76 34 78 18 C62 16 50 26 50 42Z" fill="#c8f0c0" ${O}/>
    ${face(50, 76)}` },
  { id: 'spring-strawberry', name: '딸기', body: `
    <path d="M50 92 C22 80 12 52 22 36 C32 26 68 26 78 36 C88 52 78 80 50 92Z" fill="#ff9aa2" ${O}/>
    <path d="M30 30 L40 14 L50 26 L60 14 L70 30 C60 36 40 36 30 30Z" fill="#b5ead7" ${O}/>
    <g fill="#fff3b8"><ellipse cx="34" cy="48" rx="2" ry="3"/><ellipse cx="66" cy="48" rx="2" ry="3"/><ellipse cx="50" cy="80" rx="2" ry="3"/><ellipse cx="34" cy="70" rx="2" ry="3"/><ellipse cx="66" cy="70" rx="2" ry="3"/></g>
    ${face(50, 56)}` },
  { id: 'spring-ladybug', name: '무당벌레', body: `
    ${C(50, 26, 14, '#5b4b5a')}
    <path d="M14 58 A36 34 0 0 1 86 58 A36 34 0 0 1 14 58Z" fill="#ff9aa2" ${O}/>
    <path d="M50 26 L50 92" stroke="#5b4b5a" stroke-width="3"/>
    <g fill="#5b4b5a"><circle cx="32" cy="50" r="6"/><circle cx="68" cy="50" r="6"/><circle cx="30" cy="72" r="5"/><circle cx="70" cy="72" r="5"/></g>
    <circle cx="44" cy="24" r="2.5" fill="#fff"/><circle cx="56" cy="24" r="2.5" fill="#fff"/>` },
];

const SUMMER = [
  { id: 'summer-watermelon', name: '수박', body: `
    <path d="M8 34 L92 34 A42 42 0 0 1 8 34Z" fill="#b5ead7" ${O}/>
    <path d="M16 34 L84 34 A34 34 0 0 1 16 34Z" fill="#ff9aa2" stroke="none"/>
    <g fill="#5b4b5a"><ellipse cx="34" cy="48" rx="2.2" ry="3.4"/><ellipse cx="66" cy="48" rx="2.2" ry="3.4"/><ellipse cx="50" cy="62" rx="2.2" ry="3.4"/></g>
    ${face(50, 42)}` },
  { id: 'summer-icecream', name: '아이스크림', body: `
    <path d="M32 50 L50 94 L68 50Z" fill="#f5d6a8" ${O}/>
    <path d="M38 60 L62 60 M42 72 L58 72" stroke="#d9b07c" stroke-width="2.5"/>
    ${C(50, 38, 22, '#ffc4d6')}
    <path d="M28 44 C34 54 40 46 46 54 C52 46 58 56 64 46 C68 50 72 46 72 42" fill="#ffc4d6" ${O}/>
    <circle cx="50" cy="12" r="6" fill="#ff7a8a" ${O}/>
    ${face(50, 36)}` },
  { id: 'summer-sun', name: '해', body: (() => {
    let s = '';
    for (let i = 0; i < 8; i++) s += `<path d="M50 4 L57 20 L43 20Z" fill="#ffd27a" ${O} transform="rotate(${i * 45} 50 50)"/>`;
    return s + C(50, 50, 26, '#ffe58f') + face(50, 50);
  })() },
  { id: 'summer-shell', name: '조개', body: `
    <path d="M50 86 C20 86 8 62 14 40 C22 18 78 18 86 40 C92 62 80 86 50 86Z" fill="#ffd6c9" ${O}/>
    <path d="M50 86 L50 30 M50 86 L30 36 M50 86 L70 36 M50 86 L18 52 M50 86 L82 52" fill="none" stroke="#e8a99a" stroke-width="2.5"/>
    <path d="M38 86 L44 94 L56 94 L62 86Z" fill="#ffd6c9" ${O}/>
    <circle cx="80" cy="22" r="7" fill="#fff" ${O}/>${shine(78, 20, 2, 1.4)}` },
  { id: 'summer-tube', name: '튜브', body: `
    <circle cx="50" cy="52" r="38" fill="#ff9aa2" ${O}/>
    <path d="M50 14 A38 38 0 0 1 88 52 L70 52 A20 20 0 0 0 50 32Z" fill="#fff"/>
    <path d="M50 90 A38 38 0 0 1 12 52 L30 52 A20 20 0 0 0 50 72Z" fill="#fff"/>
    <circle cx="50" cy="52" r="38" fill="none" ${O}/>
    <circle cx="50" cy="52" r="18" fill="#dff3ff" ${O}/>
    ${shine(30, 30, 6, 3)}` },
  { id: 'summer-lemonade', name: '레몬에이드', body: `
    <path d="M26 26 L74 26 L68 92 L32 92Z" fill="#fff8c8" ${O}/>
    <path d="M29 46 L71 46 L68 92 L32 92Z" fill="#fff1a6"/>
    <path d="M26 26 L74 26 L68 92 L32 92Z" fill="none" ${O}/>
    <path d="M60 30 L72 4" stroke="#ff9aa2" stroke-width="5" stroke-linecap="round"/>
    <circle cx="28" cy="26" r="13" fill="#ffe58f" ${O}/><path d="M28 13 L28 39 M15 26 L41 26" stroke="#fff" stroke-width="2"/>
    <rect x="40" y="56" width="10" height="10" rx="2" fill="#fff" opacity=".8" ${O}/>
    ${face(50, 76)}` },
  { id: 'summer-wave', name: '파도', body: `
    <path d="M6 66 C14 40 34 24 56 26 C76 28 88 42 86 56 C84 66 70 68 66 58 C64 50 70 46 74 48 C70 38 56 36 46 44 C34 54 34 72 48 82 L6 82Z" fill="#bfe6ff" ${O}/>
    <path d="M6 82 L94 82 L94 94 L6 94Z" fill="#9fd6f5" ${O}/>
    <circle cx="86" cy="76" r="3" fill="#fff"/><circle cx="80" cy="70" r="2" fill="#fff"/>` },
];

const AUTUMN = [
  { id: 'autumn-maple', name: '단풍잎', body: `
    <path d="M50 8 L58 28 L74 20 L70 38 L90 40 L76 54 L84 66 L62 64 L56 82 L50 70 L44 82 L38 64 L16 66 L24 54 L10 40 L30 38 L26 20 L42 28Z" fill="#ffab91" ${O}/>
    <path d="M50 70 L50 94" stroke="#c98b6b" stroke-width="4" stroke-linecap="round"/>
    ${face(50, 46)}` },
  { id: 'autumn-acorn', name: '도토리', body: `
    <path d="M24 44 C24 74 38 92 50 92 C62 92 76 74 76 44Z" fill="#e8b98a" ${O}/>
    <path d="M18 44 C18 24 82 24 82 44 C82 50 18 50 18 44Z" fill="#a9805f" ${O}/>
    <path d="M50 26 L54 12" stroke="#5b4b5a" stroke-width="4" stroke-linecap="round"/>
    <path d="M28 36 L72 36 M32 42 L68 42" stroke="#8a6a50" stroke-width="2"/>
    ${face(50, 64)}` },
  { id: 'autumn-mushroom', name: '버섯', body: `
    <path d="M36 54 L34 88 C34 92 66 92 66 88 L64 54Z" fill="#fff4ea" ${O}/>
    <path d="M8 56 C8 22 92 22 92 56 C92 62 8 62 8 56Z" fill="#ff9aa2" ${O}/>
    <g fill="#fff"><circle cx="30" cy="40" r="6"/><circle cx="56" cy="32" r="5"/><circle cx="74" cy="46" r="5"/></g>
    ${face(50, 72)}` },
  { id: 'autumn-sweetpotato', name: '군고구마', body: `
    <path d="M14 58 C10 40 30 26 54 28 C76 30 92 40 88 58 C84 76 60 80 40 78 C24 76 16 70 14 58Z" fill="#c9a0dc" ${O}/>
    <path d="M46 30 C56 38 64 34 72 30 C80 42 76 60 60 66 C48 70 40 60 46 30Z" fill="#ffe08a" ${O}/>
    <path d="M30 20 C26 12 32 8 30 2 M44 18 C40 10 46 6 44 0" fill="none" stroke="#c9c0c8" stroke-width="3" stroke-linecap="round"/>
    ${face(30, 56)}` },
  { id: 'autumn-chestnut', name: '밤', body: `
    <path d="M50 12 C64 24 86 44 84 66 C82 84 66 90 50 90 C34 90 18 84 16 66 C14 44 36 24 50 12Z" fill="#c98b6b" ${O}/>
    <path d="M18 70 C30 80 70 80 82 70 C82 84 66 90 50 90 C34 90 18 84 18 70Z" fill="#f1d3b3" ${O}/>
    ${shine(38, 34, 6, 3)}
    ${face(50, 56)}` },
  { id: 'autumn-scarecrow', name: '허수아비 곰', body: `
    <path d="M50 70 L50 96 M18 72 L82 72" stroke="#c98b6b" stroke-width="5" stroke-linecap="round"/>
    ${C(28, 34, 9, '#e8c7a8')}${C(72, 34, 9, '#e8c7a8')}
    ${C(50, 48, 24, '#e8c7a8')}
    <path d="M18 30 C30 24 70 24 82 30 L68 30 C66 14 34 14 32 30Z" fill="#ffe08a" ${O}/>
    <rect x="36" y="64" width="28" height="10" rx="4" fill="#b5ead7" ${O}/>
    ${face(50, 48)}` },
  { id: 'autumn-ginkgo', name: '은행잎', body: `
    <path d="M50 80 C30 70 8 50 10 28 C24 18 40 16 50 26 C60 16 76 18 90 28 C92 50 70 70 50 80Z" fill="#ffe58f" ${O}/>
    <path d="M50 26 L50 40" stroke="#5b4b5a" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 80 C50 86 46 92 40 96" fill="none" stroke="#c9a85a" stroke-width="4" stroke-linecap="round"/>
    ${face(50, 52)}` },
];

const WINTER = [
  { id: 'winter-snowman', name: '눈사람', body: `
    ${C(50, 68, 26, '#ffffff')}
    ${C(50, 32, 19, '#ffffff')}
    <path d="M32 46 C44 52 56 52 68 46 L68 54 C56 60 44 60 32 54Z" fill="#ff9aa2" ${O}/>
    <path d="M58 52 L64 70 L70 66 L64 52Z" fill="#ff9aa2" ${O}/>
    <path d="M48 34 L60 37 L48 39Z" fill="#ffb26b"/>
    <circle cx="43" cy="28" r="2.8" fill="#5b4b5a"/><circle cx="57" cy="28" r="2.8" fill="#5b4b5a"/>
    <circle cx="37" cy="36" r="3.6" fill="#ff8fab" opacity=".5"/><circle cx="63" cy="36" r="3.6" fill="#ff8fab" opacity=".5"/>
    <g fill="#5b4b5a"><circle cx="50" cy="66" r="2.6"/><circle cx="50" cy="78" r="2.6"/></g>` },
  { id: 'winter-mitten', name: '장갑', body: `
    <path d="M30 74 L30 34 C30 16 70 16 70 34 L70 74Z" fill="#cdb4ff" ${O}/>
    <path d="M30 48 C16 44 12 58 22 64 L30 66Z" fill="#cdb4ff" ${O}/>
    <rect x="26" y="72" width="48" height="18" rx="6" fill="#fff" ${O}/>
    <path d="M38 81 L62 81" stroke="#cdb4ff" stroke-width="3" stroke-dasharray="4 4"/>
    <path d="M40 40 L45 46 L50 40 L55 46 L60 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    ${face(50, 58)}` },
  { id: 'winter-snowflake', name: '눈 결정', body: (() => {
    let s = '';
    for (let i = 0; i < 6; i++) s += `<g transform="rotate(${i * 60} 50 50)"><path d="M50 50 L50 10 M50 22 L40 14 M50 22 L60 14 M50 34 L42 28 M50 34 L58 28" fill="none" stroke="#5b4b5a" stroke-width="9" stroke-linecap="round"/><path d="M50 50 L50 10 M50 22 L40 14 M50 22 L60 14 M50 34 L42 28 M50 34 L58 28" fill="none" stroke="#cfe9ff" stroke-width="4.5" stroke-linecap="round"/></g>`;
    return s + C(50, 50, 9, '#ffffff');
  })() },
  { id: 'winter-cocoa', name: '핫초코', body: `
    <path d="M70 46 C90 46 90 72 68 72" fill="none" stroke="#5b4b5a" stroke-width="10" stroke-linecap="round"/>
    <path d="M70 46 C90 46 90 72 68 72" fill="none" stroke="#ffc4d6" stroke-width="5" stroke-linecap="round"/>
    <path d="M18 36 L78 36 L72 86 C72 92 24 92 24 86Z" fill="#ffc4d6" ${O}/>
    <ellipse cx="48" cy="36" rx="30" ry="7" fill="#a9805f" ${O}/>
    <rect x="34" y="28" width="10" height="10" rx="3" fill="#fff" ${O}/><rect x="50" y="30" width="10" height="10" rx="3" fill="#fff" ${O}/>
    <path d="M38 20 C34 14 40 10 36 4 M54 20 C50 14 56 10 52 4" fill="none" stroke="#c9c0c8" stroke-width="3" stroke-linecap="round"/>
    ${face(48, 60)}` },
  { id: 'winter-tree', name: '트리', body: `
    <rect x="43" y="80" width="14" height="14" rx="3" fill="#c98b6b" ${O}/>
    <path d="M50 10 L82 82 L18 82Z" fill="#b5ead7" ${O}/>
    <path d="M34 46 C44 52 56 52 66 46 M26 64 C40 72 60 72 74 64" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <g><circle cx="38" cy="58" r="4" fill="#ff9aa2"/><circle cx="62" cy="56" r="4" fill="#ffe58f"/><circle cx="50" cy="74" r="4" fill="#cdb4ff"/><circle cx="34" cy="76" r="3.5" fill="#ffe58f"/><circle cx="68" cy="76" r="3.5" fill="#ff9aa2"/></g>
    <polygon points="50,2 54,11 63,11 56,17 59,26 50,20 41,26 44,17 37,11 46,11" fill="#ffe58f" ${O}/>` },
  { id: 'winter-gift', name: '선물 상자', body: `
    <rect x="16" y="44" width="68" height="46" rx="6" fill="#ffc4d6" ${O}/>
    <rect x="10" y="32" width="80" height="16" rx="5" fill="#ffd6e0" ${O}/>
    <path d="M50 32 L50 90" stroke="#b9a0ff" stroke-width="10"/>
    <path d="M50 32 C38 12 18 18 28 30 C32 34 44 34 50 32Z M50 32 C62 12 82 18 72 30 C68 34 56 34 50 32Z" fill="#cdb4ff" ${O}/>
    ${face(33, 66)}` },
  { id: 'winter-beanie', name: '털모자', body: `
    <path d="M18 70 C16 36 30 20 50 20 C70 20 84 36 82 70Z" fill="#b5d8ff" ${O}/>
    <path d="M34 26 L34 70 M50 20 L50 70 M66 26 L66 70" stroke="#9cc5f0" stroke-width="3"/>
    <rect x="12" y="66" width="76" height="20" rx="8" fill="#fff" ${O}/>
    <circle cx="50" cy="16" r="11" fill="#fff" ${O}/>
    <path d="M24 76 L32 76 M44 76 L56 76 M68 76 L76 76" stroke="#b5d8ff" stroke-width="3" stroke-linecap="round"/>` },
];

// ---------- 🌱 화분 방에서 피운 꽃 스티커 ----------
// 그림은 언제나 여기 코드에 있어서, 다른 기기로 내보내기/불러오기를 해도 꽃이 잘 보여요.
// 탭에는 화분 방에서 한 번이라도 피운 꽃만 보여요.
export const POT_KEY = 'bubble-pot'; // 화분 방 저장 이름표 (pot-room.js와 같이 써요)

// 꽃송이 그림 (화분 방에서도 같이 써요). cx, cy: 가운데, s: 크기 배율
export function flowerHead(kind, cx, cy, s = 1) {
  const L = `stroke="#5b4b5a" stroke-width="${2.6 / Math.max(0.6, s) * s}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (x, y) => `${(cx + x * s).toFixed(1)} ${(cy + y * s).toFixed(1)}`;
  if (kind === 'tulip') {
    return `<path d="M${P(-17, -4)} C${P(-19, 14)} ${P(-10, 20)} ${P(0, 20)} C${P(10, 20)} ${P(19, 14)} ${P(17, -4)} L${P(9, 4)} L${P(0, -12)} L${P(-9, 4)} Z" fill="#ffb3c7" ${L}/>
      <path d="M${P(-9, 4)} C${P(-6, 12)} ${P(6, 12)} ${P(9, 4)}" fill="none" stroke="#ff8fab" stroke-width="${2 * s}" stroke-linecap="round"/>`;
  }
  if (kind === 'sunflower') {
    let p = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30 * Math.PI) / 180;
      p += `<ellipse cx="${(cx + 17 * s * Math.sin(a)).toFixed(1)}" cy="${(cy - 17 * s * Math.cos(a)).toFixed(1)}" rx="${6 * s}" ry="${10 * s}" transform="rotate(${i * 30} ${(cx + 17 * s * Math.sin(a)).toFixed(1)} ${(cy - 17 * s * Math.cos(a)).toFixed(1)})" fill="#ffe58f" ${L}/>`;
    }
    return p + `<circle cx="${cx}" cy="${cy}" r="${12 * s}" fill="#c79a6b" ${L}/>
      <circle cx="${cx - 4 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#5b4b5a"/><circle cx="${cx + 4 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#5b4b5a"/>
      <path d="M${P(-3, 3)} q${3 * s} ${3 * s} ${6 * s} 0" fill="none" stroke="#5b4b5a" stroke-width="${1.6 * s}" stroke-linecap="round"/>`;
  }
  if (kind === 'cherry') {
    let p = '';
    for (let i = 0; i < 5; i++) {
      p += `<path d="M${cx} ${cy} C${P(-12, -10)} ${P(-9, -24)} ${P(-3, -24)} L${P(0, -19)} L${P(3, -24)} C${P(9, -24)} ${P(12, -10)} ${cx} ${cy}Z" transform="rotate(${i * 72} ${cx} ${cy})" fill="#ffd6e0" ${L}/>`;
    }
    return p + `<circle cx="${cx}" cy="${cy}" r="${5 * s}" fill="#ff8fab"/>`;
  }
  // lavender: 보라 꽃송이가 층층이
  let p = '';
  for (let i = 0; i < 5; i++) {
    const y = 14 - i * 8, w = 7 - i * 0.6;
    p += `<ellipse cx="${(cx - 5 * s).toFixed(1)}" cy="${(cy + y * s).toFixed(1)}" rx="${w * s * 0.75}" ry="${5 * s}" fill="#cdb4ff" ${L}/>`;
    p += `<ellipse cx="${(cx + 5 * s).toFixed(1)}" cy="${(cy + (y - 3) * s).toFixed(1)}" rx="${w * s * 0.75}" ry="${5 * s}" fill="#b9a0ff" ${L}/>`;
  }
  return p;
}

export const POT_FLOWERS = [
  { kind: 'tulip', emoji: '🌷', name: '튤립' },
  { kind: 'sunflower', emoji: '🌻', name: '해바라기' },
  { kind: 'cherry', emoji: '🌸', name: '벚꽃' },
  { kind: 'lavender', emoji: '🪻', name: '라벤더' },
];
const BLOOM_STICKERS = POT_FLOWERS.map((f) => ({
  id: 'bloom-' + f.kind, name: f.name, body: `
    <path d="M50 94 C50 78 50 66 50 50" fill="none" stroke="#7bbf8e" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 78 C38 78 28 70 26 60 C38 60 48 66 50 78Z" fill="#b5ead7" ${O}/>
    <path d="M50 70 C62 70 72 62 74 52 C62 52 52 58 50 70Z" fill="#b5ead7" ${O}/>
    ${flowerHead(f.kind, 50, 34, 1.25)}` }));

// 화분 방에서 피운 꽃 종류 (피운 순서대로, 겹치지 않게)
export function bloomedKinds() {
  try {
    const blooms = JSON.parse(localStorage.getItem(POT_KEY))?.blooms || [];
    return [...new Set(blooms.map((b) => b.kind))].filter((k) => POT_FLOWERS.some((f) => f.kind === k));
  } catch { return []; }
}

// 탭 순서. 'basic'은 원래 있던 스티커 + 이모지
export const STICKER_TABS = [
  { id: 'basic', label: '⭐ 기본' },
  { id: 'spring', label: '🌸 봄', stickers: SPRING },
  { id: 'summer', label: '🍉 여름', stickers: SUMMER },
  { id: 'autumn', label: '🍁 가을', stickers: AUTUMN },
  { id: 'winter', label: '⛄ 겨울', stickers: WINTER },
  { id: 'bloom', label: '🌼 내꽃' },   // 화분 방에서 피운 꽃만 (그때그때 바뀌어요)
];

// 오늘 날짜에 맞는 계절 (3~5 봄, 6~8 여름, 9~11 가을, 12~2 겨울)
export function seasonOf(date = new Date()) {
  const m = date.getMonth() + 1;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}

// 탭 하나에 들어갈 스티커 id 목록
export function stickerIdsOf(tabId) {
  if (tabId === 'basic') return [...STICKERS.map((s) => s.id), ...EMOJIS.map((e) => 'emoji:' + e)];
  if (tabId === 'bloom') return bloomedKinds().map((k) => 'bloom-' + k);
  return (STICKER_TABS.find((t) => t.id === tabId)?.stickers || []).map((s) => s.id);
}

const ALL_DRAWN = () => [...STICKERS, ...SPRING, ...SUMMER, ...AUTUMN, ...WINTER, ...BLOOM_STICKERS];

const wrap = (body) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// 스티커 id로 그림(SVG 글자)을 찾아요. 이모지는 'emoji:🐰' 처럼 저장돼요.
export function getStickerSVG(id) {
  if (id && id.startsWith('emoji:')) {
    const emoji = id.slice(6);
    return wrap(`<text x="50" y="54" text-anchor="middle" dominant-baseline="central" font-size="78">${emoji}</text>`);
  }
  const s = ALL_DRAWN().find((x) => x.id === id) || STICKERS[0]; // 모르는 id면 하트
  return wrap(s.body);
}

export function allStickerIds() {
  return STICKER_TABS.flatMap((t) => stickerIdsOf(t.id));
}
