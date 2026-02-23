import { useState, useEffect } from 'react';
import { sb, sbPatch } from './services/supabase';
import { isSylBoundary } from './services/transliterate';
import { S } from './components/shared';
import ConsonantSection from './components/ConsonantSection';
import WordSection from './components/WordSection';
import SentenceSection from './components/SentenceSection';
import WritingSection from './components/WritingSection';

/* ── Grouping Logic ── */
function buildGroups(consonantsRaw, wordsRaw) {
  const sorted = [...wordsRaw].sort((a, b) =>
    a.burmese_word.length - b.burmese_word.length || a.id - b.id
  );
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
      hubs.push({
        id: pot.id, w: pw, m: pot.english_meaning || "",
        c: pot.first_consonant_id,
        ch: spokes.map(s => ({ w: s.burmese_word, e: s.english_meaning || "" }))
      });
    }
  }

  const cons = consonantsRaw.map(c => {
    const myHubs = hubs.filter(h => h.c === c.id);
    return {
      id: c.id, b: c.burmese_char, r: c.romanization || "",
      h: myHubs.length,
      wc: myHubs.reduce((s, h) => s + h.ch.length, 0)
    };
  });
  return { cons, hubs };
}

/* ── Data Hook ── */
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
        const sentences = words
          .filter(w => w.sentence && w.sentence.trim())
          .map(w => ({
            id: w.id, burmese: w.burmese_word,
            meaning: w.english_meaning || "",
            sentence: w.sentence, hint: w.hint || ""
          }));
        setData({ ...grouped, sentences, allWords: words });
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [ver]);

  async function markFiller(wordId, wordText) {
    if (!confirm(`Mark "${wordText}" as filler?\nIt will be excluded from grouping.`)) return;
    try {
      await sbPatch("burmese_app_words", wordId, { is_filler: true });
      setVer(v => v + 1);
    } catch (err) {
      alert("Failed: " + err.message);
    }
  }
  return { data, loading, error, markFiller };
}

/* ── Study Modes ── */
const MODES = [
  { id: 'consonants', icon: 'က', title: 'အက္ခရာ', subtitle: 'Consonants', color: S.orange },
  { id: 'words', icon: '◎', title: 'စကားလုံး', subtitle: 'Words', color: S.blue },
  { id: 'sentences', icon: '☰', title: 'ဝါကျ', subtitle: 'Sentences', color: S.green, soon: true },
  { id: 'writing', icon: '✏', title: 'လက်ရေး', subtitle: 'Writing', color: S.purple },
];

/* ── Homepage ── */
function Homepage({ onSelect }) {
  const [hov, setHov] = useState(null);
  return (
    <div style={{ maxWidth: 420, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', padding: '40px 0 8px' }}>
        <div style={{ fontSize: 44, fontWeight: 700, color: S.gold, letterSpacing: 1 }}>မြန်မာ</div>
        <div style={{ fontSize: 13, color: '#555', marginTop: 4, letterSpacing: 3, fontWeight: 400 }}>BURMESE STUDY</div>
        <div style={{ width: 36, height: 2, background: `${S.gold}40`, margin: '14px auto 0', borderRadius: 1 }} />
      </div>
      <p style={{ textAlign: 'center', color: '#444', fontSize: 10, marginTop: 10, marginBottom: 36 }}>
        Consonants → Words → Sentences
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {MODES.map((m) => {
          const h = hov === m.id && !m.soon;
          return (
            <button key={m.id}
              onClick={() => !m.soon && onSelect(m.id)}
              onMouseEnter={() => setHov(m.id)}
              onMouseLeave={() => setHov(null)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: h ? `${m.color}10` : 'rgba(255,255,255,.02)',
                border: `1px solid ${h ? `${m.color}35` : 'rgba(255,255,255,.06)'}`,
                borderRadius: 14, padding: '16px 18px',
                cursor: m.soon ? 'default' : 'pointer',
                opacity: m.soon ? 0.4 : 1,
                transition: 'all .2s', fontFamily: 'inherit', width: '100%',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 11,
                  background: `${m.color}12`, border: `1px solid ${m.color}25`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, color: m.color, fontWeight: 700,
                }}>{m.icon}</div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 15, color: m.color, fontWeight: 700 }}>{m.title}</div>
                  <div style={{ fontSize: 11, color: '#777' }}>{m.subtitle}</div>
                </div>
              </div>
              {m.soon
                ? <span style={{ fontSize: 8, color: '#555', padding: '2px 7px', borderRadius: 5, background: 'rgba(255,255,255,.04)' }}>soon</span>
                : <span style={{ fontSize: 18, color: h ? m.color : '#333', transition: 'all .2s', transform: h ? 'translateX(3px)' : 'none', display: 'inline-block' }}>→</span>
              }
            </button>
          );
        })}
      </div>
      <div style={{ textAlign: 'center', marginTop: 40, fontSize: 9, color: '#2a2a2a' }}>
        powered by Supabase · built with React
      </div>
    </div>
  );
}

