// أيقونات «مواقيت الصلاة»: خطوط بسماكة أيقونات التطبيق
const icon = (d, size = 24) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const PRAYER_ICONS = {
  adhan: icon(<path d="M4 21V11a8 8 0 0 1 16 0v10M2 21h20M12 3V1M10 21v-5a2 2 0 0 1 4 0v5" />),
  alarm: icon(<><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M4 5l3-2.5M20 5l-3-2.5" /></>),
  note: icon(<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />),
  off: icon(<path d="M6 16V11a6 6 0 0 1 9-5M18 11v5l2 2H8M10 21h4M4 3l16 18" />),
  pin: icon(<><path d="M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.3" /></>, 20),
  play: <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z" /></svg>,
  stop: <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3" /></svg>,
  right: icon(<path d="m9 5 7 7-7 7" />),
  left: icon(<path d="m15 5-7 7 7 7" />),
};
