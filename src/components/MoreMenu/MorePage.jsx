import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import MoreMenuItemContent from './MoreMenuItemContent';
import MoreRows from './MoreRows';
import PageHeader from './PageHeader';
import { MORE_MENU_ICONS } from './moreMenuIcons';
import { PLACE_GROUPS, SETTING_GROUPS, searchOptions, visibleGroups } from './moreMenuGroups';
import './MoreMenu.css';

/**
 * صفحة «المزيد» (المالك، 2026-12-24، بدل القائمة الطويلة): بحث، ثم الأماكن أيقونات في أقسام،
 * ثم صفّ واحد للإعدادات. الرجوع: الإعدادات ← «المزيد» ← الرئيسية.
 * view: أين كان المستخدم قبل أن يفتح خياراً { inSettings, text, scroll } (useMoreTrail)؛ onPick(option, view).
 * options: ما يُسمح به لهذا الحساب (moreMenuOptions).
 */
export default function MorePage({ options, labelOf, isOn, onPick, onClose, backRef, view }) {
  const [inSettings, setInSettings] = useState(view.inSettings);
  const [text, setText] = useState(view.text);
  const scrollRef = useRef(null);
  const found = inSettings ? null : searchOptions(options, text);
  const pick = (option) => onPick(option, { inSettings, text, scroll: scrollRef.current.scrollTop });
  const rowProps = { labelOf, isOn, onPick: pick };

  useLayoutEffect(() => { scrollRef.current.scrollTop = view.scroll; }, [view]);

  const back = inSettings ? () => setInSettings(false) : onClose;
  useEffect(() => {
    if (!backRef) return undefined;
    backRef.current = back;
    return () => { if (backRef.current === back) backRef.current = null; };
  });

  const title = inSettings ? 'الإعدادات' : 'المزيد';
  return (
    <div className="more-page" role="dialog" aria-modal="true" aria-label={title} dir="rtl">
      <PageHeader title={title} onBack={back} />

      <div className="more-scroll" key={title} ref={scrollRef}>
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
                    <button key={option} type="button" className="more-tile" onClick={() => pick(option)}>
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
