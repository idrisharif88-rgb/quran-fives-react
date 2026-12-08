// ترويسات أمان لكل ردّ من الخادم. الخادم خلف nginx بـ HTTPS دائماً.
// - HSTS: المتصفح لا يكلّم النطاق إلا بـ HTTPS سنة كاملة.
// - nosniff: لا يخمّن المتصفح نوع الملف (ملف مرفوع لا يُنفَّذ كصفحة).
// - منع التأطير: لا تُعرض صفحة الحذف داخل موقع آخر يخدع المستخدم.
// - ردود /api بيانات لا صفحات: سياسة محتوى تمنع كل شيء.
// CORS يبقى مفتوحاً: الدخول بترويسة Authorization لا بكعكة، فلا تزوير طلبات عبر المواقع.
const COMMON = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

export function securityHeaders(req, res, next) {
  res.set(COMMON);
  res.set('Content-Security-Policy', req.path.startsWith('/api/')
    ? "default-src 'none'; frame-ancestors 'none'"
    : "frame-ancestors 'none'");
  next();
}
