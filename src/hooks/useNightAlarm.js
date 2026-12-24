import { useState } from 'react';
import { loadStoredState, saveStoredState } from '../utils/persistence';
import { NIGHT_ALARM_KEY, normalizeAlarm, sameAlarm, setPhoneAlarm } from '../utils/nightAlarm';

/** وقت منبّه القيام وليالِيه، وآخر ما ضُبط في ساعة الهاتف */
export default function useNightAlarm() {
  const [alarm, setAlarm] = useState(() => normalizeAlarm(loadStoredState(NIGHT_ALARM_KEY)));
  const save = (next) => { saveStoredState(NIGHT_ALARM_KEY, next); setAlarm(next); };

  return {
    alarm,
    setTime: (time) => time && save({ ...alarm, time }),   // حقل الوقت يُفرغ إن مُسح
    toggleNight: (d) => save({
      ...alarm,
      nights: alarm.nights.includes(d) ? alarm.nights.filter((x) => x !== d) : [...alarm.nights, d].sort((a, b) => a - b),
    }),
    /** 'ok' | 'replaced' (بقي منبّه قديم في الساعة) | 'failed' */
    apply: () => {
      if (!setPhoneAlarm(alarm)) return 'failed';
      const { time, nights, last } = alarm;
      const now = { time, nights };
      save({ ...now, last: now });
      return last && !sameAlarm(last, now) ? 'replaced' : 'ok';
    },
  };
}
