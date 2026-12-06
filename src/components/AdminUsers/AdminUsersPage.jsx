import { useEffect, useState } from 'react';
import useAdminUsers from '../../hooks/useAdminUsers';
import { USER_FILTERS, viewUsers } from '../../utils/adminUsersView';
import AdminUserRow from './AdminUserRow';
import AdminUserDetail from './AdminUserDetail';
import { BACK, SEARCH, CLEAR } from './icons';
import './AdminUsersPage.css';

/**
 * «المستخدمون» للمشرف: صفحة كاملة. بحث بالاسم أو البريد، وتصفية، والمنتظرون أوّلاً.
 * مفتاح المزامنة هو الموافقة (approved): إيقافه يوقف المزامنة فقط، وبياناته تبقى.
 * الضغط على حساب يفتح صفحته (المزامنة والصلاحيات). backRef: رجوع الهاتف يغلق صفحة الحساب أوّلاً.
 */
export default function AdminUsersPage({ onClose, formatTime, backRef }) {
  const { users, error, busyUser, setApproval, setPermission } = useAdminUsers();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [openUser, setOpenUser] = useState(null);
  const selected = users?.find((u) => u.user === openUser) || null;

  useEffect(() => {
    if (!backRef || !selected) return undefined;
    const close = () => setOpenUser(null);
    backRef.current = close;
    return () => { if (backRef.current === close) backRef.current = null; };
  }, [backRef, selected]);

  const waitingTotal = users ? users.filter((u) => !u.approved).length : 0;
  const { sections, counts } = viewUsers(users, query, filter);

  return (
    <div className="admin-page" role="dialog" aria-modal="true" aria-label="المستخدمون" dir="rtl">
      {selected ? (
        <AdminUserDetail
          user={selected}
          busy={busyUser === selected.user}
          formatTime={formatTime}
          onBack={() => setOpenUser(null)}
          onSync={(on) => setApproval(selected.user, on)}
          onPermission={(key, on) => setPermission(selected.user, key, on)}
        />
      ) : (
        <>
          <header className="admin-bar">
            <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="رجوع">{BACK}</button>
            <div>
              <h2 className="admin-title">المستخدمون</h2>
              {users && (
                <span className="admin-summary">
                  {users.length} حساب · {waitingTotal ? `${waitingTotal} بانتظارك` : 'لا أحد ينتظر'}
                </span>
              )}
            </div>
          </header>
          <div className="admin-search">
            <span className="admin-search-icon">{SEARCH}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم أو البريد"
              aria-label="ابحث بالاسم أو البريد"
              autoComplete="off"
              dir="auto"
            />
            {query && <button type="button" className="admin-icon-btn is-small" onClick={() => setQuery('')} aria-label="امسح البحث">{CLEAR}</button>}
          </div>
          <div className="admin-chips" role="group" aria-label="تصفية">
            {USER_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`admin-chip${filter === key ? ' is-on' : ''}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label} <span className="admin-chip-count">{counts[key]}</span>
              </button>
            ))}
          </div>
          <div className="admin-scroll">
            {error && <p className="admin-error" role="alert">{error}</p>}
            {!users && !error && <p className="admin-empty">جارٍ التحميل…</p>}
            {users && !sections.length && (
              <div className="admin-empty">
                <strong>{query ? 'لا أحد بهذا الاسم' : 'لا حسابات هنا'}</strong>
                {query && <span>جرّب جزءاً من البريد أو الاسم.</span>}
              </div>
            )}
            {sections.map((section) => (
              <section key={section.key}>
                <h3 className="admin-section-title">{section.title}</h3>
                <ul className="admin-card">
                  {section.users.map((u) => (
                    <AdminUserRow
                      key={u.user}
                      user={u}
                      busy={busyUser === u.user}
                      onOpen={() => setOpenUser(u.user)}
                      onSync={(on) => setApproval(u.user, on)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
