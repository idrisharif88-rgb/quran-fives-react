import { hijriFromTable } from './hijriDate';

// صياغة التاريخ الهجري للعرض. نُقلت من App.jsx كما هي (2026-12-22).
const HIJRI_MONTHS_AR = ['محرم','صفر','ربيع الأول','ربيع الثاني','جمادى الأولى','جمادى الثانية','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
const HIJRI_WEEKDAYS_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

// تقويم أم القرى الدقيق المدمج في النظام (بلا انحراف، يصحّح خطأ ±يوم في التقريب القديم)
const HIJRI_UMALQURA_FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric', month: 'numeric', year: 'numeric',
});

// الهجري من جدول بدايات الأشهر المعتمد أوّلاً؛ خارجه تقويم أم القرى
export function calcHijriOffline(date) {
  let day, month, year;
  const approved = hijriFromTable(date);
  if (approved) ({ day, month, year } = approved);
  else try {
    const parts = HIJRI_UMALQURA_FMT.formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t)?.value;
    day = parseInt(get('day'), 10);
    month = parseInt(get('month'), 10); // 1..12
    year = parseInt(get('year'), 10);
  } catch {
    // احتياط لبيئة لا تدعم التقويم: تقريب بسيط
    const diffDays = Math.round((date.getTime() - new Date(2024, 6, 7).getTime()) / 86400000);
    const mc = Math.floor(diffDays / 29.530588853);
    day = Math.max(1, Math.floor((diffDays / 29.530588853 - mc) * 29.530588853) + 1);
    month = ((mc % 12) + 12) % 12 + 1;
    year = 1446 + Math.floor(mc / 12);
  }
  const dayName = HIJRI_WEEKDAYS_AR[date.getDay()].replace('ال', '').trim();
  return [dayName, String(day), HIJRI_MONTHS_AR[month - 1], String(year)];
}

export function formatHijriTimestamp(ms) {
  const d = new Date(ms);
  const [dayName, day, month, year] = calcHijriOffline(d);
  const hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'م' : 'ص';
  const hour12 = hours % 12 || 12;
  return `${dayName} ${day} ${month} ${year} — ${hour12}:${minutes} ${period}`;
}

/** «الأحد 12 رجب 1448» */
export function formatHijriDay(ms) {
  const d = new Date(ms);
  const [, day, month, year] = calcHijriOffline(d);
  return `${HIJRI_WEEKDAYS_AR[d.getDay()]} ${day} ${month} ${year}`;
}
