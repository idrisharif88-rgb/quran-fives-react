import { describe, it, expect } from 'vitest';
import { viewUsers, userSubtitle, avatarOf } from './adminUsersView';

const users = [
  { user: 'sara@x.com', name: 'سارة', approved: false },
  { user: 'ahmed@x.com', name: 'أحمد', approved: true, library: true, qummi: true },
  { user: 'owner', name: 'المالك', approved: true, admin: true },
];

describe('viewUsers', () => {
  it('المنتظرون أوّلاً، والعدّادات صحيحة', () => {
    const { sections, counts } = viewUsers(users, '', 'all');
    expect(sections.map((s) => s.key)).toEqual(['waiting', 'active']);
    expect(counts).toEqual({ all: 3, waiting: 1, active: 2 });
  });
  it('البحث بالاسم أو بجزء من البريد، دون حساسية للحروف', () => {
    expect(viewUsers(users, 'AHMED@', 'all').counts.all).toBe(1);
    expect(viewUsers(users, 'سار', 'all').sections[0].users[0].user).toBe('sara@x.com');
    expect(viewUsers(users, 'zzz', 'all').sections).toEqual([]);
  });
  it('التصفية تُبقي القسم المطلوب وحده', () => {
    expect(viewUsers(users, '', 'waiting').sections.map((s) => s.key)).toEqual(['waiting']);
    expect(viewUsers(users, '', 'active').sections.map((s) => s.key)).toEqual(['active']);
  });
});

describe('userSubtitle / avatarOf', () => {
  it('سطر الحالة', () => {
    expect(userSubtitle(users[0])).toBe('بانتظار موافقتك');
    expect(userSubtitle(users[1])).toBe('2 صلاحيات');
    expect(userSubtitle(users[2])).toBe('المشرف');
  });
  it('اللون ثابت للحساب نفسه', () => {
    expect(avatarOf(users[1])).toEqual(avatarOf({ ...users[1] }));
    expect(avatarOf(users[1]).initial).toBe('أ');
  });
});
