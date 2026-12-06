import Switch from './Switch';
import { CHEVRON } from './icons';
import { avatarOf, userSubtitle } from '../../utils/adminUsersView';

// سطر حساب: الصورة والاسم والبريد وحالته؛ الضغط يفتح صفحته، والمفتاح يشغّل مزامنته أو يوقفها.
export default function AdminUserRow({ user, busy, onOpen, onSync }) {
  const { initial, tint } = avatarOf(user);
  return (
    <li className={`admin-row${user.approved ? '' : ' is-waiting'}`}>
      <span className="admin-avatar" style={{ background: tint }} aria-hidden="true">{initial}</span>
      <button type="button" className="admin-row-main" onClick={onOpen}>
        <span className="admin-row-name">{user.name || user.user}</span>
        <span className="admin-row-email" dir="ltr">{user.user}</span>
        <span className="admin-row-sub">{userSubtitle(user)}</span>
      </button>
      {!user.admin && (
        <Switch checked={Boolean(user.approved)} disabled={busy} label={`مزامنة ${user.name || user.user}`} onChange={onSync} />
      )}
      <span className="admin-row-chevron" aria-hidden="true">{CHEVRON}</span>
    </li>
  );
}
