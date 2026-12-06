// صلاحيات يمنحها المشرف لكل حساب في «المستخدمون»: المفتاح كما يحفظه الخادم، والاسم، وسطر يشرحها.
export const ADMIN_PERMISSIONS = [
  { key: 'hifzCustomStart', label: 'حفظ من آية محدّدة', hint: 'يختار آية البداية في الحفظ' },
  { key: 'hifzExtraPortion', label: 'فتح ورد الغد في اليوم نفسه', hint: 'بعد إتمام ورد اليوم' },
  { key: 'sectionSwitch', label: 'التنقّل بين الحفظ والخماسيات', hint: 'دون تسجيل خروج' },
  { key: 'googleBackup', label: 'نسخ جوجل درايف', hint: 'نسخة يومية في حسابه' },
  { key: 'library', label: 'المكتبة', hint: 'البحث في الكتب' },
  { key: 'qummi', label: 'تفسير القمي', hint: 'يظهر في صفحة التفسير' },
];
