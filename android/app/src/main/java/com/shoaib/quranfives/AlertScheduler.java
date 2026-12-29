package com.shoaib.quranfives;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Map;

/**
 * تنبيهات في وقتها، لكل ما يذكّر به التطبيق (ورد سورة نوح، مواقيت الصلاة). كل قسم مجموعة تُستبدل كاملة.
 * التنبيه: { id, at, channel, title, text, exact, insistent, open }.
 * exact: منبّه أو أذان، يأتي في دقيقته ولو كان الهاتف نائماً. تُحفظ لتُعاد بعد إعادة تشغيل الهاتف.
 */
final class AlertScheduler {
    private static final String PREFS = "quran-fives-alerts";

    private AlertScheduler() { }

    static void replace(Context context, String group, String json) throws JSONException {
        JSONArray next = new JSONArray(json);
        SharedPreferences prefs = prefs(context);
        cancel(context, group, new JSONArray(prefs.getString(group, "[]")));
        prefs.edit().putString(group, next.toString()).apply();
        schedule(context, group, next);
    }

    /** بعد إعادة التشغيل، أو تحديث التطبيق، أو تغيّر الساعة أو إذن المنبّه الدقيق */
    static void rescheduleAll(Context context) {
        for (Map.Entry<String, ?> entry : prefs(context).getAll().entrySet()) {
            try {
                schedule(context, entry.getKey(), new JSONArray(String.valueOf(entry.getValue())));
            } catch (JSONException ignored) { }
        }
    }

    static boolean canExact(Context context) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager(context).canScheduleExactAlarms();
    }

    private static void schedule(Context context, String group, JSONArray alerts) throws JSONException {
        long now = System.currentTimeMillis();
        AlarmManager manager = manager(context);
        boolean allowed = canExact(context);
        for (int i = 0; i < alerts.length(); i++) {
            JSONObject alert = alerts.getJSONObject(i);
            long at = alert.getLong("at");
            if (at <= now) continue;
            PendingIntent fire = fire(context, group, alert);
            if (!allowed) manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
            else if (alert.optBoolean("exact")) manager.setAlarmClock(new AlarmManager.AlarmClockInfo(at, AlertReceiver.openApp(context, alert)), fire);
            else manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
        }
    }

    private static void cancel(Context context, String group, JSONArray alerts) throws JSONException {
        NotificationManager shown = context.getSystemService(NotificationManager.class);
        for (int i = 0; i < alerts.length(); i++) {
            JSONObject alert = alerts.getJSONObject(i);
            manager(context).cancel(fire(context, group, alert));
            shown.cancel(alert.getInt("id"));   // ما ظهر منها وانتهى أمره (قرأ وِرده)
        }
    }

    private static PendingIntent fire(Context context, String group, JSONObject alert) throws JSONException {
        Intent intent = new Intent(context, AlertReceiver.class)
                .setAction(AlertReceiver.FIRE)
                .setData(Uri.parse("alert://" + group + "/" + alert.getInt("id")))   // يميّز كل تنبيه عن غيره
                .putExtra("alert", alert.toString());
        return PendingIntent.getBroadcast(context, alert.getInt("id"), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static AlarmManager manager(Context context) {
        return context.getSystemService(AlarmManager.class);
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
