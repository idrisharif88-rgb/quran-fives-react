import { canPlaySound } from '../../utils/phoneAlerts';
import { PrayerOption } from './PrayerSheet';
import { PRAYER_ICONS } from './prayerIcons';

/** خيار له صوت، وبجانبه زرّ يُسمعه قبل اختياره (السماع لا يختار). preview من useSoundPreview */
export default function PrayerSoundOption({ sound, preview, label, ...option }) {
  const playing = preview.playing === sound;
  return (
    <div className="pt-sound">
      <PrayerOption label={label} {...option} />
      {sound && canPlaySound() && (
        <button type="button" className="pt-hear" onClick={() => preview.toggle(sound)} aria-label={`${playing ? 'أوقف' : 'اسمع'} ${label}`}>
          {playing ? PRAYER_ICONS.stop : PRAYER_ICONS.play}
        </button>
      )}
    </div>
  );
}