/* ── App Shell ── */
export default function App() {
  const { data, loading, error, markFiller } = useSupabaseData();
  const [section, setSection] = useState(null);

  return (
    <div style={{
      background: '#0E0E0E', minHeight: '100vh', color: '#F5E6C8',
      fontFamily: "'Noto Sans Myanmar','Noto Sans Devanagari',system-ui,sans-serif",
      padding: '14px 16px', maxWidth: 900, margin: '0 auto'
    }}>
      {/* Homepage */}
      {section === null && <Homepage onSelect={setSection} />}

      {/* Study Section */}
      {section !== null && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <button onClick={() => setSection(null)} style={{
              padding: '5px 12px', borderRadius: 8, fontSize: 11,
              border: `1px solid ${S.gold}40`, background: `${S.gold}10`,
              color: S.gold, cursor: 'pointer', fontFamily: 'inherit',
            }}>← Home</button>
            <span style={{ fontSize: 14, color: S.gold, fontWeight: 600 }}>
              {MODES.find(m => m.id === section)?.icon}{' '}
              {MODES.find(m => m.id === section)?.subtitle}
            </span>
          </div>

          {/* Loading (not needed for writing) */}
          {loading && section !== 'writing' && (
            <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>⏳</div>Loading from Supabase…
            </div>
          )}

          {/* Error (not for writing) */}
          {error && section !== 'writing' && (
            <div style={{ textAlign: 'center', padding: 40, color: '#E85C5C' }}>
              <div style={{ fontSize: 28, marginBottom: 10 }}>⚠</div>
              <div style={{ fontSize: 13 }}>{error}</div>
              <button onClick={() => window.location.reload()} style={{
                marginTop: 12, padding: '6px 18px', borderRadius: 8,
                border: '1px solid #E85C5C', background: 'transparent',
                color: '#E85C5C', cursor: 'pointer'
              }}>Retry</button>
            </div>
          )}

          {/* Writing section — independent of word data */}
          {section === 'writing' && (
            <div style={{
              background: 'rgba(255,255,255,.015)', borderRadius: 14,
              border: '1px solid rgba(255,255,255,.05)', padding: 14, minHeight: 300
            }}>
              <WritingSection />
            </div>
          )}

          {/* Other sections — need Supabase data */}
          {data && section !== 'writing' && (
            <div style={{
              background: 'rgba(255,255,255,.015)', borderRadius: 14,
              border: '1px solid rgba(255,255,255,.05)', padding: 14, minHeight: 300
            }}>
              {section === 'consonants' && <ConsonantSection />}
              {section === 'words' && <WordSection CONS={data.cons} HUBS={data.hubs} onFiller={markFiller} />}
              {section === 'sentences' && <SentenceSection sentences={data.sentences} allWords={data.allWords} />}
            </div>
          )}
        </>
      )}
    </div>
  );
}
