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

export const canExactAlarm = () => (canAlert() ? bridge().canExact() : true);
export const askExactAlarm = () => bridge()?.askExact();

/** القسم الذي فُتح التطبيق من تنبيهه ('nuh')، أو '' */
export const takeOpenedAlert = () => (canAlert() ? bridge().takeOpen() : '');
