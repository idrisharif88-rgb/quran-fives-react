import Switch from './Switch';
import { BACK } from './icons';
import { ADMIN_PERMISSIONS } from '../../constants/adminPermissions';
import { avatarOf } from '../../utils/adminUsersView';

// صفحة حساب واحد: بطاقته، ومفتاح المزامنة (الموافقة)، والصلاحيات مفاتيحَ تشغيل.
export default function AdminUserDetail({ user, busy, formatTime, onBack, onSync, onPermission }) {
  const { initial, tint } = avatarOf(user);
  return (
    <>
      <header className="admin-bar">
        <button type="button" className="admin-icon-btn" onClick={onBack} aria-label="رجوع إلى المستخدمين">{BACK}</button>
        <h2 className="admin-title">الحساب</h2>
      </header>
      <div className="admin-scroll">
        <section className="admin-profile">
          <span className="admin-avatar is-big" style={{ background: tint }} aria-hidden="true">{initial}</span>
          <h3 className="admin-profile-name">{user.name || user.user}{user.admin ? ' (أنت — المشرف)' : ''}</h3>
          <span className="admin-profile-email" dir="ltr">{user.user}</span>
          <span className={`admin-pill${user.approved ? ' is-on' : ''}`}>{user.approved ? 'نشط · يزامن' : 'بانتظار الموافقة'}</span>
          {user.createdAt && <span className="admin-profile-date">سجّل: {formatTime(user.createdAt)}</span>}
        </section>
        {!user.admin && (
          <>
            <ul className="admin-card">
              <li className="admin-setting">
                <span className="admin-setting-text">
                  <span className="admin-setting-label">المزامنة</span>
                  <span className="admin-setting-hint">{user.approved ? 'تعمل: بياناته تُحفظ على الخادم' : 'متوقّفة: شغّلها لتبدأ مزامنته'}</span>
                </span>
                <Switch checked={Boolean(user.approved)} disabled={busy} label="المزامنة" onChange={onSync} />
              </li>
            </ul>
            <h3 className="admin-section-title">الصلاحيات</h3>
            <ul className="admin-card">
              {ADMIN_PERMISSIONS.map(({ key, label, hint }) => (
                <li key={key} className="admin-setting">
                  <span className="admin-setting-text">
                    <span className="admin-setting-label">{label}</span>
                    <span className="admin-setting-hint">{hint}</span>
                  </span>
                  <Switch checked={Boolean(user[key])} disabled={busy} label={label} onChange={(on) => onPermission(key, on)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
