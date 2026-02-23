import { useState, useRef, useEffect, useCallback } from 'react';
import { burmese } from '../data/burmese';
import { sb, sbPatch } from '../services/supabase';
import { S, Pill } from './shared';

/* ── Consonant groups in standard varga order ── */
const GROUPS = [
  { name: "က Ka (Velar)", chars: burmese.consonants.slice(0, 5) },
  { name: "စ Sa (Palatal)", chars: burmese.consonants.slice(5, 11) },
  { name: "ဋ Ṭa (Retroflex)", chars: burmese.consonants.slice(11, 16) },
  { name: "တ Ta (Dental)", chars: burmese.consonants.slice(16, 21) },
  { name: "ပ Pa (Labial)", chars: burmese.consonants.slice(21, 26) },
  { name: "အခြား Other", chars: burmese.consonants.slice(26) },
];
const ALL_CHARS = GROUPS.flatMap(g => g.chars);

/* ── Supabase helpers for writing marks ── */
async function loadMarks() {
  try {
    const rows = await sb("burmese_app_writing_marks", "select=*");
    const m = {};
    rows.forEach(r => { m[`${r.character}_${r.attempt}`] = { id: r.id, passed: r.passed }; });
    return m;
  } catch { return {}; }
}

async function saveMark(character, attempt, passed, existingId) {
  const SB_URL = "https://ulgrfumbwjovbjzjiems.supabase.co";
  const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsZ3JmdW1id2pvdmJqemppZW1zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzIyNjcsImV4cCI6MjA4Mjk0ODI2N30.ix5Vh4Y3GXNbQbzVtTD_WSko0L3cr5q_eCnTuDEMh7M";

  if (existingId) {
    // Update existing
    const res = await fetch(`${SB_URL}/rest/v1/burmese_app_writing_marks?id=eq.${existingId}`, {
      method: "PATCH",
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ passed }),
    });
    if (!res.ok) throw new Error("Save failed");
    const data = await res.json();
    return data[0];
  } else {
    // Insert new
    const res = await fetch(`${SB_URL}/rest/v1/burmese_app_writing_marks`, {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ character, attempt, passed }),
    });
    if (!res.ok) throw new Error("Save failed");
    const data = await res.json();
    return data[0];
  }
}

async function deleteMark(existingId) {
  const SB_URL = "https://ulgrfumbwjovbjzjiems.supabase.co";
  const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsZ3JmdW1id2pvdmJqemppZW1zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzIyNjcsImV4cCI6MjA4Mjk0ODI2N30.ix5Vh4Y3GXNbQbzVtTD_WSko0L3cr5q_eCnTuDEMh7M";
  await fetch(`${SB_URL}/rest/v1/burmese_app_writing_marks?id=eq.${existingId}`, {
    method: "DELETE",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
}

/* ── Canvas Cell ── */
function Cell({ char, showRef, checked, dbId, onToggle }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const SIZE = 120;

  const clearCanvas = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE);
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return {
      x: (t.clientX - rect.left) * (SIZE / rect.width),
      y: (t.clientY - rect.top) * (SIZE / rect.height)
    };
  };

  const start = (e) => {
    e.preventDefault();
    drawing.current = true;
    const ctx = canvasRef.current.getContext('2d');
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const p = getPos(e);
    ctx.strokeStyle = S.orange;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const end = () => { drawing.current = false; };

  return (
    <div style={{
      position: 'relative',
      background: checked ? 'rgba(107,184,122,.08)' : 'rgba(255,255,255,.02)',
      border: `1px solid ${checked ? 'rgba(107,184,122,.2)' : 'rgba(255,255,255,.06)'}`,
      borderRadius: 8, overflow: 'hidden', transition: 'all .2s',
    }}>
      {/* Background reference */}
      {showRef && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 56, color: 'rgba(245,230,200,.07)', fontWeight: 700,
          pointerEvents: 'none', zIndex: 0,
        }}>{char.char}</div>
      )}

      {/* Canvas */}
      <canvas ref={canvasRef} width={SIZE} height={SIZE}
        onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end}
        style={{
          width: '100%', aspectRatio: '1', display: 'block',
          cursor: 'crosshair', touchAction: 'none',
          position: 'relative', zIndex: 1,
        }}
      />

      {/* Checkbox — top right */}
      <button onClick={onToggle} style={{
        position: 'absolute', top: 4, right: 4, zIndex: 2,
        width: 18, height: 18, borderRadius: 4,
        border: `1.5px solid ${checked ? S.green : 'rgba(255,255,255,.15)'}`,
        background: checked ? S.green : 'rgba(0,0,0,.4)',
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 0, fontSize: 10, color: '#0E0E0E', fontWeight: 700,
      }}>{checked ? '✓' : ''}</button>

      {/* Clear — top left */}
      <button onClick={clearCanvas} style={{
        position: 'absolute', top: 4, left: 4, zIndex: 2,
        width: 16, height: 16, borderRadius: 3,
        border: 'none', background: 'rgba(0,0,0,.4)',
        cursor: 'pointer', color: '#555', fontSize: 8, padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>✕</button>
    </div>
  );
}

