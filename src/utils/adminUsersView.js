import { ADMIN_PERMISSIONS } from '../constants/adminPermissions';

// تجهيز قائمة «المستخدمون»: بحث بالاسم أو البريد، وتصفية (الكل / بانتظار / نشط)،
// والمنتظرون في قسم أوّل. «نشط» = المزامنة مفعّلة (approved).
export const USER_FILTERS = [
  { key: 'all', label: 'الكل' },
  { key: 'waiting', label: 'بانتظار' },
  { key: 'active', label: 'نشط' },
];

const norm = (v) => String(v || '').trim().toLowerCase();

export function matchesQuery(user, query) {
  const q = norm(query);
  return !q || norm(user.name).includes(q) || norm(user.user).includes(q);
}

export function viewUsers(users, query, filter) {
  const found = (users || []).filter((u) => matchesQuery(u, query));
  const waiting = found.filter((u) => !u.approved);
  const active = found.filter((u) => u.approved);
  const sections = [];
  if (filter !== 'active' && waiting.length) sections.push({ key: 'waiting', title: 'بانتظار موافقتك', users: waiting });
  if (filter !== 'waiting' && active.length) sections.push({ key: 'active', title: 'الحسابات النشطة', users: active });
  return { sections, counts: { all: found.length, waiting: waiting.length, active: active.length } };
}

export const permissionCount = (user) => ADMIN_PERMISSIONS.filter(({ key }) => user[key]).length;

export function userSubtitle(user) {
  if (user.admin) return 'المشرف';
  if (!user.approved) return 'بانتظار موافقتك';
  const n = permissionCount(user);
  return n ? `${n} صلاحيات` : 'بلا صلاحيات إضافية';
}

// حرف الصورة ولونها ثابتان للحساب نفسه
const TINTS = ['#1f6f4a', '#7a4fa0', '#a3471c', '#1f5f8f', '#6a6a1f', '#8f2f55', '#2f6f6f'];
export function avatarOf(user) {
  const label = String(user.name || user.user || '?').trim();
  let h = 0;
  for (const ch of String(user.user || label)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { initial: label.charAt(0).toUpperCase() || '?', tint: TINTS[h % TINTS.length] };
}
