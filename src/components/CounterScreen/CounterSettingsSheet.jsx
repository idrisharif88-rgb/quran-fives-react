import CounterRangePicker from '../CounterRange/CounterRangePicker';
import './CounterSettingsSheet.css';

// «إعدادات العدادات»: هدف ساعة الحفظ، قائمة العدادات، وتعديل العدّاد النشط.
// نُقلت من App.jsx كما هي (الخطوة 1 من تقسيمه، 2026-12-21).
export default function CounterSettingsSheet({
  stopwatchTargetInput,
  setStopwatchTargetInput,
  setStopwatchTargetSeconds,
  applyStopwatchTarget,
  handleAddNightCounter,
  nightCounters,
  activeNightCounterId,
  handleEditNightCounter,
  handleResetNightCounter,
  handleDeleteNightCounter,
  activeNightCounter,
  counterRangeEdit,
  nightCounterNameInput,
  setNightCounterNameInput,
  applyNightCounterInputs,
  nightCounterValueInput,
  nightCounterLimitInput,
  mainKeyboard,
  setIsNightCounterSettingsOpen,
}) {
  return (
    <div className="session-overlay cs-overlay" dir="rtl">
      <div className="session-card cs-card">
        <h2 className="session-title cs-title">إعدادات العدادات</h2>

        <div className="cs-box cs-box-target">
          <label className="cs-label cs-label-target">
            الهدف لكل صفحة في ساعة الحفظ (بالثواني)
          </label>
          <div className="cs-inline">
            <input
              type="text"
              inputMode="numeric"
              className="night-counter-input"
              value={stopwatchTargetInput}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, '');
                setStopwatchTargetInput(raw);
                const n = parseInt(raw, 10);
                if (Number.isFinite(n) && n >= 1) setStopwatchTargetSeconds(Math.min(n, 600));
              }}
              onBlur={applyStopwatchTarget}
              onKeyDown={(e) => { if (e.key === 'Enter') applyStopwatchTarget(); }}
              placeholder="60"
            />
            <span className="cs-unit">ثانية</span>
          </div>
          <p className="cs-note">
            أخضر أقل من 80% من الهدف · برتقالي 80%–100% · أحمر فوق الهدف
          </p>
        </div>
    
        <div className="night-counter-manager-header cs-gap-15">
          <div className="night-counter-manager-title">قائمة العدادات</div>
          <button
            type="button"
            className="night-counter-manager-add"
            onClick={handleAddNightCounter}
          >
            إضافة عداد
          </button>
        </div>
    
        <div className="night-counter-manager-list cs-gap-20">
          {nightCounters.map(counter => {
            const isActiveCounter = counter.id === activeNightCounterId;
            return (
              <div
                key={`manager-${counter.id}`}
                className={`night-counter-manager-card ${isActiveCounter ? 'active' : ''}`}
              >
                <div className="night-counter-manager-card-head">
                  <div className="night-counter-manager-name">
                    {counter.name || 'عداد'}
                  </div>
                  {isActiveCounter && (
                    <span className="night-counter-manager-badge">نشط</span>
                  )}
                </div>
                <div className="night-counter-manager-meta">
                  <span>العد الحالي: {counter.value}</span>
                  <span>الحد: {Number.isInteger(counter.limit) ? counter.limit : '-'}</span>
                </div>
                <div className="night-counter-manager-actions">
                  <button
                    type="button"
                    className="night-counter-manager-btn primary"
                    onClick={() => handleEditNightCounter(counter.id)}
                    title="تعديل وتنشيط"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm2.92 2.83H5v-.92l9.06-9.06.92.92L5.92 20.08zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.12 1.12 3.75 3.75 1.12-1.12z"/>
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="night-counter-manager-btn"
                    onClick={() => handleResetNightCounter(counter.id)}
                    title="تصفير"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 5V2L7 7l5 5V8c2.97 0 5.44 2.16 5.91 5h2.02A8.004 8.004 0 0 0 12 5zm-5.91 6H4.07A8.004 8.004 0 0 0 12 19v3l5-5-5-5v3c-2.97 0-5.44-2.16-5.91-5z"/>
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="night-counter-manager-btn danger"
                    onClick={() => handleDeleteNightCounter(counter.id)}
                    disabled={nightCounters.length <= 1}
                    title="حذف"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"/>
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
    
        <div className="cs-box cs-box-editor">
          <div className="night-counter-editor-label cs-gap-10">
            تعديل: <strong className="cs-strong">{activeNightCounter?.name || 'عداد'}</strong>
          </div>
          <CounterRangePicker key={activeNightCounterId} initial={counterRangeEdit.initial} onFill={counterRangeEdit.fill} />
      
          <div className="settings-row cs-gap-10">
            <div className="cs-full">
              <label className="cs-label">الاسم</label>
              <input
                type="text"
                className="night-counter-input"
                value={nightCounterNameInput}
                onChange={(e) => setNightCounterNameInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyNightCounterInputs()}
                placeholder="اسم العداد"
              />
            </div>
          </div>
      
          <div className="settings-row night-counter-numbers cs-gap-15">
            <div>
              <label className="cs-label">العدد الحالي</label>
              <input
                type="text"
                placeholder="العدد"
                value={nightCounterValueInput}
                {...mainKeyboard.getInputProps('counterValue', { className: 'night-counter-input' })}
              />
            </div>
            <div>
              <label className="cs-label">الهدف (اختياري)</label>
              <input
                type="text"
                placeholder="الحد"
                value={nightCounterLimitInput}
                {...mainKeyboard.getInputProps('counterLimit', { className: 'night-counter-input' })}
              />
            </div>
          </div>
      
          <button
            type="button"
            className="night-counter-apply cs-full"
            onClick={applyNightCounterInputs}
          >
            حفظ التعديلات
          </button>
        </div>

        <div className="cs-close-row">
          <button
            type="button"
            className="khmasiyat-quiz-btn secondary cs-close"
            onClick={() => setIsNightCounterSettingsOpen(false)}
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
}
