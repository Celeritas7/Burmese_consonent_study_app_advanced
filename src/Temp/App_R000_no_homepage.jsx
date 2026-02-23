import { useState, useEffect } from 'react';
import { sb, sbPatch } from './services/supabase';
import { isSylBoundary } from './services/transliterate';
import { S } from './components/shared';
import ConsonantSection from './components/ConsonantSection';
import WordSection from './components/WordSection';
import SentenceSection from './components/SentenceSection';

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

/* ── App Shell ── */
export default function App() {
  const { data, loading, error, markFiller } = useSupabaseData();
  const [section, setSection] = useState(0);

  const sections = [
    { l: "အက္ခရာ Consonants", i: "က" },
    { l: "စကားလုံး Words", i: "◎" },
    { l: "ဝါကျ Sentences", i: "☰" },
  ];

  return (
    <div style={{
      background: '#0E0E0E', minHeight: '100vh', color: '#F5E6C8',
      fontFamily: "'Noto Sans Myanmar','Noto Sans Devanagari',system-ui,sans-serif",
      padding: '14px 10px', maxWidth: 900, margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <h1 style={{ fontSize: 18, fontWeight: 700, color: S.gold }}>
          မြန်မာ <span style={{ fontSize: 12, color: '#666', fontWeight: 400 }}>Burmese Study</span>
        </h1>
        <span style={{ fontSize: 10, color: '#444' }}>all-in-one · live</span>
      </div>

      {/* Section nav */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 14, background: 'rgba(255,255,255,.03)', borderRadius: 12, padding: 3 }}>
        {sections.map((s, i) => (
          <button key={i} onClick={() => setSection(i)} style={{
            flex: 1, padding: '10px 0', borderRadius: 10, border: 'none',
            background: section === i ? 'rgba(200,169,81,.15)' : 'transparent',
            color: section === i ? S.gold : '#555',
            fontSize: 12, fontWeight: section === i ? 600 : 400,
            cursor: 'pointer', fontFamily: 'inherit', letterSpacing: 0.3,
          }}>
            <span style={{ fontSize: 14 }}>{s.i}</span> {s.l}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>
          <div style={{ fontSize: 28, marginBottom: 10 }}>⏳</div>Loading from Supabase…
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ textAlign: 'center', padding: 40, color: '#E85C5C' }}>
          <div style={{ fontSize: 28, marginBottom: 10 }}>⚠</div>
          <div style={{ fontSize: 13 }}>{error}</div>
          <button onClick={() => window.location.reload()} style={{
            marginTop: 12, padding: '6px 18px', borderRadius: 8,
            border: '1px solid #E85C5C', background: 'transparent', color: '#E85C5C', cursor: 'pointer'
          }}>Retry</button>
        </div>
      )}

      {/* Content */}
      {data && (
        <div style={{
          background: 'rgba(255,255,255,.015)', borderRadius: 14,
          border: '1px solid rgba(255,255,255,.05)', padding: 14, minHeight: 300
        }}>
          {section === 0 && <ConsonantSection />}
          {section === 1 && <WordSection CONS={data.cons} HUBS={data.hubs} onFiller={markFiller} />}
          {section === 2 && <SentenceSection sentences={data.sentences} allWords={data.allWords} />}
        </div>
      )}
    </div>
  );
}
