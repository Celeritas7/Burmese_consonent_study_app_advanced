import { useState, useEffect, useMemo, useCallback } from "react";
import { burmese } from './burmese';

/* ═══════════════════════════════════════════════════════════════════
   SUPABASE CONFIG
   ═══════════════════════════════════════════════════════════════════ */
const SB_URL = "https://ulgrfumbwjovbjzjiems.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsZ3JmdW1id2pvdmJqemppZW1zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzIyNjcsImV4cCI6MjA4Mjk0ODI2N30.ix5Vh4Y3GXNbQbzVtTD_WSko0L3cr5q_eCnTuDEMh7M";

async function sb(table, query = "select=*") {
  const res = await fetch(`${SB_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
  if (!res.ok) throw new Error(`Supabase ${table}: ${res.status}`);
  return res.json();
}
async function sbPatch(table, id, body) {
  const res = await fetch(`${SB_URL}/rest/v1/${table}?id=eq.${id}`, {
    method: "PATCH",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Patch failed: ${res.status}`);
}

/* ═══════════════════════════════════════════════════════════════════
   TRANSLITERATION ENGINE — built dynamically from burmese.js
   ═══════════════════════════════════════════════════════════════════ */
// Single consonants
const CM = {};
burmese.consonants.forEach(({ char, devanagari }) => {
  if (char.length === 1) CM[char] = devanagari;
});
// Independent vowel letters not in consonants array
CM['\u1025'] = 'उ'; // ဥ
CM['\u1027'] = 'इ'; // ဧ
CM['\u1029'] = 'ओ'; // ဩ

// Conjuncts: explicit from burmese.conjuncts, then auto-gen C+M
const CC = {};
if (burmese.conjuncts) {
  burmese.conjuncts.forEach(conj => {
    conj.variants.forEach(v => { CC[v.char] = conj.devanagari; });
  });
}
// Multi-char consonants (like ရှ)
burmese.consonants.forEach(({ char, devanagari }) => {
  if (char.length >= 2 && char.charCodeAt(1) >= 0x103B && char.charCodeAt(1) <= 0x103E) {
    if (!CC[char]) CC[char] = devanagari;
  }
});
// Auto-generate remaining C+M combos
const baseCons = burmese.consonants.filter(c => c.char.length === 1);
burmese.medials.forEach(m => {
  baseCons.forEach(c => {
    const combo = c.char + m.char;
    if (!CC[combo]) CC[combo] = c.devanagari + m.devanagari;
  });
});

// Fallback maps for vowel decomposition
const VOWEL_FB = {};
burmese.vowels.forEach(({ char, devanagari }) => { VOWEL_FB[char] = devanagari; });
const FINAL_FB = {};
burmese.finals.forEach(({ char, devanagari }) => { FINAL_FB[char] = devanagari; });
const MARKER_FB = {};
burmese.markers.forEach(({ char, devanagari }) => { MARKER_FB[char] = devanagari; });

// Known vowel combination map (curated patterns with tone encoding)
const VM={"":"1","ာ":"ा","ား":"ाः","ိ":"ि","ီ":"ी","ီး":"ीः","ု":"ु","ူ":"ू","ူး":"ूः","ို":"ो","ို့":"ो·","ိုး":"ोः","ေ":"े","ေ့":"े·","ေး":"ेः","ော":"ौ","ော့":"ौ·","ော်":"ौ","ဲ":"ै","ဲ့":"ै·","ံ":"ं","ံ့":"ं·","င်":"िन","င့်":"िन·","င်း":"िनः","န်":"न्","န့်":"न्·","န်း":"न्ः","မ်":"म्","မ့်":"म्·","မ်း":"म्ः","ည်":"ञ्","ည့်":"ञ्·","ည်း":"ञ्ः","ယ်":"य्","ယ့်":"य्·","ိန်":"ेन्","ိန့်":"ेन्·","ိန်း":"ेन्ः","ိမ်":"ेम्","ိမ့်":"ेम्·","ိမ်း":"ेम्ः","ိုင်":"ाइन","ိုင့်":"ाइन·","ိုင်း":"ाइनः","ိုက်":"ाइ","ောင်":"ौं","ောင့်":"ौं·","ောင်း":"ौंः","ောက်":"ौक्","ုန်":"ोन्","ုန့်":"ोन्·","ုန်း":"ोन्ः","ုံ":"ों","ုံ့":"ों·","ုံး":"ोंः","ုဏ်":"ोण्","ွန်":"ुन्","ွန့်":"ुन्·","ွန်း":"ुन्ः","ွမ်":"ुम्","ွံ":"ुं","ွတ်":"ुत्","ွပ်":"ुप्","တ်":"त्","ပ်":"प्","ဒ်":"द्","ာတ်":"ात्","ာသ်":"ास्","ိတ်":"ित्","ိပ်":"िप्","ုတ်":"ोत्","ုပ်":"ोप्","က်":"क्","စ်":"च्","ေတ်":"ेत्","ဏ်":"ण्","ြက်":"क्"};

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

const OVR={"တိရစ္ဆာန်များ":"तिरस्सान्म्राः","ခန္ဓာကိုယ်":"खन्धाकोय्"};

