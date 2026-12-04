import fs from 'fs';
import { defaultData } from '../server/defaultData.js';

const avatars = [
  { num: '01', bg1: '#0c4a6e', bg2: '#0f172a', halo: '#0284c7', tie: '#0284c7', hijab: false, glasses: true },
  { num: '02', bg1: '#831843', bg2: '#0f172a', halo: '#ec4899', tie: '#ec4899', hijab: true, hijabColor: '#be185d' },
  { num: '03', bg1: '#064e3b', bg2: '#0f172a', halo: '#10b981', tie: '#10b981', hijab: false, glasses: false },
  { num: '04', bg1: '#78350f', bg2: '#0f172a', halo: '#f59e0b', tie: '#f59e0b', hijab: true, hijabColor: '#b45309' },
  { num: '05', bg1: '#4c1d95', bg2: '#0f172a', halo: '#8b5cf6', tie: '#8b5cf6', hijab: false, glasses: true },
  { num: '06', bg1: '#164e63', bg2: '#0f172a', halo: '#06b6d4', tie: '#06b6d4', hijab: false, ponytail: true }
];

avatars.forEach((a, idx) => {
  const hairOrHijab = a.hijab
    ? `<ellipse cx="200" cy="192" rx="68" ry="78" fill="${a.hijabColor}" />
       <path d="M134 225 C128 300 155 340 200 340 C245 340 272 300 266 225 Z" fill="${a.hijabColor}" />`
    : `<path d="M142 195 C140 130 170 120 200 120 C235 120 262 135 258 190 C250 160 230 145 200 145 C165 145 150 165 142 195 Z" fill="#1e1b4b" />`;
  const ponytail = a.ponytail ? `<ellipse cx="260" cy="210" rx="16" ry="34" fill="#1e1b4b" />` : '';
  const glasses = a.glasses ? `<rect x="160" y="185" width="30" height="22" rx="5" fill="none" stroke="#38bdf8" stroke-width="3"/>
    <rect x="210" y="185" width="30" height="22" rx="5" fill="none" stroke="#38bdf8" stroke-width="3"/>
    <line x1="190" y1="195" x2="210" y2="195" stroke="#38bdf8" stroke-width="3"/>` : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${a.bg1}" />
      <stop offset="100%" stop-color="${a.bg2}" />
    </linearGradient>
    <linearGradient id="badge" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>
  </defs>
  <rect width="400" height="480" fill="url(#bg)" rx="20"/>
  <circle cx="200" cy="180" r="140" fill="${a.halo}" opacity="0.18"/>
  <path d="M90 480 L110 330 C120 280 280 280 290 330 L310 480 Z" fill="#1e293b" />
  <polygon points="175,295 225,295 210,380 190,380" fill="#ffffff" />
  <polygon points="193,310 207,310 203,420 197,420" fill="${a.tie}" />
  <path d="M140 330 L185 410 L165 480 L105 480 Z" fill="#0f172a" />
  <path d="M260 330 L215 410 L235 480 L295 480 Z" fill="#0f172a" />
  <circle cx="150" cy="360" r="8" fill="url(#badge)" stroke="#ffffff" stroke-width="1.5" />
  <rect x="180" y="240" width="40" height="60" rx="6" fill="#fed7aa" />
  ${ponytail}
  ${a.hijab ? hairOrHijab : ''}
  <ellipse cx="200" cy="200" rx="55" ry="68" fill="#fed7aa" />
  ${!a.hijab ? hairOrHijab : ''}
  ${glasses}
  <circle cx="175" cy="196" r="4" fill="#0f172a" />
  <circle cx="225" cy="196" r="4" fill="#0f172a" />
  <circle cx="177" cy="194" r="1.5" fill="#ffffff" />
  <circle cx="227" cy="194" r="1.5" fill="#ffffff" />
  <path d="M162 178 Q175 174 188 178" stroke="#1e1b4b" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M212 178 Q225 174 238 178" stroke="#1e1b4b" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M188 232 Q200 242 212 232" stroke="#b45309" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <g transform="translate(24, 24)">
    <circle cx="36" cy="36" r="32" fill="url(#badge)" stroke="#ffffff" stroke-width="3"/>
    <text x="36" y="45" font-family="sans-serif" font-size="26" font-weight="900" fill="#ffffff" text-anchor="middle">${a.num}</text>
  </g>
  <rect x="30" y="430" width="340" height="34" rx="17" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(56, 189, 248, 0.5)" stroke-width="1.5"/>
  <text x="200" y="452" font-family="sans-serif" font-size="13" font-weight="700" fill="#f8fafc" text-anchor="middle" letter-spacing="1">CALON KETUA MPK NO. ${a.num}</text>
</svg>`;
  fs.writeFileSync(`public/assets/images/mpk-${idx + 1}.svg`, svg, 'utf8');
});

const db = JSON.parse(fs.readFileSync('server/data.json', 'utf8'));
db.mpkCandidates = defaultData.mpkCandidates;
fs.writeFileSync('server/data.json', JSON.stringify(db, null, 2), 'utf8');
console.log('Created 6 MPK SVGs and updated data.json mpkCandidates:', db.mpkCandidates.length);
