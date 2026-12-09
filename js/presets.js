/**
 * Built-in Offline SVG Artwork Presets & Image Parsing Utilities.
 * All presets render cleanly offline at crisp vector resolution across 16:9, 9:16, 4:3, 3:4, and 1:1 ratios.
 */
export const PRESETS = [
    {
        id: 'cyberpunk-city',
        name: 'Cyberpunk City',
        category: 'Cities & Architecture',
        ratioLabel: '16:9 Widescreen',
        width: 960,
        height: 540,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
            <defs>
                <linearGradient id="cyberSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#05051a"/><stop offset="50%" stop-color="#2a0845"/>
                    <stop offset="85%" stop-color="#ff007f"/><stop offset="100%" stop-color="#ffe600"/>
                </linearGradient>
                <linearGradient id="neonSun" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ffe600"/><stop offset="100%" stop-color="#ff007f"/>
                </linearGradient>
            </defs>
            <rect width="960" height="540" fill="url(#cyberSky)"/>
            <mask id="sunMask">
                <rect width="960" height="540" fill="#fff"/>
                <line x1="280" y1="230" x2="680" y2="230" stroke="#000" stroke-width="5"/>
                <line x1="280" y1="250" x2="680" y2="250" stroke="#000" stroke-width="8"/>
                <line x1="280" y1="275" x2="680" y2="275" stroke="#000" stroke-width="12"/>
                <line x1="280" y1="305" x2="680" y2="305" stroke="#000" stroke-width="16"/>
            </mask>
            <circle cx="480" cy="250" r="130" fill="url(#neonSun)" mask="url(#sunMask)"/>
            <rect x="50" y="260" width="90" height="150" fill="#080718"/>
            <rect x="120" y="200" width="110" height="210" fill="#120c2b"/>
            <rect x="250" y="170" width="100" height="240" fill="#0b081c"/>
            <rect x="380" y="150" width="140" height="260" fill="#190e38"/>
            <rect x="550" y="190" width="100" height="220" fill="#0b081c"/>
            <rect x="670" y="230" width="120" height="180" fill="#140b2e"/>
            <rect x="800" y="270" width="100" height="140" fill="#080718"/>
            <g fill="#00f3ff" opacity="0.85">
                <rect x="140" y="220" width="6" height="10"/><rect x="170" y="250" width="6" height="10"/>
                <rect x="280" y="190" width="8" height="12"/><rect x="410" y="180" width="10" height="14"/>
                <rect x="460" y="220" width="10" height="14"/><rect x="580" y="210" width="8" height="12"/>
                <rect x="710" y="250" width="6" height="10"/>
            </g>
            <rect y="400" width="960" height="140" fill="#05051a"/>
            <g stroke="#00f3ff" stroke-width="1.8" opacity="0.7">
                <line x1="480" y1="400" x2="-200" y2="540"/><line x1="480" y1="400" x2="60" y2="540"/>
                <line x1="480" y1="400" x2="270" y2="540"/><line x1="480" y1="400" x2="480" y2="540"/>
                <line x1="480" y1="400" x2="690" y2="540"/><line x1="480" y1="400" x2="900" y2="540"/>
                <line x1="480" y1="400" x2="1160" y2="540"/>
                <line x1="0" y1="430" x2="960" y2="430"/><line x1="0" y1="475" x2="960" y2="475"/>
            </g>
        </svg>`
    },
    {
        id: 'galaxy-rocket',
        name: 'Galaxy Rocket',
        category: 'Space & Universe',
        ratioLabel: '9:16 Portrait',
        width: 540,
        height: 960,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">
            <defs>
                <linearGradient id="deepSpace" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#020617"/><stop offset="40%" stop-color="#1e1b4b"/>
                    <stop offset="100%" stop-color="#7c2d12"/>
                </linearGradient>
                <linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#fff"/><stop offset="40%" stop-color="#facc15"/>
                    <stop offset="100%" stop-color="#ef4444" stop-opacity="0"/>
                </linearGradient>
            </defs>
            <rect width="540" height="960" fill="url(#deepSpace)"/>
            <circle cx="120" cy="180" r="45" fill="#f8fafc"/>
            <g fill="#ffffff">
                <circle cx="80" cy="90" r="2"/><circle cx="210" cy="60" r="3"/><circle cx="340" cy="110" r="2"/>
                <circle cx="450" cy="70" r="2.5"/><circle cx="160" cy="280" r="2"/><circle cx="420" cy="240" r="3"/>
                <circle cx="90" cy="420" r="2.5"/><circle cx="470" cy="390" r="2"/><circle cx="140" cy="600" r="3"/>
            </g>
            <polygon points="270,790 230,580 310,580" fill="url(#flameGrad)"/>
            <path d="M270,330 C230,410 220,530 220,580 L320,580 C320,530 310,410 270,330 Z" fill="#f1f5f9"/>
            <polygon points="220,530 160,590 220,580" fill="#dc2626"/>
            <polygon points="320,530 380,590 320,580" fill="#dc2626"/>
            <path d="M270,330 C250,370 240,410 240,430 L300,430 C300,410 290,370 270,330 Z" fill="#dc2626"/>
            <circle cx="270" cy="480" r="25" fill="#0284c7" stroke="#94a3b8" stroke-width="6"/>
            <circle cx="278" cy="472" r="8" fill="#bae6fd"/>
        </svg>`
    },
    {
        id: 'sunset-mountain',
        name: 'Sunset Mountain',
        category: 'Nature & Landscapes',
        ratioLabel: '4:3 Landscape',
        width: 800,
        height: 600,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
            <defs>
                <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0f172a"/><stop offset="40%" stop-color="#b91c1c"/>
                    <stop offset="75%" stop-color="#f97316"/><stop offset="100%" stop-color="#fde047"/>
                </linearGradient>
                <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f97316" stop-opacity="0.8"/><stop offset="100%" stop-color="#0f172a"/>
                </linearGradient>
            </defs>
            <rect width="800" height="600" fill="url(#sky)"/>
            <circle cx="400" cy="350" r="75" fill="#ffffff"/>
            <polygon points="-50,460 180,240 420,460" fill="#3b0764"/>
            <polygon points="250,460 520,200 750,460" fill="#3b0764"/>
            <polygon points="550,460 680,280 850,460" fill="#1e1b4b"/>
            <polygon points="80,460 310,270 580,460" fill="#1e1b4b"/>
            <rect y="440" width="800" height="160" fill="url(#water)"/>
            <ellipse cx="400" cy="495" rx="140" ry="18" fill="#fef08a" opacity="0.45"/>
        </svg>`
    },
    {
        id: 'geometric-tiger',
        name: 'Geometric Tiger',
        category: 'Animals',
        ratioLabel: '1:1 Square',
        width: 800,
        height: 800,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
            <rect width="800" height="800" fill="#0f172a"/>
            <polygon points="400,160 300,240 400,280" fill="#ea580c"/>
            <polygon points="400,160 500,240 400,280" fill="#f97316"/>
            <polygon points="300,240 220,210 260,320" fill="#c2410c"/>
            <polygon points="500,240 580,210 540,320" fill="#fb923c"/>
            <polygon points="260,320 300,240 370,320" fill="#fdba74"/>
            <polygon points="540,320 500,240 430,320" fill="#fed7aa"/>
            <polygon points="400,280 370,320 430,320" fill="#ffedd5"/>
            <polygon points="330,340 370,320 380,360" fill="#0284c7"/>
            <polygon points="470,340 430,320 420,360" fill="#38bdf8"/>
            <polygon points="400,280 380,360 400,420" fill="#f97316"/>
            <polygon points="400,280 420,360 400,420" fill="#ea580c"/>
            <polygon points="380,360 330,420 400,420" fill="#fed7aa"/>
            <polygon points="420,360 470,420 400,420" fill="#fdba74"/>
            <polygon points="400,420 375,470 425,470" fill="#18181b"/>
            <polygon points="375,470 330,520 400,530" fill="#f1f5f9"/>
            <polygon points="425,470 470,520 400,530" fill="#e2e8f0"/>
            <polygon points="400,530 360,590 400,640" fill="#ea580c"/>
            <polygon points="400,530 440,590 400,640" fill="#c2410c"/>
        </svg>`
    },
    {
        id: 'cute-panda',
        name: 'Cute Panda',
        category: 'Animals',
        ratioLabel: '1:1 Square',
        width: 800,
        height: 800,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
            <defs>
                <linearGradient id="bambooBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#86efac"/><stop offset="100%" stop-color="#16a34a"/>
                </linearGradient>
            </defs>
            <rect width="800" height="800" fill="url(#bambooBg)"/>
            <rect x="70" y="0" width="32" height="800" fill="#15803d"/>
            <rect x="690" y="0" width="36" height="800" fill="#15803d"/>
            <circle cx="240" cy="210" r="78" fill="#18181b"/><circle cx="560" cy="210" r="78" fill="#18181b"/>
            <ellipse cx="400" cy="650" rx="180" ry="135" fill="#18181b"/>
            <ellipse cx="400" cy="660" rx="115" ry="95" fill="#ffffff"/>
            <ellipse cx="400" cy="390" rx="210" ry="185" fill="#ffffff"/>
            <ellipse cx="315" cy="375" rx="58" ry="68" transform="rotate(-18 315 375)" fill="#18181b"/>
            <ellipse cx="485" cy="375" rx="58" ry="68" transform="rotate(18 485 375)" fill="#18181b"/>
            <circle cx="322" cy="370" r="20" fill="#ffffff"/><circle cx="478" cy="370" r="20" fill="#ffffff"/>
            <circle cx="326" cy="368" r="10" fill="#0f172a"/><circle cx="474" cy="368" r="10" fill="#0f172a"/>
            <ellipse cx="245" cy="445" rx="34" ry="20" fill="#fda4af" opacity="0.85"/>
            <ellipse cx="555" cy="445" rx="34" ry="20" fill="#fda4af" opacity="0.85"/>
            <ellipse cx="400" cy="435" rx="28" ry="18" fill="#18181b"/>
            <path d="M365,470 Q400,505 435,470" fill="none" stroke="#18181b" stroke-width="10" stroke-linecap="round"/>
        </svg>`
    },
    {
        id: 'ocean-friends',
        name: 'Ocean Friends',
        category: 'Animals',
        ratioLabel: '4:3 Landscape',
        width: 800,
        height: 600,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
            <defs>
                <linearGradient id="oceanSea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0c4a6e"/>
                </linearGradient>
            </defs>
            <rect width="800" height="600" fill="url(#oceanSea)"/>
            <path d="M0,515 Q200,480 420,515 T800,505 L800,600 L0,600 Z" fill="#fde68a"/>
            <path d="M110,540 Q90,460 120,400 Q140,350 115,310" fill="none" stroke="#10b981" stroke-width="22" stroke-linecap="round"/>
            <path d="M685,540 Q710,455 680,390 Q660,340 695,295" fill="none" stroke="#34d399" stroke-width="20" stroke-linecap="round"/>
            <polygon points="240,260 165,215 165,305" fill="#f97316"/>
            <ellipse cx="320" cy="260" rx="95" ry="62" fill="#fb923c"/>
            <rect x="295" y="202" width="24" height="116" rx="10" fill="#ffffff"/>
            <circle cx="372" cy="246" r="14" fill="#ffffff"/><circle cx="375" cy="246" r="7" fill="#0f172a"/>
            <polygon points="590,375 660,335 660,415" fill="#eab308"/>
            <ellipse cx="520" cy="375" rx="82" ry="52" fill="#facc15"/>
            <circle cx="475" cy="362" r="12" fill="#ffffff"/><circle cx="472" cy="362" r="6" fill="#0f172a"/>
            <polygon points="390,520 402,545 430,548 408,565 415,592 390,577 365,592 372,565 350,548 378,545" fill="#f43f5e"/>
        </svg>`
    },
    {
        id: 'rainbow-valley',
        name: 'Rainbow Valley',
        category: 'Nature & Landscapes',
        ratioLabel: '16:9 Widescreen',
        width: 960,
        height: 540,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
            <rect width="960" height="540" fill="#7dd3fc"/>
            <path d="M130,450 A350,350 0 0,1 830,450" fill="none" stroke="#ef4444" stroke-width="26"/>
            <path d="M156,450 A324,324 0 0,1 804,450" fill="none" stroke="#f97316" stroke-width="26"/>
            <path d="M182,450 A298,298 0 0,1 778,450" fill="none" stroke="#facc15" stroke-width="26"/>
            <path d="M208,450 A272,272 0 0,1 752,450" fill="none" stroke="#22c55e" stroke-width="26"/>
            <path d="M234,450 A246,246 0 0,1 726,450" fill="none" stroke="#3b82f6" stroke-width="26"/>
            <path d="M260,450 A220,220 0 0,1 700,450" fill="none" stroke="#a855f7" stroke-width="26"/>
            <circle cx="840" cy="95" r="55" fill="#fde047"/>
            <ellipse cx="260" cy="520" rx="380" ry="150" fill="#4ade80"/>
            <ellipse cx="720" cy="530" rx="390" ry="160" fill="#22c55e"/>
            <rect x="430" y="340" width="110" height="90" rx="6" fill="#fef3c7"/>
            <polygon points="415,345 485,280 555,345" fill="#ef4444"/>
            <rect x="470" y="378" width="32" height="52" rx="4" fill="#92400e"/>
        </svg>`
    },
    {
        id: 'solar-system',
        name: 'Solar System',
        category: 'Space & Universe',
        ratioLabel: '3:4 Portrait',
        width: 600,
        height: 800,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
            <rect width="600" height="800" fill="#090d24"/>
            <circle cx="300" cy="400" r="145" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="6 6"/>
            <circle cx="300" cy="400" r="225" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="6 6"/>
            <circle cx="300" cy="400" r="295" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="6 6"/>
            <circle cx="300" cy="400" r="78" fill="#f59e0b"/><circle cx="300" cy="400" r="62" fill="#fde047"/>
            <circle cx="415" cy="210" r="36" fill="#2563eb"/>
            <circle cx="165" cy="340" r="26" fill="#ef4444"/>
            <ellipse cx="430" cy="610" rx="88" ry="22" transform="rotate(-22 430 610)" fill="none" stroke="#fde68a" stroke-width="12"/>
            <circle cx="430" cy="610" r="46" fill="#d97706"/>
        </svg>`
    },
    {
        id: 'alpine-cabin',
        name: 'Alpine Lake Cabin',
        category: 'Nature & Landscapes',
        ratioLabel: '16:9 Widescreen',
        width: 960,
        height: 540,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
            <defs>
                <linearGradient id="alpSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#e0f2fe"/>
                </linearGradient>
                <linearGradient id="alpLake" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0369a1"/>
                </linearGradient>
            </defs>
            <rect width="960" height="360" fill="url(#alpSky)"/>
            <circle cx="770" cy="95" r="48" fill="#fef08a"/>
            <polygon points="80,360 290,115 510,360" fill="#64748b"/>
            <polygon points="290,115 358,195 310,185 290,210 260,185 225,195" fill="#f8fafc"/>
            <polygon points="390,360 630,90 880,360" fill="#475569"/>
            <polygon points="630,90 710,178 660,168 630,196 592,168 552,178" fill="#ffffff"/>
            <rect y="360" width="960" height="180" fill="url(#alpLake)"/>
            <path d="M0,360 Q220,320 460,365 L0,430 Z" fill="#15803d"/>
            <polygon points="105,365 140,260 175,365" fill="#166534"/>
            <polygon points="165,375 205,245 245,375" fill="#14532d"/>
            <rect x="260" y="295" width="115" height="75" rx="4" fill="#92400e"/>
            <polygon points="245,300 318,240 390,300" fill="#b45309"/>
            <rect x="285" y="320" width="32" height="30" rx="3" fill="#fef08a"/>
            <rect x="330" y="325" width="26" height="45" rx="3" fill="#451a03"/>
        </svg>`
    },
    {
        id: 'cherry-blossom',
        name: 'Spring Blossoms',
        category: 'Flowers & Aesthetic',
        ratioLabel: '3:4 Portrait',
        width: 600,
        height: 800,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
            <defs>
                <linearGradient id="sakuraSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#fdf2f8"/><stop offset="100%" stop-color="#bae6fd"/>
                </linearGradient>
            </defs>
            <rect width="600" height="800" fill="url(#sakuraSky)"/>
            <circle cx="465" cy="145" r="70" fill="#fde047" opacity="0.88"/>
            <ellipse cx="300" cy="760" rx="420" ry="150" fill="#4ade80"/>
            <path d="M90,800 Q150,480 280,260" stroke="#78350f" stroke-width="28" fill="none" stroke-linecap="round"/>
            <path d="M195,430 Q340,350 470,310" stroke="#78350f" stroke-width="18" fill="none" stroke-linecap="round"/>
            <circle cx="280" cy="240" r="88" fill="#f9a8d4" opacity="0.92"/>
            <circle cx="195" cy="285" r="76" fill="#f472b6" opacity="0.9"/>
            <circle cx="370" cy="275" r="82" fill="#fbcfe8" opacity="0.95"/>
            <circle cx="465" cy="310" r="68" fill="#f9a8d4" opacity="0.92"/>
            <circle cx="250" cy="180" r="62" fill="#fbcfe8" opacity="0.95"/>
            <circle cx="160" cy="540" r="8" fill="#f472b6"/><circle cx="420" cy="590" r="9" fill="#f9a8d4"/>
            <circle cx="340" cy="480" r="7" fill="#fbcfe8"/><circle cx="240" cy="640" r="8" fill="#f472b6"/>
        </svg>`
    },
    {
        id: 'golden-lighthouse',
        name: 'Coastal Lighthouse',
        category: 'World Wonders',
        ratioLabel: '4:3 Landscape',
        width: 800,
        height: 600,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
            <defs>
                <linearGradient id="coastSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0ea5e9"/><stop offset="70%" stop-color="#fed7aa"/>
                </linearGradient>
            </defs>
            <rect width="800" height="430" fill="url(#coastSky)"/>
            <rect y="430" width="800" height="170" fill="#0369a1"/>
            <circle cx="180" cy="280" r="68" fill="#fb923c" opacity="0.9"/>
            <polygon points="440,600 540,420 800,420 800,600" fill="#334155"/>
            <polygon points="555,420 580,175 635,175 660,420" fill="#f8fafc"/>
            <polygon points="565,330 650,330 644,275 571,275" fill="#ef4444"/>
            <polygon points="574,235 641,235 636,195 579,195" fill="#ef4444"/>
            <rect x="576" y="135" width="63" height="40" rx="4" fill="#fef08a"/>
            <polygon points="566,138 608,95 649,138" fill="#dc2626"/>
            <polygon points="576,155 120,70 120,230" fill="#fef08a" opacity="0.32"/>
        </svg>`
    },
    {
        id: 'desert-dunes',
        name: 'Golden Desert Dunes',
        category: 'Nature & Landscapes',
        ratioLabel: '1:1 Square',
        width: 800,
        height: 800,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
            <defs>
                <linearGradient id="desSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#fde68a"/>
                </linearGradient>
            </defs>
            <rect width="800" height="800" fill="url(#desSky)"/>
            <circle cx="400" cy="280" r="105" fill="#fffbeb"/>
            <path d="M0,470 Q240,370 500,470 T800,450 L800,800 L0,800 Z" fill="#f59e0b"/>
            <path d="M0,560 Q280,460 560,570 T800,540 L800,800 L0,800 Z" fill="#d97706"/>
            <path d="M0,670 Q250,590 540,680 T800,660 L800,800 L0,800 Z" fill="#b45309"/>
        </svg>`
    }
];

