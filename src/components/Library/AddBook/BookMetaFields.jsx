// حقول بيانات الكتاب: العنوان، المؤلف، القسم، خاصّ — في الإضافة وفي «عدّل البيانات»
export default function BookMetaFields({ meta, onChange, sections }) {
  const set = (k) => (e) => onChange({ ...meta, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div className="addbook-fields">
      <label className="addbook-label">العنوان
        <input className="addbook-input" value={meta.title} onChange={set('title')} maxLength={200} dir="rtl" />
      </label>
      <label className="addbook-label">المؤلف
        <input className="addbook-input" value={meta.author} onChange={set('author')} maxLength={200} dir="rtl" />
      </label>
      <label className="addbook-label">القسم
        <select className="addbook-input" value={meta.section} onChange={set('section')}>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="addbook-switch">
        <span>خاصّ — لي وحدي</span>
        <input type="checkbox" role="switch" checked={meta.isPrivate} onChange={set('isPrivate')} />
      </label>
      {!meta.isPrivate && <p className="addbook-hint">يظهر لكل من فتحتَ له المكتبة.</p>}
    </div>
  );
}
