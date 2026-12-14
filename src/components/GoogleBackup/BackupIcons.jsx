// أيقونات قسم جوجل درايف: خط عريض مستدير بلا إطار (أسلوب التطبيق)
const svg = (d) => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const SaveIcon = () => svg(<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />);
export const RestoreIcon = () => svg(<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />);
export const EyeIcon = () => svg(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
export const UnlinkIcon = () => svg(<path d="M6 6l12 12M18 6L6 18" />);
