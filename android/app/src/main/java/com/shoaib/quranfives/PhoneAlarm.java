package com.shoaib.quranfives;

import android.app.Activity;
import android.content.Intent;
import android.provider.AlarmClock;
import android.webkit.JavascriptInterface;

import java.util.ArrayList;

/**
 * «منبّه القيام»: يضيف منبّهاً إلى تطبيق الساعة على الهاتف ويفتح قائمته.
 * أندرويد لا يتيح قراءة المنبّهات ولا حذفها. الجسر في الصفحة: window.AndroidAlarm (src/utils/nightAlarm.js).
 */
public class PhoneAlarm {
    private final Activity activity;

    public PhoneAlarm(Activity activity) {
        this.activity = activity;
    }

    /** days: أرقام java.util.Calendar مفصولة بفواصل (1 = الأحد)؛ فارغة = مرّة واحدة */
    @JavascriptInterface
    public boolean setAlarm(int hour, int minute, String days, String label) {
        try {
            ArrayList<Integer> repeat = new ArrayList<>();
            for (String day : days.split(",")) {
                if (!day.isEmpty()) repeat.add(Integer.parseInt(day));
            }
            Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM)
                    .putExtra(AlarmClock.EXTRA_HOUR, hour)
                    .putExtra(AlarmClock.EXTRA_MINUTES, minute)
                    .putExtra(AlarmClock.EXTRA_MESSAGE, label)
                    .putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            if (!repeat.isEmpty()) intent.putIntegerArrayListExtra(AlarmClock.EXTRA_DAYS, repeat);
            activity.startActivity(intent);
            return true;
        } catch (Exception e) {
            return false;   // لا تطبيق ساعة يقبله
        }
    }

    @JavascriptInterface
    public boolean showAlarms() {
        try {
            activity.startActivity(new Intent(AlarmClock.ACTION_SHOW_ALARMS));
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