/* ── Progress Grid ── */
function ProgressView({ marks }) {
  const maxAttempt = Math.max(
    1,
    ...Object.keys(marks).map(k => parseInt(k.split('_')[1]) || 0)
  );

  const getMastery = (char) => {
    let p = 0, f = 0;
    for (let a = 1; a <= maxAttempt; a++) {
      const entry = marks[`${char}_${a}`];
      if (entry) { entry.passed ? p++ : f++; }
    }
    if (p + f === 0) return 'none';
    const ratio = p / (p + f);
    if (ratio >= 0.8) return 'mastered';
    if (ratio >= 0.5) return 'learning';
    return 'struggling';
  };

  const counts = { mastered: 0, learning: 0, struggling: 0, none: 0 };
  ALL_CHARS.forEach(c => { counts[getMastery(c.char)]++; });

  return (
    <div>
      <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>
        Mastery across {maxAttempt} attempt{maxAttempt > 1 ? 's' : ''}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        {[
          { l: 'Mastered (80%+)', c: S.green },
          { l: 'Learning (50%+)', c: S.gold },
          { l: 'Struggling', c: S.orange },
          { l: 'Not tried', c: '#333' },
        ].map((x, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: x.c }} />
            <span style={{ fontSize: 8, color: '#666' }}>{x.l}</span>
          </div>
        ))}
      </div>

      {/* Color grid */}
      {GROUPS.map(g => (
        <div key={g.name} style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 9, color: S.orange, fontWeight: 600, marginBottom: 4, paddingLeft: 2 }}>{g.name}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
            {g.chars.map(c => {
              const m = getMastery(c.char);
              const bg = m === 'mastered' ? S.green
                : m === 'learning' ? S.gold
                : m === 'struggling' ? S.orange
                : '#222';
              const tc = m === 'none' ? '#444' : '#0E0E0E';
              return (
                <div key={c.char} style={{
                  background: m === 'none' ? bg : `${bg}CC`,
                  borderRadius: 8, padding: '10px 4px', textAlign: 'center',
                  transition: 'background .3s',
                }}>
                  <div style={{ fontSize: 22, color: tc, fontWeight: 700 }}>{c.char}</div>
                  <div style={{ fontSize: 8, color: m === 'none' ? '#333' : 'rgba(14,14,14,.5)', marginTop: 2 }}>{c.devanagari}</div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Summary */}
      <div style={{
        display: 'flex', gap: 16, justifyContent: 'center', marginTop: 14,
        padding: '10px 0', borderTop: '1px solid rgba(255,255,255,.05)',
      }}>
        {[
          { l: 'Mastered', v: counts.mastered, c: S.green },
          { l: 'Learning', v: counts.learning, c: S.gold },
          { l: 'Struggling', v: counts.struggling, c: S.orange },
          { l: 'Not tried', v: counts.none, c: '#555' },
        ].map((s, i) => (
          <div key={i} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 8, color: '#555' }}>{s.l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main Section ── */
export default function WritingSection() {
  const [view, setView] = useState('practice');
  const [attempt, setAttempt] = useState(1);
  const [showRef, setShowRef] = useState(false);
  const [marks, setMarks] = useState({});     // { "က_1": { id: 5, passed: true }, ... }
  const [loading, setLoading] = useState(true);

  // Load marks from Supabase on mount
  useEffect(() => {
    loadMarks().then(m => { setMarks(m); setLoading(false); });
  }, []);

  const toggleMark = useCallback(async (charStr) => {
    const key = `${charStr}_${attempt}`;
    const existing = marks[key];

    if (existing) {
      // If currently checked, uncheck (delete from DB)
      if (existing.passed) {
        try {
          await deleteMark(existing.id);
          setMarks(prev => { const n = { ...prev }; delete n[key]; return n; });
        } catch {}
      } else {
        // Was unchecked entry — toggle to checked
        try {
          const row = await saveMark(charStr, attempt, true, existing.id);
          setMarks(prev => ({ ...prev, [key]: { id: row.id, passed: true } }));
        } catch {}
      }
    } else {
      // No entry — create as checked
      try {
        const row = await saveMark(charStr, attempt, true, null);
        setMarks(prev => ({ ...prev, [key]: { id: row.id, passed: true } }));
      } catch {}
    }
  }, [marks, attempt]);

  // Stats for current attempt
  const passed = ALL_CHARS.filter(c => marks[`${c.char}_${attempt}`]?.passed).length;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
        <div style={{ fontSize: 24, marginBottom: 8 }}>⏳</div>Loading progress…
      </div>
    );
  }

  return (
    <div>
      {/* View toggle */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        <Pill a={view === 'practice'} o={() => setView('practice')} c={S.purple}>✏️ Practice</Pill>
        <Pill a={view === 'progress'} o={() => setView('progress')} c={S.green}>📊 Progress</Pill>
      </div>

      {view === 'practice' && (
        <div>
          {/* Controls row */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 10, flexWrap: 'wrap', gap: 8,
          }}>
            {/* Reference toggle */}
            <button onClick={() => setShowRef(!showRef)} style={{
              padding: '4px 10px', borderRadius: 8, fontSize: 9,
              border: `1px solid ${showRef ? S.gold + '50' : 'rgba(255,255,255,.08)'}`,
              background: showRef ? `${S.gold}15` : 'transparent',
              color: showRef ? S.gold : '#555',
              cursor: 'pointer', fontFamily: 'inherit',
            }}>{showRef ? '👁 Hide' : '👁 Show'} reference</button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Stats */}
              <span style={{ fontSize: 10 }}>
                <span style={{ color: S.green, fontWeight: 700 }}>{passed}</span>
                <span style={{ color: '#444' }}>/{ALL_CHARS.length}</span>
              </span>

              {/* Attempt selector */}
              <div style={{ display: 'flex', gap: 2 }}>
                {[1, 2, 3, 4, 5].map(a => (
                  <button key={a} onClick={() => setAttempt(a)} style={{
                    width: 22, height: 22, borderRadius: 5, fontSize: 10, fontWeight: 600,
                    border: `1px solid ${attempt === a ? S.gold : 'rgba(255,255,255,.06)'}`,
                    background: attempt === a ? `${S.gold}20` : 'transparent',
                    color: attempt === a ? S.gold : '#444',
                    cursor: 'pointer', fontFamily: 'inherit', padding: 0,
                  }}>{a}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div style={{ height: 3, background: 'rgba(255,255,255,.05)', borderRadius: 2, marginBottom: 12 }}>
            <div style={{
              height: '100%', width: `${(passed / ALL_CHARS.length) * 100}%`,
              background: S.green, borderRadius: 2, transition: 'width .3s',
            }} />
          </div>

          {/* Grid */}
          {GROUPS.map(g => (
            <div key={g.name} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: S.orange, fontWeight: 600, marginBottom: 4, paddingLeft: 2 }}>{g.name}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
                {g.chars.map(c => {
                  const key = `${c.char}_${attempt}`;
                  const isChecked = marks[key]?.passed || false;
                  return (
                    <Cell
                      key={key}
                      char={c}
                      showRef={showRef}
                      checked={isChecked}
                      dbId={marks[key]?.id}
                      onToggle={() => toggleMark(c.char)}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'progress' && <ProgressView marks={marks} />}
    </div>
  );
}
