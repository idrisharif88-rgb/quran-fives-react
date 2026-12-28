// «أجهزتي»: الأجهزة الموثوقة لصاحب الحساب، وإزالة ما ضاع منها.
// الجهاز المُزال يُرفض في طلبه التالي (401)، ولا يعود إلا بكلمة السر ورمز من البريد.
export function registerDeviceRoutes(app, { devices, signedIn }) {
  app.get('/api/auth/devices', signedIn, async (req, res) => {
    // حساب باسم بلا بريد يدخل بكلمة السر وحدها، فلا أجهزة موثوقة له
    if (!req.needsDevice) return res.json({ supported: false, devices: [] });
    res.json({ supported: true, devices: await devices.view(req.userKey, req.get('X-Device')) });
  });

  app.post('/api/auth/devices/remove', signedIn, async (req, res) => {
    const { id } = req.body || {};
    if (!req.needsDevice || typeof id !== 'string') return res.status(400).json({ error: 'حمولة غير صالحة' });
    const target = (await devices.view(req.userKey, req.get('X-Device'))).find(d => d.id === id);
    if (!target) return res.status(404).json({ error: 'الجهاز غير موجود' });
    // هذا الجهاز يخرج من «تسجيل الخروج»، حيث تُحفظ بياناته أوّلاً
    if (target.current) return res.status(400).json({ error: 'هذا جهازك الحالي — استعمل تسجيل الخروج' });
    await devices.remove(req.userKey, id);
    res.json({ ok: true });
  });
}
