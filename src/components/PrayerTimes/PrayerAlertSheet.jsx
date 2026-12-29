import { ADHAN_VOICES, ALERT_TONES, ALERT_TYPES } from '../../constants/prayerSlots';
import { channelFor, toneOf, typeOf } from '../../utils/prayerAlerts';
import { createAlertChannel, hasAlertSound } from '../../utils/phoneAlerts';
import useSoundPreview from '../../hooks/useSoundPreview';
import PrayerSheet, { PrayerOption } from './PrayerSheet';
import PrayerSoundOption from './PrayerSoundOption';
import { PRAYER_ICONS } from './prayerIcons';

/** تنبيه وقت واحد: نوعه، ثم المؤذّن (واحد لكلّ الأوقات) أو النغمة (لهذا الوقت وحده) */
export default function PrayerAlertSheet({ slot, settings, onUpdate, onClose }) {
  const voices = ADHAN_VOICES.filter((v) => hasAlertSound(v.sound));
  const type = typeOf(settings, slot.id);
  const tone = toneOf(settings, slot.id);
  const preview = useSoundPreview();
  const pickType = (id) => {
    preview.stop();
    onUpdate({ alerts: { ...settings.alerts, [slot.id]: id } });
  };
  const pickTone = (id) => {
    const tones = { ...settings.tones, [slot.id]: id };
    onUpdate({ tones });
    if (id !== 'phone') return;
    // القناة تُنشأ أوّلاً، ثم تُفتح إعداداتها ليختار نغمة من هاتفه
    const channel = channelFor({ ...settings, tones }, slot, hasAlertSound);
    createAlertChannel(channel);
    window.AndroidApp?.openNotificationChannel?.(channel.id);
  };
  return (
    <PrayerSheet title={slot.name} onClose={onClose}>
      {Object.entries(ALERT_TYPES).filter(([id]) => id !== 'adhan' || voices.length).map(([id, t]) => (
        <PrayerOption key={id} on={id === type} label={t.name} hint={t.hint} icon={PRAYER_ICONS[id]} onClick={() => pickType(id)} />
      ))}
      {type === 'adhan' && voices.length > 0 && (
        <>
          <h4>المؤذّن</h4>
          {voices.map((v) => <PrayerSoundOption key={v.id} sound={v.sound} preview={preview} on={v.id === settings.voice} label={v.name} hint={v.from} onClick={() => onUpdate({ voice: v.id })} />)}
        </>
      )}
      {(type === 'alarm' || type === 'note') && (
        <>
          <h4>النغمة</h4>
          {ALERT_TONES.map((t) => <PrayerSoundOption key={t.id} sound={t.sound} preview={preview} on={t.id === tone} label={t.name} onClick={() => pickTone(t.id)} />)}
        </>
      )}
    </PrayerSheet>
  );
}
