import { useState } from 'react';
import VirtueItem from './VirtueItem';
import VirtuesReference from './VirtuesReference';
import './Virtues.css';

/**
 * ظهر البطاقة لمن له «خواص السور»: تبويبان «تفسير | أسرار».
 * «تفسير» هو ظهر البطاقة كما كان (children)، و«أسرار» خواص آياتها ثم خواص سورها كاملة.
 * لا زرّ جديد على البطاقة: يُفتح بزرّ «i» نفسه (اختيار المالك، 2026-12-07).
 */
export default function VerseBackTabs({ virtues, children }) {
  const [tab, setTab] = useState('notes');
  const count = virtues.verses.length + virtues.whole.length;
  return (
    <div className="verse-back-tabs" dir="rtl">
      <div className="verse-back-tablist" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'notes'} className={`verse-back-tab ${tab === 'notes' ? 'is-on' : ''}`} onClick={() => setTab('notes')}>تفسير</button>
        <button type="button" role="tab" aria-selected={tab === 'virtues'} className={`verse-back-tab ${tab === 'virtues' ? 'is-on' : ''}`} onClick={() => setTab('virtues')}>أسرار ({count})</button>
      </div>
      {tab === 'notes' ? children : (
        <div className="verse-back-virtues" role="tabpanel">
          {virtues.verses.length > 0 && (
            <ul className="virtue-list">
              {virtues.verses.map((row, i) => <VirtueItem key={`v${i}`} row={row} showSurah />)}
            </ul>
          )}
          {virtues.whole.length > 0 && (
            <>
              {virtues.verses.length > 0 && <h3 className="virtue-group">عن السورة كاملة</h3>}
              <ul className="virtue-list">
                {virtues.whole.map((row, i) => <VirtueItem key={`w${i}`} row={row} showSurah />)}
              </ul>
            </>
          )}
          <VirtuesReference />
        </div>
      )}
    </div>
  );
}
