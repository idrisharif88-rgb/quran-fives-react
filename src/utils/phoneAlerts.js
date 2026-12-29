// تنبيهات الهاتف في وقتها (android: AlertBridge → AlertScheduler). كل قسم مجموعة تُستبدل كاملة.
// على الموقع لا جسر، فلا شيء يُجدوَل.
const bridge = () => globalThis.window?.AndroidAlerts;

export const canAlert = () => typeof bridge()?.setAlerts === 'function';

/** alerts: [{ id, at, channel, title, text, exact, insistent, open }]؛ [] تلغي المجموعة */
export const setAlerts = (group, alerts) => bridge()?.setAlerts(group, JSON.stringify(alerts)) === true;

/** { id, name, alarm, sound }: alarm يُسمع والهاتف صامت؛ sound ملفّ في res/raw أو '' لنغمة الهاتف */
export const createAlertChannel = ({ id, name, alarm = false, sound = '' }) => bridge()?.createChannel(id, name, alarm, sound);

/** ملفّ الصوت موجود في التطبيق المثبّت؟ */
export const hasAlertSound = (sound) => bridge()?.hasSound?.(sound) === true;

/** سماع الصوت قبل اختياره (SoundPreview.java). النسخ الأقدم من التطبيق بلا هذا الزرّ */
export const SOUND_END_EVENT = 'quran-fives-sound-end';
export const canPlaySound = () => typeof bridge()?.playSound === 'function';
export const playSound = (sound) => bridge()?.playSound?.(sound) === true;
export const stopSound = () => bridge()?.stopSound?.();

export const canExactAlarm = () => (canAlert() ? bridge().canExact() : true);
export const askExactAlarm = () => bridge()?.askExact();

/** القسم الذي فُتح التطبيق من تنبيهه ('nuh')، أو '' */
export const takeOpenedAlert = () => (canAlert() ? bridge().takeOpen() : '');