export function svgToDataUrl(svgString) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

export function getRatioLabel(width, height) {
    const ratio = width / height;
    if (Math.abs(ratio - 16 / 9) < 0.08) return '16:9 Widescreen';
    if (Math.abs(ratio - 9 / 16) < 0.08) return '9:16 Portrait';
    if (Math.abs(ratio - 4 / 3) < 0.08) return '4:3 Landscape';
    if (Math.abs(ratio - 3 / 4) < 0.08) return '3:4 Portrait';
    if (Math.abs(ratio - 1) < 0.08) return '1:1 Square';
    return `${width}:${height} (${ratio > 1 ? 'Landscape' : 'Portrait'})`;
}

export function parseImageLinks(text) {
    const lines = text.split(/\r?\n/);
    const items = [];
    let currentCategory = 'Collection';

    const formatCategory = (raw) => raw
        .trim()
        .replace(/\s+/g, ' ')
        .split(' ')
        .map(w => (/^3d$/i.test(w) ? '3D' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join(' ');

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        if (/^[\/#*]/.test(line)) {
            const stripped = line.replace(/^[\/#*\-_=]+/, '').trim();
            if (stripped.length > 0) currentCategory = formatCategory(stripped);
            continue;
        }
        const urlMatch = line.match(/(https?:\/\/[^\s"'<>]+)/i);
        if (urlMatch) {
            items.push({
                src: urlMatch[1],
                title: currentCategory,
                category: currentCategory
            });
        }
    }
    return items;
}
