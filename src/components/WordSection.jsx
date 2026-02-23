import { useState, useMemo } from 'react';
import { toDev } from '../services/transliterate';
import { S, Pill } from './shared';

export default function WordSection({ CONS, HUBS, onFiller }) {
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

/* ═══════ TREE ═══════ */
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

/* ═══════ LIST ═══════ */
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

/* ═══════ CARDS ═══════ */
function CardsView({ CONS, HUBS }) {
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
