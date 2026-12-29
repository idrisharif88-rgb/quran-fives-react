import { normalizeUser } from './store.js';

// لوحة المشرف: عرض الحسابات والموافقة عليها. للمشرف وحده (adminUser).
export function registerAdminRoutes(app, { accounts, signedIn, adminName }) {
  const requireAdmin = [...signedIn, (req, res, next) => {
    if (!req.isAdmin) return res.status(403).json({ error: 'للمشرف فقط' });
    next();
  }];

  app.get('/api/admin/users', requireAdmin, async (req, res) => {
    const users = (await accounts.list()).map(u => {
      const admin = u.user === adminName;
      return { ...u, admin, approved: u.approved || admin, hifzCustomStart: u.hifzCustomStart || admin, googleBackup: u.googleBackup || admin, hifzExtraPortion: u.hifzExtraPortion || admin, sectionSwitch: u.sectionSwitch || admin, library: u.library || admin, qummi: u.qummi || admin, virtues: u.virtues || admin, agent: u.agent || admin };
    });
    res.json({ users });
  });

  // approved: true يسمح بالمزامنة، false يوقفها (بيانات الحساب تبقى)
  app.post('/api/admin/users/approval', requireAdmin, async (req, res) => {
    const { user, approved } = req.body || {};
    if (typeof user !== 'string' || typeof approved !== 'boolean') {
      return res.status(400).json({ error: 'حمولة غير صالحة' });
    }
    if (normalizeUser(user) === adminName) return res.status(400).json({ error: 'لا يُعدَّل حساب المشرف' });
    if (!await accounts.setApproved(user, approved)) return res.status(404).json({ error: 'لا حساب بهذا الاسم' });
    res.json({ ok: true });
  });

  // صلاحية لحساب بعينه: hifzCustomStart (بدء الحفظ من آية يختارها)، googleBackup (نسخة في جوجل درايف)،
  // hifzExtraPortion (فتح ورد الغد في اليوم نفسه)، sectionSwitch (التنقّل بين الحفظ والخماسيات)، library (المكتبة)، qummi (تفسير القمي)، virtues (خواص السور)، agent (المساعد)
  const PERMISSIONS = ['hifzCustomStart', 'googleBackup', 'hifzExtraPortion', 'sectionSwitch', 'library', 'qummi', 'virtues', 'agent', 'libraryVoice', 'docs', 'docsOcr', 'notebook', 'fiqh', 'nightPrayer', 'nuh', 'malazim', 'prayerTimes', 'privateBooks'];
  app.post('/api/admin/users/permission', requireAdmin, async (req, res) => {
    const { user, permission, allowed } = req.body || {};
    if (typeof user !== 'string' || !PERMISSIONS.includes(permission) || typeof allowed !== 'boolean') {
      return res.status(400).json({ error: 'حمولة غير صالحة' });
    }
    if (normalizeUser(user) === adminName) return res.status(400).json({ error: 'لا يُعدَّل حساب المشرف' });
    if (!await accounts.setPermission(user, permission, allowed)) return res.status(404).json({ error: 'لا حساب بهذا الاسم' });
    res.json({ ok: true });
  });
}
