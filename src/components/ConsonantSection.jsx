import { useState, useCallback } from 'react';
import { burmese } from '../data/burmese.js';
import { S, Pill } from './shared';

/* ── Data derived from burmese.js ── */
const CONS_GROUPS = [
  { name: "က Ka (Velar)", id: "ka", items: burmese.consonants.slice(0, 5) },
  { name: "စ Sa (Palatal)", id: "sa", items: burmese.consonants.slice(5, 11) },
  { name: "ဋ Ṭa (Retroflex)", id: "ta_r", items: burmese.consonants.slice(11, 16) },
  { name: "တ Ta (Dental)", id: "ta", items: burmese.consonants.slice(16, 21) },
  { name: "ပ Pa (Labial)", id: "pa", items: burmese.consonants.slice(21, 26) },
  { name: "အခြား Other", id: "other", items: burmese.consonants.slice(26) },
];

const CONJUNCT_ITEMS = burmese.conjuncts
  ? burmese.conjuncts.flatMap(c => c.variants.map(v => ({
      char: v.char, roman: c.roman, devanagari: c.devanagari
    })))
  : [];

const ALL_CHAR_ITEMS = burmese.consonants.map(c => ({
  b: c.char, r: c.roman, d: c.devanagari
}));

/* ── Main Section ── */
export default function ConsonantSection() {
  const [mode, setMode] = useState("grid");
  const modes = [
    { id: "grid", l: "◫ Grid" },
    { id: "practice", l: "✦ Practice" },
    { id: "quiz", l: "? Quiz" },
  ];

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        {modes.map(m => (
          <Pill key={m.id} a={mode === m.id} o={() => setMode(m.id)} c={S.orange}>{m.l}</Pill>
        ))}
      </div>
      {mode === "grid" && <CharGrid />}
      {mode === "practice" && <CharPractice />}
      {mode === "quiz" && <CharQuiz />}
    </div>
  );
}

/* ═══════ GRID ═══════ */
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

/* ═══════ Flip Card ═══════ */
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

/* ═══════ PRACTICE ═══════ */
function CharPractice() {
  const items = ALL_CHAR_ITEMS;
  const [idx, setIdx] = useState(0);
  const [rev, setRev] = useState(false);
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [shuffled, setShuffled] = useState(false);

  const doShuffle = () => {
    const a = items.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    setOrder(a); setIdx(0); setRev(false); setShuffled(true);
  };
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
        <button onClick={() => { setIdx(Math.max(0, idx - 1)); setRev(false); }} disabled={idx === 0}
          style={{ padding: '8px 24px', borderRadius: 10, fontSize: 13, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: idx === 0 ? '#333' : '#888', cursor: idx === 0 ? 'default' : 'pointer', fontFamily: 'inherit' }}>← Prev</button>
        <button onClick={() => { setIdx(Math.min(items.length - 1, idx + 1)); setRev(false); }} disabled={idx === items.length - 1}
          style={{ padding: '8px 24px', borderRadius: 10, fontSize: 13, border: '1px solid rgba(200,169,81,.3)', background: 'rgba(200,169,81,.12)', color: idx === items.length - 1 ? '#333' : S.gold, cursor: idx === items.length - 1 ? 'default' : 'pointer', fontFamily: 'inherit' }}>Next →</button>
      </div>
    </div>
  );
}

/* ═══════ QUIZ ═══════ */
function CharQuiz() {
  const [qType, setQType] = useState("b2d");
  const [score, setScore] = useState({ c: 0, t: 0 });
  const [curr, setCurr] = useState(null);
  const [opts, setOpts] = useState([]);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);
  const types = [
    { id: "b2d", l: "Myanmar→Devanagari", f: "b", t: "d" },
    { id: "d2b", l: "Devanagari→Myanmar", f: "d", t: "b" },
    { id: "b2r", l: "Myanmar→Roman", f: "b", t: "r" },
  ];
  const at = types.find(t => t.id === qType);
  const pool = ALL_CHAR_ITEMS;

  const gen = useCallback(() => {
    const ci = Math.floor(Math.random() * pool.length);
    const correct = pool[ci];
    const wp = pool.filter((_, i) => i !== ci);
    const wrongs = [];
    while (wrongs.length < 3 && wp.length > 0) {
      const ri = Math.floor(Math.random() * wp.length);
      wrongs.push(wp.splice(ri, 1)[0]);
    }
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
        {types.map(t => (
          <Pill key={t.id} a={qType === t.id} o={() => { setQType(t.id); setScore({ c: 0, t: 0 }); setCurr(null); setStreak(0); }}>{t.l}</Pill>
        ))}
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
