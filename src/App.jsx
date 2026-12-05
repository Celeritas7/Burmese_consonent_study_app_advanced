import { useState, useEffect } from 'react';
import { study } from './services/supabase';
import { accessMessage } from './services/technical-study.mjs';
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
  const client=study();
  const [snapshot,setSnapshot]=useState(()=>client.state());
  useEffect(() => {
    const unsubscribe=client.subscribe(setSnapshot);
    client.loadCatalogue().catch(()=>{});
    return unsubscribe;
  },[client]);
  const data=snapshot.catalogue&&(()=>{
    const {consonants,words}=snapshot.catalogue;
    const grouped=buildGroups(consonants,words);
    const sentences=words.filter(word=>word.sentence&&word.sentence.trim()).map(word=>({
      id:word.id,burmese:word.burmese_word,meaning:word.english_meaning||'',sentence:word.sentence,hint:word.hint||''
    }));
    return {...grouped,sentences,allWords:words};
  })();

  async function markFiller(wordId, wordText) {
    if (!confirm(`Mark "${wordText}" as filler?\nIt will be excluded from grouping.`)) return;
    try {
      await client.markFiller(wordId);
    } catch (err) {
      alert(accessMessage(err));
    }
  }
  return {data,loading:!data&&!snapshot.error,error:snapshot.error,markFiller,snapshot,client};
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
  const { data, loading, error, markFiller, snapshot, client } = useSupabaseData();
  const [section, setSection] = useState(null);
  const exportWriting=()=>{
    try{
      const backup=client.exportRecovery();
      if(backup.storageReadErrors.length)alert('Some stored recovery data could not be read. This export includes available handwriting and identifies the missing portions. Existing stored records remain untouched.');
      const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='burmese-private-writing.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(cause){alert(accessMessage(cause));}
  };
  const retryUnsent=async()=>{
    try{for(const op of snapshot.pending.filter(item=>['prepared','blocked'].includes(item.status)))await client.retry(op.id);}
    catch(cause){alert(accessMessage(cause));}
  };

  return (
    <div style={{
      background: '#0E0E0E', minHeight: '100vh', color: '#F5E6C8',
      fontFamily: "'Noto Sans Myanmar','Noto Sans Devanagari',system-ui,sans-serif",
      padding: '14px 16px', maxWidth: 900, margin: '0 auto'
    }}>
      <div role="status" aria-live="polite" style={{fontSize:12,padding:'10px 0',lineHeight:1.7}}>
        <a href="technical-connect.html" style={{color:S.gold}}>Burmese sign-in</a>{' · '}
        <button onClick={()=>client.loadCatalogue().catch(()=>{})}>Reload access</button>{' '}
        {snapshot.owner&&<button onClick={exportWriting}>Export retained writing</button>}
        <div>{error||(snapshot.owner?'Signed in to Burmese study.':'Verifying Burmese access…')}</div>
        {snapshot.pending.length>0&&<div>
          {snapshot.pending.length} pending change(s) retained for this account.{' '}
          <button onClick={()=>client.checkPending().catch(()=>{})}>Check pending changes</button>{' '}
          {snapshot.pending.some(op=>['prepared','blocked'].includes(op.status))&&<button onClick={retryUnsent}>Retry unsent changes</button>}
        </div>}
      </div>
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
