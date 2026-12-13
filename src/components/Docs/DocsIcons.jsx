// أيقونات «وثائقي»: خطّ عريض مدوّر بلا إطار (أسلوب التطبيق)
const svg = (children, size = 24) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const BackIcon = () => svg(<path d="m9 18 6-6-6-6" />, 26);
export const PlusIcon = () => svg(<path d="M12 5v14M5 12h14" />, 28);
export const MoreIcon = () => svg(<><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></>, 26);
export const FileIcon = () => svg(<><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6" /></>, 26);
export const PhotoIcon = () => svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 17-6-6-9 9" /></>, 26);
export const CameraIcon = () => svg(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, 26);
export const ShareIcon = () => svg(<><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>);
export const TextIcon = () => svg(<path d="M4 6h16M4 12h10M4 18h7" />);
export const DownloadIcon = () => svg(<path d="M12 3v12M7 10l5 5 5-5M5 21h14" />);
export const StarIcon = () => <svg viewBox="0 0 18 18" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M9 1.5 L11 7 L16.5 9 L11 11 L9 16.5 L7 11 L1.5 9 L7 7 Z" /></svg>;
