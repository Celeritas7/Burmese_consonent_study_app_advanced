import { useState, useMemo } from 'react';
import { toDev } from '../services/transliterate';
import { S, Pill } from './shared';

export default function SentenceSection({ sentences }) {
  const [mode, setMode] = useState("browse");
  const modes = [
    { id: "browse", l: "📖 Browse" },
    { id: "practice", l: "✦ Practice" },
  ];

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

/* ═══════ BROWSE ═══════ */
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
      <input type="text" placeholder="Search sentences..." value={q} onChange={e => setQ(e.target.value)}
        style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,.08)', background: 'rgba(255,255,255,.03)', color: '#F5E6C8', fontSize: 13, outline: 'none', marginBottom: 8, boxSizing: 'border-box' }} />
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

/* ═══════ PRACTICE ═══════ */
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
