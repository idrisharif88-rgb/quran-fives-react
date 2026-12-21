// لوحة «الخط» تحت زرّ «المزيد»: الحجم والنوع والسماكة واللون. نُقلت من App.jsx (2026-12-21).
const FONT_COLORS = ['#000000', 'darkgreen', '#d9534f', '#007bff', '#ffffff', '#be185d', '#b45309'];

export default function FontMenu({ fontSize, setFontSize, fontFamily, setFontFamily, fontWeight, setFontWeight, fontColor, setFontColor }) {
  return (
    <div className="settings-popover more-menu-settings">
      <div className="settings-row font-size-ctrl">
        <button type="button" onClick={() => setFontSize(s => Math.max(16, s - 2))}>-</button>
        <span>{fontSize}</span>
        <button type="button" onClick={() => setFontSize(s => Math.min(100, s + 2))}>+</button>
      </div>
      <div className="settings-row">
        <select className="font-family-select" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
          <option value="'Tajawal', sans-serif">تجوال</option>
          <option value="'Amiri Quran', serif">أميري قرآني</option>
          <option value="'Scheherazade New', serif">شهرزاد</option>
          <option value="'Noto Naskh Arabic', serif">نوتو نسخ</option>
          <option value="'Amiri', serif">أميري (عادي)</option>
        </select>
      </div>
      <div className="segmented-control">
        <button type="button" className={fontWeight === 'normal' ? 'active' : ''} onClick={() => setFontWeight('normal')}>عادي</button>
        <button type="button" className={fontWeight === 'bold' ? 'active' : ''} onClick={() => setFontWeight('bold')}>عريض</button>
      </div>
      <div className="settings-row colors-row">
        {FONT_COLORS.map(c => (
          <button
            key={c}
            style={{ backgroundColor: c, border: c === '#ffffff' && fontColor !== '#ffffff' ? '1px solid #ccc' : '' }}
            className={`color-btn ${fontColor === c ? 'active' : ''}`}
            onClick={() => setFontColor(c)}
          />
        ))}
      </div>
    </div>
  );
}
