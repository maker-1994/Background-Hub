export interface OrnamentDefinition {
  id: string;
  name: string;
  category: 'Cahaya & Partikel' | 'Geometris & Modern' | 'Floral & Alam' | 'Mewah & Klasik' | 'Kultural & Religi';
  defaultColor: string;
  defaultSizePct: { w: number; h: number };
}

export const ORNAMENT_LIBRARY: OrnamentDefinition[] = [
  { id: 'partikel-cahaya', name: 'Partikel cahaya', category: 'Cahaya & Partikel', defaultColor: '#93c5fd', defaultSizePct: { w: 28, h: 28 } },
  { id: 'bintang-berkilau', name: 'Bintang berkilau', category: 'Cahaya & Partikel', defaultColor: '#fde047', defaultSizePct: { w: 18, h: 18 } },
  { id: 'glitter', name: 'Glitter', category: 'Cahaya & Partikel', defaultColor: '#f5d0fe', defaultSizePct: { w: 24, h: 24 } },
  { id: 'confetti', name: 'Confetti', category: 'Cahaya & Partikel', defaultColor: '#38bdf8', defaultSizePct: { w: 28, h: 28 } },
  { id: 'garis-neon', name: 'Garis neon', category: 'Geometris & Modern', defaultColor: '#6366f1', defaultSizePct: { w: 42, h: 10 } },
  { id: 'lingkaran-geometris', name: 'Lingkaran geometris', category: 'Geometris & Modern', defaultColor: '#818cf8', defaultSizePct: { w: 24, h: 24 } },
  { id: 'gelombang-abstrak', name: 'Gelombang abstrak', category: 'Geometris & Modern', defaultColor: '#60a5fa', defaultSizePct: { w: 50, h: 22 } },
  { id: 'ornamen-floral', name: 'Ornamen floral', category: 'Floral & Alam', defaultColor: '#f9a8d4', defaultSizePct: { w: 22, h: 22 } },
  { id: 'ornamen-daun', name: 'Ornamen daun', category: 'Floral & Alam', defaultColor: '#6ee7b7', defaultSizePct: { w: 20, h: 24 } },
  { id: 'ornamen-emas', name: 'Ornamen emas', category: 'Mewah & Klasik', defaultColor: '#f59e0b', defaultSizePct: { w: 26, h: 26 } },
  { id: 'ornamen-silver', name: 'Ornamen silver', category: 'Mewah & Klasik', defaultColor: '#cbd5e1', defaultSizePct: { w: 26, h: 26 } },
  { id: 'ornamen-kristal', name: 'Ornamen kristal', category: 'Mewah & Klasik', defaultColor: '#bae6fd', defaultSizePct: { w: 22, h: 26 } },
  { id: 'efek-cahaya', name: 'Efek cahaya', category: 'Cahaya & Partikel', defaultColor: '#e0e7ff', defaultSizePct: { w: 36, h: 36 } },
  { id: 'efek-laser', name: 'Efek laser', category: 'Geometris & Modern', defaultColor: '#3b82f6', defaultSizePct: { w: 45, h: 25 } },
  { id: 'efek-smoke', name: 'Efek smoke', category: 'Cahaya & Partikel', defaultColor: '#94a3b8', defaultSizePct: { w: 44, h: 28 } },
  { id: 'efek-bokeh', name: 'Efek bokeh', category: 'Cahaya & Partikel', defaultColor: '#a5b4fc', defaultSizePct: { w: 32, h: 32 } },
  { id: 'ornamen-futuristik', name: 'Ornamen futuristik', category: 'Geometris & Modern', defaultColor: '#38bdf8', defaultSizePct: { w: 30, h: 30 } },
  { id: 'ornamen-islami', name: 'Ornamen islami', category: 'Kultural & Religi', defaultColor: '#fbbf24', defaultSizePct: { w: 24, h: 24 } },
  { id: 'ornamen-tradisional', name: 'Ornamen tradisional', category: 'Kultural & Religi', defaultColor: '#d97706', defaultSizePct: { w: 26, h: 26 } },
];

