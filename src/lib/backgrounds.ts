import morningMist from '../assets/images/impasto_morning_mist_1797726281827.jpg';
import sageMeadow from '../assets/images/impasto_sage_meadow_1797726283010.jpg';
import mintSilk from '../assets/images/impasto_mint_silk_1797726284917.jpg';

export interface BackgroundVariant {
  id: string;
  nameEn: string;
  nameAr: string;
  url: string;
  kind: 'image' | 'procedural';
}

function encodeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildImpastoSvg(opts: {
  base1: string;
  base2: string;
  strokeA: string;
  strokeB: string;
  strokeC: string;
  seed: number;
  freqX: string;
  freqY: string;
}): string {
  const { base1, base2, strokeA, strokeB, strokeC, seed, freqX, freqY } = opts;
  return encodeSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${base1}"/>
      <stop offset="100%" stop-color="${base2}"/>
    </linearGradient>
    <filter id="impasto" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="${freqX} ${freqY}" numOctaves="4" seed="${seed}" result="noise"/>
      <feDiffuseLighting in="noise" lighting-color="#ffffff" surfaceScale="5" diffuseConstant="1.05" result="diffuse">
        <feDistantLight azimuth="135" elevation="52"/>
      </feDiffuseLighting>
      <feSpecularLighting in="noise" surfaceScale="4" specularConstant="0.28" specularExponent="20" lighting-color="#ffffff" result="spec">
        <feDistantLight azimuth="135" elevation="58"/>
      </feSpecularLighting>
      <feBlend in="SourceGraphic" in2="diffuse" mode="multiply" result="shaded"/>
      <feComposite in="spec" in2="shaded" operator="arithmetic" k1="0" k2="0.45" k3="0.92" k4="0"/>
    </filter>
    <filter id="softBlur">
      <feGaussianBlur stdDeviation="2"/>
    </filter>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <g filter="url(#impasto)">
    <path d="M-80,140 C260,80 540,220 920,130 C1220,60 1440,150 1680,110 L1680,310 C1380,350 1120,240 820,310 C480,385 190,260 -80,320 Z" fill="${strokeA}" opacity="0.72"/>
    <path d="M-60,340 C300,260 660,410 1020,300 C1300,220 1490,320 1680,280 L1680,520 C1360,570 1080,430 740,515 C420,590 160,455 -60,535 Z" fill="${strokeB}" opacity="0.68"/>
    <path d="M-100,560 C240,480 610,630 980,540 C1290,465 1470,570 1680,520 L1680,940 L-100,940 Z" fill="${strokeC}" opacity="0.62"/>
    <path d="M80,40 C420,20 710,120 1040,55 C1280,12 1460,65 1620,30 L1620,170 C1340,210 1080,135 760,185 C460,235 220,160 80,185 Z" fill="${base1}" opacity="0.58" filter="url(#softBlur)"/>
    <path d="M-40,700 C320,630 620,760 980,690 C1260,635 1460,720 1660,680 L1660,820 C1340,860 1040,780 680,835 C340,885 140,780 -40,820 Z" fill="${strokeA}" opacity="0.5"/>
  </g>
</svg>`);
}

export const BUNDLED_BACKGROUNDS: BackgroundVariant[] = [
  {
    id: 'morning-mist',
    nameEn: 'Morning Mist',
    nameAr: 'ضباب الصباح',
    url: morningMist,
    kind: 'image',
  },
  {
    id: 'sage-meadow',
    nameEn: 'Sage Meadow',
    nameAr: 'مرج المريمية',
    url: sageMeadow,
    kind: 'image',
  },
  {
    id: 'mint-silk',
    nameEn: 'Mint Silk',
    nameAr: 'حرير النعناع',
    url: mintSilk,
    kind: 'image',
  },
  {
    id: 'linen-breeze',
    nameEn: 'Linen Breeze',
    nameAr: 'نسيم الكتان',
    url: buildImpastoSvg({
      base1: '#f7f8f4',
      base2: '#e9f3ee',
      strokeA: '#dcece4',
      strokeB: '#e8eee9',
      strokeC: '#cfe2d8',
      seed: 11,
      freqX: '0.008',
      freqY: '0.035',
    }),
    kind: 'procedural',
  },
  {
    id: 'eucalyptus-ridge',
    nameEn: 'Eucalyptus Ridge',
    nameAr: 'حافة الكافور',
    url: buildImpastoSvg({
      base1: '#eef5f0',
      base2: '#d0e6da',
      strokeA: '#b9d6c6',
      strokeB: '#e3f0e8',
      strokeC: '#9db8a3',
      seed: 29,
      freqX: '0.011',
      freqY: '0.028',
    }),
    kind: 'procedural',
  },
  {
    id: 'quiet-horizon',
    nameEn: 'Quiet Horizon',
    nameAr: 'أفق هادئ',
    url: buildImpastoSvg({
      base1: '#f7f8f4',
      base2: '#cbe5d8',
      strokeA: '#d7ebe2',
      strokeB: '#bdd8ca',
      strokeC: '#9eb7a6',
      seed: 43,
      freqX: '0.006',
      freqY: '0.042',
    }),
    kind: 'procedural',
  },
];

export function getBackgroundById(id: string): BackgroundVariant {
  return BUNDLED_BACKGROUNDS.find((b) => b.id === id) ?? BUNDLED_BACKGROUNDS[0];
}
