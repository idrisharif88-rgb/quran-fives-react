package com.shoaib.quranfives;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;

import org.json.JSONException;
import org.json.JSONObject;

/** يُظهر التنبيه في وقته، ويوقفه بزرّ «إيقاف»، ويعيد الجدولة بعد إعادة تشغيل الهاتف */
public class AlertReceiver extends BroadcastReceiver {
    static final String FIRE = "com.shoaib.quranfives.ALERT";
    static final String STOP = "com.shoaib.quranfives.ALERT_STOP";
    static final String OPEN = "alertOpen";
    private static final long RING_LIMIT = 3 * 60 * 1000;   // منبّه يتكرّر صوته لا يرنّ إلى الأبد

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = String.valueOf(intent.getAction());
        if (STOP.equals(action)) {
            context.getSystemService(NotificationManager.class).cancel(intent.getIntExtra("id", 0));
        } else if (FIRE.equals(action)) {
            try { show(context, new JSONObject(String.valueOf(intent.getStringExtra("alert")))); } catch (JSONException ignored) { }
        } else {
            AlertScheduler.rescheduleAll(context);
        }
    }

    private static void show(Context context, JSONObject alert) throws JSONException {
        int id = alert.getInt("id");
        boolean insistent = alert.optBoolean("insistent");
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, alert.getString("channel"))
                .setSmallIcon(R.drawable.ic_stat_hifz)
                .setColor(0xFF1B5E20)
                .setContentTitle(alert.optString("title"))
                .setContentText(alert.optString("text"))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setCategory(alert.optBoolean("exact") ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_REMINDER)
                .setAutoCancel(true)
                .setContentIntent(openApp(context, alert));
        PendingIntent stop = null;
        if (alert.optBoolean("exact")) {
            Intent stopIntent = new Intent(context, AlertReceiver.class).setAction(STOP).putExtra("id", id);
            stop = PendingIntent.getBroadcast(context, id, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        }
        if (alert.optBoolean("card")) AlertCard.apply(context, builder, alert.optString("title"), alert.optString("text"), stop);
        else if (stop != null) builder.addAction(0, "إيقاف", stop);
        if (insistent) builder.setTimeoutAfter(RING_LIMIT);
        Notification notification = builder.build();
        if (insistent) notification.flags |= Notification.FLAG_INSISTENT;
        context.getSystemService(NotificationManager.class).notify(id, notification);
    }

    /** الضغط يفتح التطبيق على القسم الذي نبّه (open) */
    static PendingIntent openApp(Context context, JSONObject alert) {
        Intent intent = new Intent(context, MainActivity.class)
                .setAction(Intent.ACTION_MAIN)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(OPEN, alert.optString("open"));
        return PendingIntent.getActivity(context, alert.optInt("id"), intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
