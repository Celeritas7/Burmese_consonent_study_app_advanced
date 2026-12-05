import { burmese } from '../data/burmese.js';

/* ── Single consonants ── */
const CM = {};
burmese.consonants.forEach(({ char, devanagari }) => {
  if (char.length === 1) CM[char] = devanagari;
});
// Independent vowel letters not in consonants array
CM['\u1025'] = 'उ'; // ဥ
CM['\u1027'] = 'इ'; // ဧ
CM['\u1029'] = 'ओ'; // ဩ

/* ── Conjuncts: explicit, then auto C+M ── */
const CC = {};
if (burmese.conjuncts) {
  burmese.conjuncts.forEach(conj => {
    conj.variants.forEach(v => { CC[v.char] = conj.devanagari; });
  });
}
burmese.consonants.forEach(({ char, devanagari }) => {
  if (char.length >= 2 && char.charCodeAt(1) >= 0x103B && char.charCodeAt(1) <= 0x103E) {
    if (!CC[char]) CC[char] = devanagari;
  }
});
const baseCons = burmese.consonants.filter(c => c.char.length === 1);
burmese.medials.forEach(m => {
  baseCons.forEach(c => {
    const combo = c.char + m.char;
    if (!CC[combo]) CC[combo] = c.devanagari + m.devanagari;
  });
});

/* ── Fallback maps ── */
const VOWEL_FB = {};
burmese.vowels.forEach(({ char, devanagari }) => { VOWEL_FB[char] = devanagari; });
const FINAL_FB = {};
burmese.finals.forEach(({ char, devanagari }) => { FINAL_FB[char] = devanagari; });
const MARKER_FB = {};
burmese.markers.forEach(({ char, devanagari }) => { MARKER_FB[char] = devanagari; });

/* ── Known vowel combination map ── */
const VM = {
  "":"1","ာ":"ा","ား":"ाः","ိ":"ि","ီ":"ी","ီး":"ीः",
  "ု":"ु","ူ":"ू","ူး":"ूः","ို":"ो","ို့":"ो·","ိုး":"ोः",
  "ေ":"े","ေ့":"े·","ေး":"ेः","ော":"ौ","ော့":"ौ·","ော်":"ौ",
  "ဲ":"ै","ဲ့":"ै·","ံ":"ं","ံ့":"ं·",
  "င်":"ိন","င့်":"ိန·","င်း":"ိনః",
  "န်":"न्","န့်":"न्·","န်း":"न्ः",
  "မ်":"म्","မ့်":"म्·","မ်း":"म्ः",
  "ည်":"ञ्","ည့်":"ञ्·","ည်း":"ञ्ः",
  "ယ်":"य्","ယ့်":"य्·",
  "ိန်":"ेन्","ိန့်":"ेन्·","ိန်း":"ेन्ः",
  "ိမ်":"ेम्","ိမ့်":"ेम्·","ိမ်း":"ेम्ः",
  "ိုင်":"ाइन","ိုင့်":"ाइन·","ိုင်း":"ाइनः","ိုက်":"ाइ",
  "ောင်":"ौं","ောင့်":"ौं·","ောင်း":"ौंः","ောက်":"ौक्",
  "ုန်":"ोन्","ုန့်":"ोन्·","ုန်း":"ोन्ः",
  "ုံ":"ों","ုံ့":"ों·","ုံး":"ोंः","ုဏ်":"ोण्",
  "ွန်":"ुन्","ွန့်":"ुन्·","ွန်း":"ुन्ः",
  "ွမ်":"ुम्","ွံ":"ुं","ွတ်":"ुत्","ွပ်":"ुप्",
  "တ်":"त्","ပ်":"प्","ဒ်":"द्",
  "ာတ်":"ात्","ာသ်":"ास्","ိတ်":"ित्","ိပ်":"िप्",
  "ုတ်":"ोत्","ုပ်":"ोप्",
  "က်":"क्","စ်":"च्","ေတ်":"ेत्","ဏ်":"ण्","ြက်":"क्"
};

function decomposeVowel(vp) {
  if (!vp) return '';
  let result = '', i = 0;
  while (i < vp.length) {
    let matched = false;
    for (let len = Math.min(3, vp.length - i); len >= 1; len--) {
      const sub = vp.slice(i, i + len);
      const dev = FINAL_FB[sub] || VOWEL_FB[sub] || MARKER_FB[sub];
      if (dev) { result += dev; i += len; matched = true; break; }
    }
    if (!matched) { result += '·'; i++; }
  }
  return result;
}

/* ── Word-level overrides ── */
const OVR = {
  "တိရစ္ဆာန်များ": "तिरस्सान्म्राः",
  "ခန္ဓာကိုယ်": "खन्धाकोय्"
};

/* ── Internal helpers ── */
function isMM(c) { const x = c.charCodeAt(0); return x >= 0x1000 && x <= 0x109f; }

function ce(w, s) {
  let i = s + 1;
  while (i < w.length) {
    const c = w.charCodeAt(i);
    if (c >= 0x103b && c <= 0x103e) i++;
    else if (c === 0x1039 && i + 1 < w.length) i += 2;
    else break;
  }
  return i;
}

function se(w, s) {
  let i = ce(w, s);
  while (i < w.length) {
    const c = w.charCodeAt(i);
    if ((c >= 0x102b && c <= 0x1036) || c === 0x1037 || c === 0x1038 || c === 0x103a) i++;
    else if (c >= 0x1000 && c <= 0x1021 && i + 1 < w.length && w.charCodeAt(i + 1) === 0x103a) {
      i += 2;
      while (i < w.length && (w.charCodeAt(i) === 0x1037 || w.charCodeAt(i) === 0x1038)) i++;
      break;
    } else break;
  }
  return i;
}

/* ── Main export: Burmese → Devanagari ── */
export function toDev(word) {
  if (!word) return '';
  if (OVR[word]) return OVR[word];
  let r = '', i = 0;
  while (i < word.length) {
    if (!isMM(word[i])) { r += word[i]; i++; continue; }
    const s = se(word, i), c = ce(word, i);
    const cp = word.slice(i, c), vp = word.slice(c, s);
    const cd = CC[cp] || CM[cp];
    if (cd !== undefined) {
      const vd = VM[vp];
      if (vd !== undefined) { r += cd + vd; i = s; continue; }
      if (vp === '') { r += cd; i = s; continue; }
      r += cd + decomposeVowel(vp); i = s; continue;
    }
    if (CM[word[i]]) { r += CM[word[i]]; i++; continue; }
    r += '·'; i++;
  }
  return r;
}

/* ── Syllable boundary check (used by grouping) ── */
export function isSylBoundary(str, pos) {
  if (pos <= 0 || pos >= str.length) return true;
  const code = str.charCodeAt(pos);
  return code >= 0x1000 && code <= 0x1021;
}