function isMM(c){const x=c.charCodeAt(0);return x>=0x1000&&x<=0x109f}
function ce(w,s){let i=s+1;while(i<w.length){const c=w.charCodeAt(i);if(c>=0x103b&&c<=0x103e)i++;else if(c===0x1039&&i+1<w.length)i+=2;else break}return i}
function se(w,s){let i=ce(w,s);while(i<w.length){const c=w.charCodeAt(i);if((c>=0x102b&&c<=0x1036)||c===0x1037||c===0x1038||c===0x103a)i++;else if(c>=0x1000&&c<=0x1021&&i+1<w.length&&w.charCodeAt(i+1)===0x103a){i+=2;while(i<w.length&&(w.charCodeAt(i)===0x1037||w.charCodeAt(i)===0x1038))i++;break}else break}return i}
function toDev(word){
  if(!word)return'';if(OVR[word])return OVR[word];
  let r='',i=0;
  while(i<word.length){
    if(!isMM(word[i])){r+=word[i];i++;continue}
    const s=se(word,i),c=ce(word,i),cp=word.slice(i,c),vp=word.slice(c,s);
    const cd=CC[cp]||CM[cp];
    if(cd!==undefined){
      const vd=VM[vp];
      if(vd!==undefined){r+=cd+vd;i=s;continue}
      if(vp===''){r+=cd;i=s;continue}
      r+=cd+decomposeVowel(vp);i=s;continue
    }
    if(CM[word[i]]){r+=CM[word[i]];i++;continue}
    r+='·';i++
  }
  return r
}

/* ═══════════════════════════════════════════════════════════════════
   SYLLABLE BOUNDARY + GROUPING LOGIC
   ═══════════════════════════════════════════════════════════════════ */
function isSylBoundary(str, pos) {
  if (pos <= 0 || pos >= str.length) return true;
  const code = str.charCodeAt(pos);
  return code >= 0x1000 && code <= 0x1021;
}

function buildGroups(consonantsRaw, wordsRaw) {
  const sorted = [...wordsRaw].sort((a, b) => a.burmese_word.length - b.burmese_word.length || a.id - b.id);
  const assigned = new Set();
  const hubs = [];
  for (const pot of sorted) {
    if (assigned.has(pot.id)) continue;
    const pw = pot.burmese_word;
    const spokes = [];
    for (const other of sorted) {
      if (other.id === pot.id || assigned.has(other.id)) continue;
      const ow = other.burmese_word;
      if (ow.length <= pw.length) continue;
      const isPrefix = ow.startsWith(pw) && isSylBoundary(ow, pw.length);
      const suffixStart = ow.length - pw.length;
      const isSuffix = ow.endsWith(pw) && isSylBoundary(ow, suffixStart);
      if (isPrefix || isSuffix) spokes.push(other);
    }
    if (spokes.length > 0) {
      spokes.forEach(s => assigned.add(s.id));
      hubs.push({ id: pot.id, w: pw, m: pot.english_meaning || "", c: pot.first_consonant_id, ch: spokes.map(s => ({ w: s.burmese_word, e: s.english_meaning || "" })) });
    }
  }
  const cons = consonantsRaw.map(c => {
    const myHubs = hubs.filter(h => h.c === c.id);
    return { id: c.id, b: c.burmese_char, r: c.romanization || "", h: myHubs.length, wc: myHubs.reduce((s, h) => s + h.ch.length, 0) };
  });
  return { cons, hubs };
}

/* ═══════════════════════════════════════════════════════════════════
   DATA HOOK
   ═══════════════════════════════════════════════════════════════════ */
function useSupabaseData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ver, setVer] = useState(0);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const [consonants, words] = await Promise.all([
          sb("burmese_app_v_consonant_summary", "select=*&order=display_order"),
          sb("burmese_app_words", "select=*&or=(is_filler.is.null,is_filler.eq.false)"),
        ]);
        if (cancelled) return;
        const grouped = buildGroups(consonants, words);
        // Build sentences list from words that have sentences
        const sentences = words.filter(w => w.sentence && w.sentence.trim()).map(w => ({
          id: w.id, burmese: w.burmese_word, meaning: w.english_meaning || "", sentence: w.sentence, hint: w.hint || ""
        }));
        setData({ ...grouped, sentences, allWords: words });
      } catch (err) { if (!cancelled) setError(err.message); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [ver]);

  async function markFiller(wordId, wordText) {
    if (!confirm(`Mark "${wordText}" as filler?\nIt will be excluded from grouping.`)) return;
    try { await sbPatch("burmese_app_words", wordId, { is_filler: true }); setVer(v => v + 1); }
    catch (err) { alert("Failed: " + err.message); }
  }
  return { data, loading, error, markFiller };
}

/* ═══════════════════════════════════════════════════════════════════
   STYLES & SHARED
   ═══════════════════════════════════════════════════════════════════ */
const S = { gold: '#C8A951', orange: '#E8845C', blue: '#6BA4B8', green: '#6BB87A', purple: '#A87BC8', red: '#E85C5C' };
const globalCSS = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Myanmar:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600&display=swap');*{box-sizing:border-box;margin:0}button{font-family:inherit}::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:rgba(200,169,81,.3);border-radius:4px}input::placeholder{color:#555}`;
function Pill({children,a,o,c}) { return <button onClick={o} style={{padding:'4px 12px',borderRadius:14,fontSize:10,cursor:'pointer',border:`1px solid ${a?(c||S.gold):'rgba(255,255,255,.06)'}`,background:a?`${c||S.gold}22`:'transparent',color:a?(c||S.gold):'#555',fontFamily:'inherit'}}>{children}</button> }

/* ═══════════════════════════════════════════════════════════════════
   APP — Three-section unified layout
   ═══════════════════════════════════════════════════════════════════ */
