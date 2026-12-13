import { useEffect, useState } from 'react';
import { fetchAgentSettings, saveAgentSettings, AGENT_ERROR_TEXT } from '../../utils/agentApi';

// إعدادات المالك: النموذج (من قائمة Google الحيّة)، الحدّ اليومي لكل مستخدم، واستهلاك الشهر.
// التكلفة الدقيقة في Google AI Studio ← Spend؛ هنا الأسئلة والرموز.
const fmt = (n) => Number(n || 0).toLocaleString('en');
// التفكير يُحسب رموز إخراج: أدنى = أرخص وأسرع، عالٍ = أدقّ في الأسئلة الصعبة
const THINKING = [['', 'افتراضي'], ['minimal', 'أدنى'], ['low', 'منخفض'], ['medium', 'متوسط'], ['high', 'عالٍ']];

export default function AgentSettings() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchAgentSettings(ctrl.signal).then(setData).catch((e) => { if (e.name !== 'AbortError') setError(AGENT_ERROR_TEXT[e.kind] || AGENT_ERROR_TEXT.error); });
    return () => ctrl.abort();
  }, []);

  const save = async (patch) => {
    setSaving(true);
    setError('');
    try {
      const { settings, sections, content } = await saveAgentSettings(patch);
      setData((d) => ({ ...d, settings, sections, ...(content ? { content } : {}) }));
    } catch (e) { setError(AGENT_ERROR_TEXT[e.kind] || AGENT_ERROR_TEXT.error); }
    setSaving(false);
  };

  if (!data) return <div className="agent-settings"><p className="agent-muted">{error || 'يُحمَّل…'}</p></div>;
  const { settings, usage } = data;
  // النموذج المحفوظ يبقى ظاهراً ولو لم يعد في قائمة Google
  const listed = data.models.some((m) => m.id === settings.model) || settings.model === 'auto' ? data.models : [{ id: settings.model, name: settings.model }, ...data.models];
  const auto = data.auto ? [{ id: 'auto', name: `تلقائي — ${data.auto.first} ثم ${data.auto.then}` }] : [];
  const models = [...auto, ...listed];
  const limit = settings.dailyLimit;

  return (
    <div className="agent-settings">
      {!data.keySet && <p className="agent-msg-error" role="alert">لا مفتاح Gemini على الخادم: المساعد متوقّف.</p>}
      {error && <p className="agent-msg-error" role="alert">{error}</p>}

      <section className="agent-panel">
        <h3>النموذج</h3>
        <div className="agent-models">
          {models.map((m) => (
            <label key={m.id} className="agent-model">
              <input type="radio" name="agent-model" checked={m.id === settings.model} disabled={saving} onChange={() => save({ model: m.id })} />
              <span>{m.name}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="agent-panel">
        <h3>مستوى التفكير</h3>
        <div className="agent-chips">
          {THINKING.map(([id, label]) => (
            <button type="button" key={id || 'default'} className={`agent-level${(settings.thinkingLevel || '') === id ? ' is-on' : ''}`} aria-pressed={(settings.thinkingLevel || '') === id} disabled={saving} onClick={() => save({ thinkingLevel: id })}>{label}</button>
          ))}
        </div>
        <p className="agent-muted">التفكير يُحسب رموز إخراج: الأدنى أرخص وأسرع، والعالي للأسئلة الصعبة.</p>
      </section>

      <section className="agent-panel">
        <h3>الحدّ اليومي لكل مستخدم</h3>
        <div className="agent-stepper">
          <button type="button" aria-label="أقل" disabled={saving || limit <= 0} onClick={() => save({ dailyLimit: Math.max(0, limit - 5) })}>−</button>
          <span><b>{limit || '∞'}</b> {limit ? 'سؤالاً' : 'بلا حدّ'}</span>
          <button type="button" aria-label="أكثر" disabled={saving || limit >= 500} onClick={() => save({ dailyLimit: Math.min(500, limit + 5) })}>+</button>
        </div>
        <p className="agent-muted">أنت بلا حدّ.</p>
      </section>

      {data.content && (
        <section className="agent-panel">
          <h3>ما يراه المساعد من محتوى التطبيق</h3>
          <p className="agent-muted">المطفأ لا يُعطى للمساعد أصلاً. والمفتوح لا يتخطّى إذن كل مستخدم.</p>
          {data.content.map((x) => (
            <label key={x.id} className="agent-switch">
              <span>{x.label}</span>
              <input type="checkbox" role="switch" checked={x.on} disabled={saving} onChange={() => save({ contentSections: { [x.id]: !x.on } })} />
            </label>
          ))}
        </section>
      )}

      <section className="agent-panel">
        <h3>ما يراه المساعد من بياناتي</h3>
        <p className="agent-muted">المفتوح وحده يُقرأ ويُرسل إلى Gemini مع السؤال.</p>
        {data.sections.map((x) => (
          <label key={x.id} className="agent-switch">
            <span>{x.label}</span>
            <input type="checkbox" role="switch" checked={x.on} disabled={saving} onChange={() => save({ dataSections: { [x.id]: !x.on } })} />
          </label>
        ))}
      </section>

      <section className="agent-panel">
        <h3>الاستهلاك — {usage.month}</h3>
        <div className="agent-row"><span>الأسئلة</span><b>{fmt(usage.total.questions)}</b></div>
        <div className="agent-row"><span>رموز الإدخال / الإخراج</span><b>{fmt(usage.total.input)} / {fmt(usage.total.output)}</b></div>
        {Object.entries(usage.models || {}).map(([id, t]) => (
          <div key={id} className="agent-row agent-row-user"><span dir="ltr">{id}</span><b>{fmt(t.input)} / {fmt(t.output)}</b></div>
        ))}
        {usage.users.map((u) => (
          <div key={u.user} className="agent-row agent-row-user"><span dir="ltr">{u.user}</span><b>{fmt(u.questions)}</b></div>
        ))}
        <p className="agent-muted">التكلفة الدقيقة: Google AI Studio ← Spend</p>
      </section>

      <p className="agent-muted">من يستخدم المساعد: «المستخدمون» ← صفحة الحساب ← «المساعد».</p>
    </div>
  );
}
