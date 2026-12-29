// أوقات اليوم كما في تقويم الصائغ، مجموعة كما اعتمدها المالك في المعاينة. main: يدخل في «الوقت القادم»
export const PRAYER_GROUPS = [
  { title: 'الصبح', slots: [
    { id: 'imsak', name: 'الإمساك' }, { id: 'fajr', name: 'أذان الفجر', main: true }, { id: 'subh', name: 'صلاة الصبح' },
    { id: 'subhEnd', name: 'آخر فضيلة الصبح' }, { id: 'sunrise', name: 'الشروق', next: true }] },
  { title: 'الظهران', slots: [
    { id: 'zawal', name: 'الزوال' }, { id: 'dhuhr', name: 'أذان الظهر', main: true }, { id: 'asrFadl', name: 'أوّل فضيلة العصر' },
    { id: 'dhuhrEnd', name: 'آخر فضيلة الظهر' }, { id: 'asr', name: 'العصر', main: true }] },
  { title: 'العشاءان', slots: [
    { id: 'sunset', name: 'الغروب' }, { id: 'maghrib', name: 'أذان المغرب', main: true }, { id: 'isha', name: 'أوّل فضيلة العشاء', main: true }] },
  { title: 'الليل', slots: [{ id: 'midnight', name: 'منتصف الليل', next: true }, { id: 'sahar', name: 'السحر' }] },
  { title: 'القمر', slots: [{ id: 'moonrise', name: 'شروق القمر' }, { id: 'moonset', name: 'غروب القمر' }] },
];
export const PRAYER_SLOTS = PRAYER_GROUPS.flatMap((g) => g.slots);
export const slotName = (id) => PRAYER_SLOTS.find((s) => s.id === id)?.name ?? '';

export const ALERT_TYPES = {
  adhan: { name: 'أذان', hint: 'الأذان كاملاً' },
  alarm: { name: 'منبّه', hint: 'يرنّ حتى توقفه' },
  note: { name: 'إشعار', hint: 'نغمة قصيرة' },
  off: { name: 'بلا تنبيه', hint: '' },
};

// sound: ملفّ في android/app/src/main/res/raw. «من نغمات هاتفك» قناة لكلّ وقت، يختار المستخدم نغمتها من إعدادات أندرويد
export const ALERT_TONES = [
  { id: 'calm', name: 'نغمة هادئة', sound: 'tone_calm' },
  { id: 'bell', name: 'جرس', sound: 'tone_bell' },
  { id: 'birds', name: 'عصافير الصباح', sound: 'tone_birds' },
  { id: 'phone', name: 'من نغمات هاتفك', sound: '' },
];

// اختيار المالك (2026-12-29). يظهر المؤذّن حين يكون ملفّه في التطبيق (AndroidAlerts.hasSound)
export const ADHAN_VOICES = [
  { id: 'a1', name: 'شبر معله', from: 'مرقد الإمام علي', sound: 'adhan_1' },
  { id: 'a2', name: 'محمد عنوز', from: 'مرقد الإمام علي', sound: 'adhan_2' },
  { id: 'a3', name: 'حسين الحكيم', from: 'مرقد الإمام علي', sound: 'adhan_3' },
  { id: 'a4', name: 'أسامة الكربلائي', from: 'مرقد الإمام الحسين', sound: 'adhan_4' },
  { id: 'a5', name: 'مصطفى الصراف', from: 'مرقد الإمام الحسين', sound: 'adhan_5' },
  { id: 'a6', name: 'عادل الكربلائي', from: 'مرقد الإمام الحسين', sound: 'adhan_6' },
];