export default function App() {
  const { data, loading, error, markFiller } = useSupabaseData();
  const [section, setSection] = useState(0);
  const sections = [
    { l: "အက္ခရာ Consonants", i: "က" },
    { l: "စကားလုံး Words", i: "◎" },
    { l: "ဝါကျ Sentences", i: "☰" },
  ];

  return (
    <div style={{ background: '#0E0E0E', minHeight: '100vh', color: '#F5E6C8', fontFamily: "'Noto Sans Myanmar','Noto Sans Devanagari',system-ui,sans-serif", padding: '14px 10px', maxWidth: 900, margin: '0 auto' }}>
      <style>{globalCSS}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, color: S.gold }}>မြန်မာ <span style={{ fontSize: 12, color: '#666', fontWeight: 400 }}>Burmese Study</span></h1>
        <span style={{ fontSize: 10, color: '#444' }}>all-in-one · live</span>
      </div>

      {/* Section nav */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 14, background: 'rgba(255,255,255,.03)', borderRadius: 12, padding: 3 }}>
        {sections.map((s, i) => (
          <button key={i} onClick={() => setSection(i)} style={{
            flex: 1, padding: '10px 0', borderRadius: 10, border: 'none',
            background: section === i ? 'rgba(200,169,81,.15)' : 'transparent',
            color: section === i ? S.gold : '#555', fontSize: 12, fontWeight: section === i ? 600 : 400,
            cursor: 'pointer', fontFamily: 'inherit', letterSpacing: 0.3,
          }}>
            <span style={{ fontSize: 14 }}>{s.i}</span> {s.l}
          </button>
        ))}
      </div>

      {/* Loading / Error */}
      {loading && <div style={{ textAlign: 'center', padding: 60, color: '#666' }}><div style={{ fontSize: 28, marginBottom: 10 }}>⏳</div>Loading from Supabase…</div>}
      {error && <div style={{ textAlign: 'center', padding: 40, color: '#E85C5C' }}><div style={{ fontSize: 28, marginBottom: 10 }}>⚠</div><div style={{ fontSize: 13 }}>{error}</div><button onClick={() => window.location.reload()} style={{ marginTop: 12, padding: '6px 18px', borderRadius: 8, border: '1px solid #E85C5C', background: 'transparent', color: '#E85C5C', cursor: 'pointer' }}>Retry</button></div>}

      {/* Content */}
      {data && (
        <div style={{ background: 'rgba(255,255,255,.015)', borderRadius: 14, border: '1px solid rgba(255,255,255,.05)', padding: 14, minHeight: 300 }}>
          {section === 0 && <ConsonantSection />}
          {section === 1 && <WordSection CONS={data.cons} HUBS={data.hubs} onFiller={markFiller} />}
          {section === 2 && <SentenceSection sentences={data.sentences} allWords={data.allWords} />}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 1: CONSONANT STUDY
   ═══════════════════════════════════════════════════════════════════ */
const CONS_GROUPS = [
  { name: "က Ka (Velar)", id: "ka", items: burmese.consonants.slice(0, 5) },
  { name: "စ Sa (Palatal)", id: "sa", items: burmese.consonants.slice(5, 11) },
  { name: "ဋ Ṭa (Retroflex)", id: "ta_r", items: burmese.consonants.slice(11, 16) },
  { name: "တ Ta (Dental)", id: "ta", items: burmese.consonants.slice(16, 21) },
  { name: "ပ Pa (Labial)", id: "pa", items: burmese.consonants.slice(21, 26) },
  { name: "အခြား Other", id: "other", items: burmese.consonants.slice(26) },
];
const CONJUNCT_ITEMS = burmese.conjuncts ? burmese.conjuncts.flatMap(c => c.variants.map(v => ({ char: v.char, roman: c.roman, devanagari: c.devanagari }))) : [];
const ALL_CHAR_ITEMS = burmese.consonants.map(c => ({ b: c.char, r: c.roman, d: c.devanagari }));

function ConsonantSection() {
  const [mode, setMode] = useState("grid");
  const modes = [{ id: "grid", l: "◫ Grid" }, { id: "practice", l: "✦ Practice" }, { id: "quiz", l: "? Quiz" }];
  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        {modes.map(m => <Pill key={m.id} a={mode === m.id} o={() => setMode(m.id)} c={S.orange}>{m.l}</Pill>)}
      </div>
      {mode === "grid" && <CharGrid />}
      {mode === "practice" && <CharPractice />}
      {mode === "quiz" && <CharQuiz />}
    </div>
  );
}

function CharGrid() {
  const [tab, setTab] = useState("cons");
  const tabs = [
    { id: "cons", l: `Consonants (${burmese.consonants.length})`, c: S.orange },
    { id: "conj", l: `Conjuncts (${CONJUNCT_ITEMS.length})`, c: S.orange },
    { id: "vow", l: `Vowels (${burmese.vowels.length})`, c: S.blue },
    { id: "fin", l: `Finals (${burmese.finals.length})`, c: S.green },
    { id: "mark", l: `Markers (${burmese.markers.length})`, c: S.purple },
  ];
  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 12, flexWrap: 'wrap' }}>
        {tabs.map(t => <Pill key={t.id} a={tab === t.id} o={() => setTab(t.id)} c={t.c}>{t.l}</Pill>)}
      </div>
      {tab === "cons" && CONS_GROUPS.map(g => (
        <div key={g.id} style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: S.orange, fontWeight: 600, marginBottom: 5, paddingLeft: 4 }}>{g.name}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
            {g.items.map((c, i) => <CharCard key={i} b={c.char} d={c.devanagari} r={c.roman} color={S.orange} />)}
          </div>
        </div>
      ))}
      {tab === "conj" && (
        <div>
          <div style={{ fontSize: 11, color: S.orange, fontWeight: 600, marginBottom: 5, paddingLeft: 4 }}>Consonant + Medial Combinations</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
            {CONJUNCT_ITEMS.map((c, i) => <CharCard key={i} b={c.char} d={c.devanagari} r={c.roman} color={S.orange} />)}
          </div>
        </div>
      )}
      {tab === "vow" && (
        <div>
          <div style={{ fontSize: 11, color: S.blue, fontWeight: 600, marginBottom: 5 }}>Vowel Signs (applied to က)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', gap: 5 }}>
            {burmese.vowels.map((v, i) => (
              <div key={i} style={{ background: 'rgba(107,164,184,.06)', border: '1px solid rgba(107,164,184,.15)', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 9, color: '#555' }}>vowel sign</div>
                <div style={{ fontSize: 18, color: S.blue, fontWeight: 600 }}>{v.char}</div>
                <div style={{ fontSize: 14, color: S.gold }}>{v.devanagari}</div>
                <div style={{ fontSize: 9, color: '#888' }}>{v.roman}</div>
                <div style={{ marginTop: 4, padding: '2px 5px', background: 'rgba(255,255,255,.03)', borderRadius: 5, display: 'inline-block', fontSize: 13, color: '#F5E6C8' }}>
                  က{v.char} <span style={{ fontSize: 9, color: '#555' }}>= क{v.devanagari}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === "fin" && (
        <div>
          <div style={{ fontSize: 11, color: S.green, fontWeight: 600, marginBottom: 5 }}>Final Consonants (with asat ်)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', gap: 5 }}>
            {burmese.finals.map((f, i) => (
              <div key={i} style={{ background: 'rgba(107,184,122,.06)', border: '1px solid rgba(107,184,122,.15)', borderRadius: 10, padding: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 20, color: S.green, fontWeight: 600 }}>{f.char}</div>
                <div style={{ fontSize: 14, color: S.gold }}>{f.devanagari}</div>
                <div style={{ fontSize: 9, color: '#888' }}>{f.roman}</div>
                <div style={{ marginTop: 4, padding: '2px 5px', background: 'rgba(255,255,255,.03)', borderRadius: 5, fontSize: 13, color: '#F5E6C8', display: 'inline-block' }}>အ{f.char}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === "mark" && (
        <div>
          <div style={{ fontSize: 11, color: S.purple, fontWeight: 600, marginBottom: 5 }}>Tone Markers & Modifiers</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 6 }}>
            {burmese.markers.map((m, i) => (
              <div key={i} style={{ background: 'rgba(168,123,200,.06)', border: '1px solid rgba(168,123,200,.15)', borderRadius: 10, padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 26, color: S.purple, fontWeight: 700 }}>က{m.char}</div>
                <div style={{ fontSize: 13, color: S.gold }}>{m.devanagari}</div>
                <div style={{ fontSize: 10, color: '#888' }}>{m.name || m.roman}</div>
                <div style={{ fontSize: 9, color: '#666', fontStyle: 'italic', marginTop: 3 }}>{m.description || ''}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CharCard({ b, d, r, color }) {
  const [fl, setFl] = useState(false);
  return (
    <button onClick={() => setFl(!fl)} style={{
      background: fl ? `${color}18` : 'rgba(255,255,255,.02)',
      border: `1px solid ${color}30`, borderRadius: 10, padding: '8px 4px',
      cursor: 'pointer', textAlign: 'center', minHeight: 70,
      display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontFamily: 'inherit',
    }}>
      {!fl ? (
        <>
          <div style={{ fontSize: 24, color: '#F5E6C8', fontWeight: 700 }}>{b}</div>
          <div style={{ fontSize: 8, color: '#444', marginTop: 3 }}>tap</div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 18, color: '#F5E6C8', fontWeight: 600 }}>{b}</div>
          <div style={{ fontSize: 15, color: S.gold, fontWeight: 600 }}>{d}</div>
          <div style={{ fontSize: 9, color: S.blue }}>{r}</div>
        </>
      )}
    </button>
  );
}

function CharPractice() {
  const items = ALL_CHAR_ITEMS;
  const [idx, setIdx] = useState(0);
  const [rev, setRev] = useState(false);
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [shuffled, setShuffled] = useState(false);

  const doShuffle = () => { const a = items.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } setOrder(a); setIdx(0); setRev(false); setShuffled(true); };
  const curr = items[order[idx]];
  const pct = ((idx + 1) / items.length) * 100;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 11, color: '#666' }}>{idx + 1}/{items.length} {shuffled && <span style={{ color: S.purple }}>(shuffled)</span>}</span>
        <button onClick={shuffled ? () => { setOrder(items.map((_, i) => i)); setIdx(0); setRev(false); setShuffled(false); } : doShuffle}
          style={{ padding: '3px 10px', borderRadius: 8, fontSize: 10, border: '1px solid rgba(168,123,200,.3)', background: 'rgba(168,123,200,.08)', color: S.purple, cursor: 'pointer', fontFamily: 'inherit' }}>
          {shuffled ? '↻ Reset' : '⟳ Shuffle'}
        </button>
      </div>
      <div style={{ height: 3, background: 'rgba(255,255,255,.05)', borderRadius: 2, marginBottom: 16 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: S.gold, borderRadius: 2, transition: 'width .3s' }} />
      </div>
      <div onClick={() => setRev(!rev)} style={{
        background: rev ? 'rgba(200,169,81,.06)' : 'rgba(255,255,255,.02)',
        border: `2px solid ${rev ? 'rgba(200,169,81,.2)' : 'rgba(255,255,255,.06)'}`,
        borderRadius: 18, padding: '36px 16px', textAlign: 'center', cursor: 'pointer', minHeight: 200,
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', marginBottom: 16,
      }}>
        {!rev ? (
          <><div style={{ fontSize: 64, color: '#F5E6C8', fontWeight: 700 }}>{curr.b}</div><div style={{ fontSize: 11, color: '#444', marginTop: 12 }}>tap to reveal</div></>
        ) : (
          <><div style={{ fontSize: 46, color: '#F5E6C8', fontWeight: 700 }}>{curr.b}</div><div style={{ fontSize: 32, color: S.gold, marginTop: 8 }}>{curr.d}</div><div style={{ fontSize: 16, color: S.blue, marginTop: 4 }}>{curr.r}</div></>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button onClick={() => { setIdx(Math.max(0, idx - 1)); setRev(false); }} disabled={idx === 0} style={{ padding: '8px 24px', borderRadius: 10, fontSize: 13, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: idx === 0 ? '#333' : '#888', cursor: idx === 0 ? 'default' : 'pointer', fontFamily: 'inherit' }}>← Prev</button>
        <button onClick={() => { setIdx(Math.min(items.length - 1, idx + 1)); setRev(false); }} disabled={idx === items.length - 1} style={{ padding: '8px 24px', borderRadius: 10, fontSize: 13, border: '1px solid rgba(200,169,81,.3)', background: 'rgba(200,169,81,.12)', color: idx === items.length - 1 ? '#333' : S.gold, cursor: idx === items.length - 1 ? 'default' : 'pointer', fontFamily: 'inherit' }}>Next →</button>
      </div>
    </div>
  );
}

function CharQuiz() {
  const [qType, setQType] = useState("b2d");
  const [score, setScore] = useState({ c: 0, t: 0 });
  const [curr, setCurr] = useState(null);
  const [opts, setOpts] = useState([]);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);
  const types = [{ id: "b2d", l: "Myanmar→Devanagari", f: "b", t: "d" }, { id: "d2b", l: "Devanagari→Myanmar", f: "d", t: "b" }, { id: "b2r", l: "Myanmar→Roman", f: "b", t: "r" }];
  const at = types.find(t => t.id === qType);
  const pool = ALL_CHAR_ITEMS;

  const gen = useCallback(() => {
    const ci = Math.floor(Math.random() * pool.length);
    const correct = pool[ci];
    const wp = pool.filter((_, i) => i !== ci);
    const wrongs = [];
    while (wrongs.length < 3 && wp.length > 0) { const ri = Math.floor(Math.random() * wp.length); wrongs.push(wp.splice(ri, 1)[0]); }
    setOpts([correct, ...wrongs].sort(() => Math.random() - 0.5));
    setCurr(correct); setPicked(null);
  }, [pool]);

  if (!curr && score.t === 0) setTimeout(gen, 0);

  const pick = (opt) => {
    if (picked) return;
    setPicked(opt);
    const ok = opt[at.t] === curr[at.t];
    setScore(s => ({ c: s.c + (ok ? 1 : 0), t: s.t + 1 }));
    setStreak(s => ok ? s + 1 : 0);
    setTimeout(gen, ok ? 700 : 1400);
  };

  const acc = score.t > 0 ? Math.round((score.c / score.t) * 100) : 0;

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 10, flexWrap: 'wrap' }}>
        {types.map(t => <Pill key={t.id} a={qType === t.id} o={() => { setQType(t.id); setScore({ c: 0, t: 0 }); setCurr(null); setStreak(0); }}>{t.l}</Pill>)}
      </div>
      <div style={{ display: 'flex', gap: 14, justifyContent: 'center', marginBottom: 12, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,.05)' }}>
        {[{ l: 'Score', v: `${score.c}/${score.t}`, c: S.gold }, { l: 'Accuracy', v: `${acc}%`, c: acc >= 80 ? S.green : S.gold }, { l: 'Streak', v: streak, c: streak >= 5 ? S.green : S.blue }].map((s, i) => (
          <div key={i} style={{ textAlign: 'center' }}><div style={{ fontSize: 16, fontWeight: 700, color: s.c }}>{s.v}</div><div style={{ fontSize: 8, color: '#555' }}>{s.l}</div></div>
        ))}
      </div>
      {curr && (<>
        <div style={{ textAlign: 'center', padding: '24px 16px', marginBottom: 12, background: 'rgba(255,255,255,.02)', borderRadius: 14, border: '1px solid rgba(255,255,255,.05)' }}>
          <div style={{ fontSize: 9, color: '#555', marginBottom: 4 }}>What is the {at.t === 'd' ? 'Devanagari' : at.t === 'b' ? 'Myanmar' : 'Roman'} for:</div>
          <div style={{ fontSize: at.f === 'r' ? 24 : 48, color: '#F5E6C8', fontWeight: 700 }}>{curr[at.f]}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {opts.map((opt, i) => {
            const isCorrect = picked && opt[at.t] === curr[at.t];
            const isWrong = picked === opt && !isCorrect;
            return (
              <button key={i} onClick={() => pick(opt)} style={{
                padding: '14px 6px', borderRadius: 12, cursor: picked ? 'default' : 'pointer', fontFamily: 'inherit',
                background: !picked ? 'rgba(255,255,255,.03)' : isCorrect ? 'rgba(107,184,122,.15)' : isWrong ? 'rgba(232,92,92,.15)' : 'rgba(255,255,255,.02)',
                border: `2px solid ${!picked ? 'rgba(255,255,255,.08)' : isCorrect ? 'rgba(107,184,122,.4)' : isWrong ? 'rgba(232,92,92,.4)' : 'rgba(255,255,255,.04)'}`,
                textAlign: 'center',
              }}>
                <div style={{ fontSize: at.t === 'r' ? 14 : 24, color: isCorrect ? S.green : isWrong ? S.red : '#F5E6C8', fontWeight: 600 }}>{opt[at.t]}</div>
                {picked && isCorrect && <div style={{ fontSize: 9, color: S.green, marginTop: 3 }}>{opt.b} = {opt.d} ({opt.r})</div>}
              </button>
            );
          })}
        </div>
        {streak >= 3 && <div style={{ textAlign: 'center', marginTop: 8, fontSize: 11, color: S.gold }}>{"🔥".repeat(Math.min(streak, 10))} {streak} streak!</div>}
      </>)}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 2: WORD STUDY (Hub-Spoke groups)
   ═══════════════════════════════════════════════════════════════════ */
function WordSection({ CONS, HUBS, onFiller }) {
  const [view, setView] = useState(0);
  const views = [{ l: "◎ Tree" }, { l: "☰ List" }, { l: "▦ Cards" }];
  const totalCh = useMemo(() => HUBS.reduce((s, h) => s + h.ch.length, 0), [HUBS]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', padding: '4px 0 10px', marginBottom: 10, borderBottom: '1px solid rgba(255,255,255,.05)' }}>
        {[{ l: 'Words', v: HUBS.length + totalCh, c: S.gold }, { l: 'Hubs', v: HUBS.length, c: S.orange }, { l: 'Spokes', v: totalCh, c: S.blue }].map((s, i) => (
          <div key={i} style={{ textAlign: 'center' }}><div style={{ fontSize: 18, fontWeight: 700, color: s.c }}>{s.v}</div><div style={{ fontSize: 8, color: '#555' }}>{s.l}</div></div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
        {views.map((v, i) => <Pill key={i} a={view === i} o={() => setView(i)}>{v.l}</Pill>)}
      </div>
      {view === 0 && <TreeView CONS={CONS} HUBS={HUBS} onFiller={onFiller} />}
      {view === 1 && <ListView CONS={CONS} HUBS={HUBS} onFiller={onFiller} />}
      {view === 2 && <CardsView CONS={CONS} HUBS={HUBS} onFiller={onFiller} />}
    </div>
  );
}

function TreeView({ CONS, HUBS, onFiller }) {
  const [selC, setSelC] = useState(null);
  const hubsForC = useMemo(() => selC ? HUBS.filter(h => h.c === selC) : [], [selC, HUBS]);
  const activeCons = useMemo(() => CONS.filter(c => c.h > 0), [CONS]);
  return (
    <div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
        {activeCons.map(c => { const act = selC === c.id; return (
          <button key={c.id} onClick={() => setSelC(act ? null : c.id)} style={{ padding: '4px 10px', borderRadius: 10, border: `1px solid ${act ? S.gold : 'rgba(255,255,255,.06)'}`, background: act ? 'rgba(200,169,81,.18)' : 'transparent', color: act ? S.gold : '#777', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            {c.b} <span style={{ fontSize: 9, fontWeight: 400 }}>{c.h}</span>
          </button>
        ); })}
      </div>
      {selC ? hubsForC.map(h => (
        <div key={h.id} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
            <div style={{ background: 'rgba(232,132,92,.12)', border: '1px solid rgba(232,132,92,.25)', borderRadius: 10, padding: '5px 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 16, color: S.orange, fontWeight: 700 }}>{h.w}</span>
              <span style={{ fontSize: 10, color: '#999' }}>{toDev(h.w)}</span>
              <span style={{ fontSize: 11, color: '#888' }}>{h.m}</span>
            </div>
            <span style={{ fontSize: 9, color: '#555' }}>{h.ch.length} spokes</span>
            <button onClick={() => onFiller(h.id, h.w)} title="Mark as filler" style={{ padding: '2px 6px', borderRadius: 5, fontSize: 8, background: 'rgba(229,92,92,.08)', border: '1px solid rgba(229,92,92,.2)', color: '#E85C5C', cursor: 'pointer', opacity: .6, fontFamily: 'inherit' }}>✕ filler</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, paddingLeft: 16, borderLeft: '2px solid rgba(232,132,92,.15)' }}>
            {h.ch.map((c, i) => (
              <div key={i} style={{ background: 'rgba(107,164,184,.05)', border: '1px solid rgba(107,164,184,.1)', borderRadius: 8, padding: '4px 8px' }}>
                <div style={{ fontSize: 13, color: '#F5E6C8' }}>{c.w}</div>
                <div style={{ fontSize: 9, color: '#666' }}>{toDev(c.w)}</div>
                <div style={{ fontSize: 9, color: S.blue }}>{c.e}</div>
              </div>
            ))}
          </div>
        </div>
      )) : <div style={{ textAlign: 'center', color: '#555', padding: 24, fontSize: 12 }}>Select a consonant to see word groups</div>}
    </div>
  );
}

function ListView({ CONS, HUBS, onFiller }) {
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const consMap = useMemo(() => { const m = {}; CONS.forEach(c => m[c.id] = c); return m; }, [CONS]);
  const filtered = useMemo(() => {
    if (!q) return HUBS;
    const f = q.toLowerCase();
    return HUBS.filter(h => h.w.includes(q) || (h.m || '').toLowerCase().includes(f) || h.ch.some(c => c.w.includes(q) || (c.e || '').toLowerCase().includes(f)));
  }, [q, HUBS]);
  return (
    <div>
      <input type="text" placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: '#F5E6C8', fontSize: 13, outline: 'none', marginBottom: 8, boxSizing: 'border-box' }} />
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        {filtered.map(h => { const open = openId === h.id; const cn = consMap[h.c]; return (
          <div key={h.id}>
            <button onClick={() => setOpenId(open ? null : h.id)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 6px', background: open ? 'rgba(200,169,81,.05)' : 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,.03)', cursor: 'pointer', fontFamily: 'inherit' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: 11, color: '#555', background: 'rgba(200,169,81,.08)', padding: '1px 4px', borderRadius: 4 }}>{cn?.b || '?'}</span>
                <span style={{ fontSize: 14, color: S.gold, fontWeight: 600 }}>{h.w}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: 10, color: '#999', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.m}</span>
                <span style={{ fontSize: 9, color: S.blue }}>{h.ch.length}w</span>
                <button onClick={e => { e.stopPropagation(); onFiller(h.id, h.w); }} style={{ padding: '1px 4px', borderRadius: 3, fontSize: 7, background: 'rgba(229,92,92,.08)', border: '1px solid rgba(229,92,92,.15)', color: '#E85C5C', cursor: 'pointer', opacity: .5, fontFamily: 'inherit' }}>✕</button>
                <span style={{ color: '#444', fontSize: 9, transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>▶</span>
              </div>
            </button>
            {open && (
              <div style={{ padding: '3px 8px 6px 26px', background: 'rgba(200,169,81,.02)' }}>
                {h.ch.map((c, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: i < h.ch.length - 1 ? '1px solid rgba(255,255,255,.02)' : 'none' }}>
                    <div><span style={{ fontSize: 13, color: '#F5E6C8' }}>{c.w}</span><span style={{ fontSize: 9, color: '#555', marginLeft: 5 }}>{toDev(c.w)}</span></div>
                    <span style={{ fontSize: 10, color: S.blue }}>{c.e}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ); })}
      </div>
      <div style={{ fontSize: 8, color: '#444', textAlign: 'center', marginTop: 4 }}>Showing {filtered.length} of {HUBS.length} hubs</div>
    </div>
  );
}

function CardsView({ CONS, HUBS, onFiller }) {
  const [flipped, setFlipped] = useState({});
  const [filt, setFilt] = useState('all');
  const activeCons = useMemo(() => CONS.filter(c => c.h > 0), [CONS]);
  const cards = useMemo(() => {
    const hs = filt === 'all' ? HUBS : HUBS.filter(h => h.c === parseInt(filt));
    const out = [];
    hs.forEach(h => {
      out.push({ id: 'h' + h.id, rawId: h.id, w: h.w, e: h.m, type: 'hub', nch: h.ch.length });
      h.ch.forEach((c, i) => out.push({ id: 'c' + h.id + '_' + i, w: c.w, e: c.e, type: 'spoke', hub: h.w }));
    });
    return out;
  }, [filt, HUBS]);
  return (
    <div>
      <div style={{ display: 'flex', gap: 3, marginBottom: 8, flexWrap: 'wrap' }}>
        <Pill a={filt === 'all'} o={() => setFilt('all')}>All ({HUBS.length})</Pill>
        {activeCons.map(c => <Pill key={c.id} a={filt === String(c.id)} o={() => setFilt(String(c.id))}>{c.b} ({c.h})</Pill>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))', gap: 5, maxHeight: 400, overflowY: 'auto' }}>
        {cards.slice(0, 100).map(c => { const fl = flipped[c.id]; const isHub = c.type === 'hub'; return (
          <button key={c.id} onClick={() => setFlipped(p => ({ ...p, [c.id]: !p[c.id] }))} style={{
            background: fl ? (isHub ? 'rgba(232,132,92,.12)' : 'rgba(107,164,184,.08)') : (isHub ? 'rgba(232,132,92,.05)' : 'rgba(255,255,255,.02)'),
            border: `1px solid ${isHub ? 'rgba(232,132,92,.2)' : 'rgba(107,164,184,.1)'}`, borderRadius: 10, padding: 8, cursor: 'pointer', textAlign: 'center', minHeight: 70,
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontFamily: 'inherit',
          }}>
            {!fl ? (<>
              <div style={{ fontSize: isHub ? 15 : 13, color: isHub ? S.orange : '#F5E6C8', fontWeight: isHub ? 700 : 400 }}>{c.w}</div>
              {isHub ? <div style={{ fontSize: 7, color: '#666', marginTop: 2 }}>{c.nch} spokes</div> : <div style={{ fontSize: 7, color: '#444', marginTop: 2 }}>tap</div>}
            </>) : (<>
              <div style={{ fontSize: 12, color: '#F5E6C8' }}>{c.w}</div>
              <div style={{ fontSize: 9, color: '#777' }}>{toDev(c.w)}</div>
              <div style={{ fontSize: 10, color: isHub ? S.orange : S.blue, fontWeight: 600, marginTop: 1 }}>{c.e}</div>
              {c.hub && <div style={{ fontSize: 8, color: '#555', marginTop: 1 }}>← {c.hub}</div>}
            </>)}
          </button>
        ); })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SECTION 3: SENTENCE STUDY
   ═══════════════════════════════════════════════════════════════════ */
function SentenceSection({ sentences, allWords }) {
  const [mode, setMode] = useState("browse");
  const modes = [{ id: "browse", l: "📖 Browse" }, { id: "practice", l: "✦ Practice" }];

  // If no sentences in DB yet, show helpful state
  if (!sentences || sentences.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <div style={{ fontSize: 36, marginBottom: 10 }}>📝</div>
        <div style={{ fontSize: 14, color: '#888', marginBottom: 8 }}>No sentences yet</div>
        <div style={{ fontSize: 11, color: '#555', maxWidth: 300, margin: '0 auto' }}>
          Add sentences to your <code style={{ color: S.gold }}>burmese_app_words</code> table in the <code style={{ color: S.gold }}>sentence</code> column to populate this section.
        </div>
        <div style={{ fontSize: 10, color: '#444', marginTop: 14 }}>
          Example SQL:<br />
          <code style={{ color: '#888', fontSize: 9 }}>UPDATE burmese_app_words SET sentence = 'ဘာလဲ?' WHERE burmese_word = 'ဘာလဲ';</code>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
        {modes.map(m => <Pill key={m.id} a={mode === m.id} o={() => setMode(m.id)} c={S.green}>{m.l}</Pill>)}
      </div>
      <div style={{ fontSize: 10, color: '#555', marginBottom: 8 }}>{sentences.length} sentences available</div>
      {mode === "browse" && <SentenceBrowse sentences={sentences} />}
      {mode === "practice" && <SentencePractice sentences={sentences} />}
    </div>
  );
}

function SentenceBrowse({ sentences }) {
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState({});
  const filtered = useMemo(() => {
    if (!q) return sentences;
    const f = q.toLowerCase();
    return sentences.filter(s => s.burmese.includes(q) || s.meaning.toLowerCase().includes(f) || s.sentence.includes(q));
  }, [q, sentences]);

  return (
    <div>
      <input type="text" placeholder="Search sentences..." value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: '#F5E6C8', fontSize: 13, outline: 'none', marginBottom: 8, boxSizing: 'border-box' }} />
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        {filtered.map(s => {
          const exp = expanded[s.id];
          return (
            <div key={s.id} onClick={() => setExpanded(p => ({ ...p, [s.id]: !p[s.id] }))}
              style={{ padding: '8px 10px', borderBottom: '1px solid rgba(255,255,255,.03)', cursor: 'pointer', background: exp ? 'rgba(107,184,122,.03)' : 'transparent' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 15, color: '#F5E6C8', fontWeight: 600 }}>{s.burmese}</div>
                  <div style={{ fontSize: 10, color: '#777', marginTop: 2 }}>{toDev(s.burmese)}</div>
                </div>
                <span style={{ fontSize: 11, color: S.green, flexShrink: 0, marginLeft: 8 }}>{s.meaning}</span>
              </div>
              {exp && (
                <div style={{ marginTop: 6, padding: '6px 10px', background: 'rgba(107,184,122,.05)', borderRadius: 8, border: '1px solid rgba(107,184,122,.1)' }}>
                  <div style={{ fontSize: 14, color: '#F5E6C8', marginBottom: 3 }}>{s.sentence}</div>
                  <div style={{ fontSize: 10, color: '#888' }}>{toDev(s.sentence)}</div>
                  {s.hint && <div style={{ fontSize: 10, color: S.gold, marginTop: 3 }}>💡 {s.hint}</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 8, color: '#444', textAlign: 'center', marginTop: 4 }}>Showing {filtered.length} of {sentences.length}</div>
    </div>
  );
}

function SentencePractice({ sentences }) {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [order, setOrder] = useState(() => sentences.map((_, i) => i));

  const doShuffle = () => {
    const a = sentences.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    setOrder(a); setIdx(0); setRevealed(false);
  };

  const curr = sentences[order[idx]];
  const pct = ((idx + 1) / sentences.length) * 100;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: '#666' }}>{idx + 1}/{sentences.length}</span>
        <button onClick={doShuffle} style={{ padding: '3px 10px', borderRadius: 8, fontSize: 10, border: '1px solid rgba(107,184,122,.3)', background: 'rgba(107,184,122,.08)', color: S.green, cursor: 'pointer', fontFamily: 'inherit' }}>⟳ Shuffle</button>
      </div>
      <div style={{ height: 3, background: 'rgba(255,255,255,.05)', borderRadius: 2, marginBottom: 14 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: S.green, borderRadius: 2, transition: 'width .3s' }} />
      </div>

      {curr && (
        <div onClick={() => setRevealed(!revealed)} style={{
          background: revealed ? 'rgba(107,184,122,.06)' : 'rgba(255,255,255,.02)',
          border: `2px solid ${revealed ? 'rgba(107,184,122,.2)' : 'rgba(255,255,255,.06)'}`,
          borderRadius: 16, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', minHeight: 180,
          display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: 14,
        }}>
          <div style={{ fontSize: 11, color: S.green, fontWeight: 600, marginBottom: 6 }}>{curr.meaning}</div>
          <div style={{ fontSize: 24, color: '#F5E6C8', fontWeight: 700, lineHeight: 1.3 }}>{curr.burmese}</div>
          {revealed ? (
            <>
              <div style={{ fontSize: 13, color: '#999', marginTop: 8 }}>{toDev(curr.burmese)}</div>
              {curr.sentence && (
                <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(255,255,255,.03)', borderRadius: 8, textAlign: 'left' }}>
                  <div style={{ fontSize: 9, color: '#555', marginBottom: 3 }}>In a sentence:</div>
                  <div style={{ fontSize: 15, color: '#F5E6C8' }}>{curr.sentence}</div>
                  <div style={{ fontSize: 10, color: '#777', marginTop: 2 }}>{toDev(curr.sentence)}</div>
                </div>
              )}
              {curr.hint && <div style={{ fontSize: 10, color: S.gold, marginTop: 8 }}>💡 {curr.hint}</div>}
            </>
          ) : (
            <div style={{ fontSize: 11, color: '#444', marginTop: 10 }}>tap to reveal transliteration & sentence</div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button onClick={() => { setIdx(Math.max(0, idx - 1)); setRevealed(false); }} disabled={idx === 0}
          style={{ padding: '8px 22px', borderRadius: 10, fontSize: 12, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: idx === 0 ? '#333' : '#888', cursor: idx === 0 ? 'default' : 'pointer', fontFamily: 'inherit' }}>← Prev</button>
        <button onClick={() => { setIdx(Math.min(sentences.length - 1, idx + 1)); setRevealed(false); }} disabled={idx === sentences.length - 1}
          style={{ padding: '8px 22px', borderRadius: 10, fontSize: 12, border: '1px solid rgba(107,184,122,.3)', background: 'rgba(107,184,122,.12)', color: idx === sentences.length - 1 ? '#333' : S.green, cursor: idx === sentences.length - 1 ? 'default' : 'pointer', fontFamily: 'inherit' }}>Next →</button>
      </div>
    </div>
  );
}
