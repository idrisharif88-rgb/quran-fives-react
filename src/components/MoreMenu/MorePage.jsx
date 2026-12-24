import { useEffect, useState } from 'react';
import MoreMenuItemContent from './MoreMenuItemContent';
import MoreRows from './MoreRows';
import { MORE_MENU_ICONS } from './moreMenuIcons';
import { PLACE_GROUPS, SETTING_GROUPS, searchOptions, visibleGroups } from './moreMenuGroups';
import './MoreMenu.css';

const BACK = (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);

/**
 * صفحة «المزيد» (المالك، 2026-12-24، بدل القائمة الطويلة): بحث، ثم الأماكن أيقونات في أقسام،
 * ثم صفّ واحد للإعدادات. الرجوع: الإعدادات ← «المزيد» ← الرئيسية.
 * options: ما يُسمح به لهذا الحساب (moreMenuOptions).
 */
export default function MorePage({ options, labelOf, isOn, onPick, onClose, backRef }) {
  const [inSettings, setInSettings] = useState(false);
  const [text, setText] = useState('');
  const found = inSettings ? null : searchOptions(options, text);
  const rowProps = { labelOf, isOn, onPick };

  const back = inSettings ? () => setInSettings(false) : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const title = inSettings ? 'الإعدادات' : 'المزيد';
  return (
    <div className="more-page" role="dialog" aria-modal="true" aria-label={title} dir="rtl">
      <header className="more-bar">
        <button type="button" className="more-back" onClick={back} aria-label="رجوع">{BACK}</button>
        <h2>{title}</h2>
      </header>

      <div className="more-scroll" key={title}>
        {!inSettings && (
          <input
            type="search" className="more-search" placeholder="ابحث في المزيد" aria-label="ابحث في المزيد"
            value={text} onChange={(e) => setText(e.target.value)}
          />
        )}

        {inSettings && visibleGroups(SETTING_GROUPS, options).map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3>{g.title}</h3>
            <MoreRows options={g.options} {...rowProps} />
          </section>
        ))}

        {found && (found.length
          ? <MoreRows options={found} {...rowProps} />
          : <p className="more-none" role="status">لا نتائج</p>)}

        {!inSettings && !found && (
          <>
            {visibleGroups(PLACE_GROUPS, options).map((g) => (
              <section key={g.title} aria-label={g.title}>
                <h3>{g.title}</h3>
                <div className="more-grid">
                  {g.options.map((option) => (
                    <button key={option} type="button" className="more-tile" onClick={() => onPick(option)}>
                      <MoreMenuItemContent option={option} />
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <div className="more-rows more-settings">
              <button type="button" className="more-row" onClick={() => setInSettings(true)}>
                <span className="more-menu-icon">{MORE_MENU_ICONS.settings}</span>
                <span>الإعدادات<small>المظهر، الصوت، الحساب، المساعدة</small></span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