export function getOrnamentSvgInnerMarkup(ornamentId: string, color: string): string {
  switch (ornamentId) {
    case 'partikel-cahaya':
      return `
        <circle cx="30" cy="40" r="3" fill="${color}" opacity="0.9"/>
        <circle cx="70" cy="25" r="4.5" fill="${color}" opacity="0.7"/>
        <circle cx="110" cy="55" r="2.5" fill="${color}" opacity="0.85"/>
        <circle cx="145" cy="30" r="5" fill="${color}" opacity="0.5"/>
        <circle cx="55" cy="85" r="3.5" fill="${color}" opacity="0.75"/>
        <circle cx="100" cy="110" r="6" fill="${color}" opacity="0.4"/>
        <circle cx="155" cy="95" r="3" fill="${color}" opacity="0.9"/>
        <circle cx="85" cy="60" r="18" fill="${color}" opacity="0.12"/>
        <circle cx="135" cy="70" r="14" fill="${color}" opacity="0.1"/>
      `;
    case 'bintang-berkilau':
      return `
        <path d="M100 12 L114 78 L180 92 L114 106 L100 172 L86 106 L20 92 L86 78 Z" fill="${color}" opacity="0.92"/>
        <path d="M155 25 L160 45 L180 50 L160 55 L155 75 L150 55 L130 50 L150 45 Z" fill="${color}" opacity="0.65"/>
        <circle cx="42" cy="42" r="4" fill="${color}" opacity="0.7"/>
      `;
    case 'glitter':
      return `
        <path d="M40 30 L44 42 L56 46 L44 50 L40 62 L36 50 L24 46 L36 42 Z" fill="${color}" opacity="0.95"/>
        <path d="M120 40 L126 56 L142 62 L126 68 L120 84 L114 68 L98 62 L114 56 Z" fill="${color}" opacity="0.8"/>
        <path d="M75 110 L80 122 L92 127 L80 132 L75 144 L70 132 L58 127 L70 122 Z" fill="${color}" opacity="0.9"/>
        <circle cx="155" cy="115" r="3" fill="${color}" opacity="0.75"/>
        <circle cx="30" cy="135" r="2.5" fill="${color}" opacity="0.6"/>
        <circle cx="92" cy="28" r="2.5" fill="${color}" opacity="0.85"/>
        <circle cx="150" cy="30" r="2" fill="${color}" opacity="0.7"/>
      `;
    case 'confetti':
      return `
        <rect x="25" y="30" width="16" height="7" rx="2" transform="rotate(28 33 33)" fill="${color}"/>
        <rect x="90" y="22" width="18" height="7" rx="2" transform="rotate(-18 99 25)" fill="#fbbf24"/>
        <rect x="145" y="45" width="14" height="7" rx="2" transform="rotate(48 152 48)" fill="#f472b6"/>
        <circle cx="62" cy="76" r="5" fill="#a78bfa"/>
        <rect x="112" y="88" width="18" height="7" rx="2" transform="rotate(-35 121 91)" fill="${color}"/>
        <rect x="38" y="130" width="16" height="7" rx="2" transform="rotate(15 46 133)" fill="#34d399"/>
        <circle cx="156" cy="135" r="5" fill="#fbbf24"/>
        <path d="M78 145 Q90 132 102 145" stroke="${color}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      `;
    case 'garis-neon':
      return `
        <line x1="10" y1="70" x2="190" y2="70" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
        <line x1="25" y1="90" x2="175" y2="90" stroke="${color}" stroke-width="2" opacity="0.55" stroke-linecap="round"/>
        <line x1="40" y1="110" x2="160" y2="110" stroke="${color}" stroke-width="1.5" opacity="0.35" stroke-linecap="round"/>
      `;
    case 'lingkaran-geometris':
      return `
        <circle cx="100" cy="100" r="82" stroke="${color}" stroke-width="2.5" fill="none" opacity="0.85"/>
        <circle cx="100" cy="100" r="64" stroke="${color}" stroke-width="1.5" stroke-dasharray="8 6" fill="none" opacity="0.65"/>
        <circle cx="100" cy="100" r="44" stroke="${color}" stroke-width="2" fill="none" opacity="0.5"/>
        <circle cx="100" cy="18" r="5" fill="${color}"/>
        <circle cx="100" cy="182" r="5" fill="${color}"/>
      `;
    case 'gelombang-abstrak':
      return `
        <path d="M10 90 Q55 30 100 90 T190 90" stroke="${color}" stroke-width="4" fill="none" opacity="0.9"/>
        <path d="M10 112 Q55 52 100 112 T190 112" stroke="${color}" stroke-width="2.5" fill="none" opacity="0.55"/>
        <path d="M10 134 Q55 74 100 134 T190 134" stroke="${color}" stroke-width="1.5" fill="none" opacity="0.3"/>
      `;
    case 'ornamen-floral':
      return `
        <g transform="translate(100,100)">
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5"/>
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(60)"/>
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(120)"/>
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(180)"/>
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(240)"/>
          <ellipse cx="0" cy="-38" rx="16" ry="34" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(300)"/>
          <circle cx="0" cy="0" r="12" fill="${color}" opacity="0.85"/>
        </g>
      `;
    case 'ornamen-daun':
      return `
        <path d="M100 175 C100 120 100 65 100 25" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M100 135 C70 130 50 105 55 85 C75 90 95 110 100 135 Z" fill="${color}" opacity="0.75"/>
        <path d="M100 115 C130 110 150 85 145 65 C125 70 105 90 100 115 Z" fill="${color}" opacity="0.75"/>
        <path d="M100 85 C72 78 56 56 62 38 C80 44 96 62 100 85 Z" fill="${color}" opacity="0.6"/>
        <path d="M100 68 C126 60 142 42 136 24 C118 30 104 46 100 68 Z" fill="${color}" opacity="0.6"/>
      `;
    case 'ornamen-emas':
      return `
        <path d="M20 20 L85 20 L85 32 L32 32 L32 85 L20 85 Z" fill="${color}"/>
        <path d="M44 44 L110 44 L110 50 L50 50 L50 110 L44 110 Z" fill="${color}" opacity="0.6"/>
        <circle cx="26" cy="26" r="5" fill="#fef3c7"/>
        <path d="M115 20 L180 20 L180 85 L168 85 L168 32 L115 32 Z" fill="${color}"/>
        <path d="M20 115 L32 115 L32 168 L85 168 L85 180 L20 180 Z" fill="${color}"/>
        <path d="M168 115 L180 115 L180 180 L115 180 L115 168 L168 168 Z" fill="${color}"/>
      `;
    case 'ornamen-silver':
      return `
        <rect x="20" y="20" width="160" height="160" rx="8" stroke="${color}" stroke-width="3" fill="none"/>
        <rect x="34" y="34" width="132" height="132" rx="4" stroke="${color}" stroke-width="1.5" stroke-dasharray="6 4" fill="none" opacity="0.7"/>
        <polygon points="100,12 110,28 90,28" fill="${color}"/>
        <polygon points="100,188 110,172 90,172" fill="${color}"/>
      `;
    case 'ornamen-kristal':
      return `
        <polygon points="100,14 162,72 138,176 62,176 38,72" stroke="${color}" stroke-width="2.5" fill="${color}" fill-opacity="0.14"/>
        <polyline points="38,72 100,98 162,72" stroke="${color}" stroke-width="2" fill="none"/>
        <line x1="100" y1="14" x2="100" y2="176" stroke="${color}" stroke-width="1.8" opacity="0.7"/>
        <line x1="100" y1="98" x2="62" y2="176" stroke="${color}" stroke-width="1.5" opacity="0.6"/>
        <line x1="100" y1="98" x2="138" y2="176" stroke="${color}" stroke-width="1.5" opacity="0.6"/>
      `;
    case 'efek-cahaya':
      return `
        <circle cx="100" cy="100" r="78" fill="${color}" opacity="0.12"/>
        <circle cx="100" cy="100" r="52" fill="${color}" opacity="0.18"/>
        <circle cx="100" cy="100" r="24" fill="${color}" opacity="0.35"/>
        <line x1="10" y1="100" x2="190" y2="100" stroke="${color}" stroke-width="2" opacity="0.5"/>
        <line x1="100" y1="10" x2="100" y2="190" stroke="${color}" stroke-width="2" opacity="0.5"/>
      `;
    case 'efek-laser':
      return `
        <line x1="10" y1="180" x2="95" y2="15" stroke="${color}" stroke-width="3.5" opacity="0.9"/>
        <line x1="40" y1="180" x2="135" y2="15" stroke="${color}" stroke-width="2" opacity="0.6"/>
        <line x1="190" y1="180" x2="105" y2="15" stroke="${color}" stroke-width="3.5" opacity="0.9"/>
        <line x1="160" y1="180" x2="65" y2="15" stroke="${color}" stroke-width="2" opacity="0.6"/>
      `;
    case 'efek-smoke':
      return `
        <path d="M20 140 C40 90, 90 120, 110 80 C130 40, 175 75, 185 45" stroke="${color}" stroke-width="22" stroke-linecap="round" fill="none" opacity="0.18"/>
        <path d="M15 160 C55 120, 95 145, 130 105 C155 75, 180 95, 190 70" stroke="${color}" stroke-width="14" stroke-linecap="round" fill="none" opacity="0.24"/>
      `;
    case 'efek-bokeh':
      return `
        <circle cx="52" cy="60" r="28" fill="${color}" opacity="0.22" stroke="${color}" stroke-width="1.5" stroke-opacity="0.4"/>
        <circle cx="128" cy="52" r="20" fill="${color}" opacity="0.18" stroke="${color}" stroke-width="1.5" stroke-opacity="0.35"/>
        <circle cx="96" cy="116" r="36" fill="${color}" opacity="0.16" stroke="${color}" stroke-width="1.5" stroke-opacity="0.3"/>
        <circle cx="152" cy="134" r="18" fill="${color}" opacity="0.26"/>
        <circle cx="44" cy="144" r="14" fill="${color}" opacity="0.28"/>
      `;
    case 'ornamen-futuristik':
      return `
        <polygon points="100,18 172,58 172,142 100,182 28,142 28,58" stroke="${color}" stroke-width="2.5" fill="none"/>
        <polygon points="100,38 154,68 154,132 100,162 46,132 46,68" stroke="${color}" stroke-width="1.5" stroke-dasharray="10 5" fill="none" opacity="0.75"/>
        <line x1="28" y1="100" x2="64" y2="100" stroke="${color}" stroke-width="2"/>
        <line x1="136" y1="100" x2="172" y2="100" stroke="${color}" stroke-width="2"/>
        <circle cx="100" cy="100" r="14" stroke="${color}" stroke-width="2" fill="none"/>
      `;
    case 'ornamen-islami':
      return `
        <g transform="translate(100,100)">
          <rect x="-56" y="-56" width="112" height="112" stroke="${color}" stroke-width="2.5" fill="none"/>
          <rect x="-56" y="-56" width="112" height="112" stroke="${color}" stroke-width="2.5" fill="none" transform="rotate(45)"/>
          <circle cx="0" cy="0" r="38" stroke="${color}" stroke-width="2" fill="none" opacity="0.8"/>
          <circle cx="0" cy="0" r="14" stroke="${color}" stroke-width="2" fill="${color}" fill-opacity="0.2"/>
        </g>
      `;
    case 'ornamen-tradisional':
    default:
      return `
        <g transform="translate(100,100)">
          <path d="M0,-82 C26,-62 26,-26 0,0 C-26,-26 -26,-62 0,-82 Z" stroke="${color}" stroke-width="2.5" fill="${color}" fill-opacity="0.16"/>
          <path d="M0,82 C26,62 26,26 0,0 C-26,26 -26,62 0,82 Z" stroke="${color}" stroke-width="2.5" fill="${color}" fill-opacity="0.16"/>
          <path d="M-82,0 C-62,-26 -26,-26 0,0 C-26,26 -62,26 -82,0 Z" stroke="${color}" stroke-width="2.5" fill="${color}" fill-opacity="0.16"/>
          <path d="M82,0 C62,-26 26,-26 0,0 C26,26 62,26 82,0 Z" stroke="${color}" stroke-width="2.5" fill="${color}" fill-opacity="0.16"/>
          <circle cx="0" cy="0" r="16" stroke="${color}" stroke-width="2.5" fill="none"/>
        </g>
      `;
  }
}

export function buildOrnamentSvgDataUrl(ornamentId: string, color: string): string {
  const inner = getOrnamentSvgInnerMarkup(ornamentId, color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${inner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
