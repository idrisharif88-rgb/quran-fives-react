// رمز خطأ قراءة Gemini للتطبيق: 429 مشغول، 404 النموذج أُوقف (gemini-2.5-pro، تجربة 2026-12-14)، وغير ذلك فشل عام
export const ocrErrorCode = (e) => (e?.status === 429 ? 'ocr-busy' : e?.status === 404 ? 'model-gone' : 'ocr');
