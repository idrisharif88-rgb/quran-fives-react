package com.shoaib.quranfives;

import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

import org.json.JSONException;

/** جسر التنبيهات في الصفحة: window.AndroidAlerts (src/utils/phoneAlerts.js) */
public class AlertBridge {
    private final Activity activity;

    public AlertBridge(Activity activity) {
        this.activity = activity;
    }

    /** يستبدل تنبيهات قسم كلّها ([] تلغيها) */
    @JavascriptInterface
    public boolean setAlerts(String group, String json) {
        try {
            AlertScheduler.replace(activity.getApplicationContext(), group, json);
            return true;
        } catch (JSONException | SecurityException e) {
            return false;
        }
    }

    /**
     * قناة صوت. alarm: بصوت المنبّه، فيُسمع والهاتف صامت. sound: ملفّ في res/raw، أو فارغ لنغمة الهاتف.
     * أندرويد يحفظ ما يغيّره المستخدم فيها، فإنشاؤها ثانيةً لا يمحو اختياره.
     */
    @JavascriptInterface
    public void createChannel(String id, String name, boolean alarm, String sound) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        Uri uri = !sound.isEmpty() ? Uri.parse("android.resource://" + activity.getPackageName() + "/raw/" + sound)
                : RingtoneManager.getDefaultUri(alarm ? RingtoneManager.TYPE_ALARM : RingtoneManager.TYPE_NOTIFICATION);
        channel.setSound(uri, new AudioAttributes.Builder()
                .setUsage(alarm ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        activity.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    /** هل في التطبيق ملفّ بهذا الاسم في res/raw؟ (الأذان لا يُعرض بلا ملفّه) */
    @JavascriptInterface
    public boolean hasSound(String sound) {
        return activity.getResources().getIdentifier(sound, "raw", activity.getPackageName()) != 0;
    }

    @JavascriptInterface
    public boolean canExact() {
        return AlertScheduler.canExact(activity);
    }

    /** أندرويد 12+: صفحة «المنبّهات والتذكيرات»، يسمح فيها المستخدم مرّة واحدة */
    @JavascriptInterface
    public void askExact() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return;
        try {
            activity.startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.fromParts("package", activity.getPackageName(), null)));
        } catch (Exception ignored) { }
    }

    /** القسم الذي فُتح التطبيق من تنبيهه، مرّة واحدة */
    @JavascriptInterface
    public String takeOpen() {
        Intent intent = activity.getIntent();
        String open = intent == null ? null : intent.getStringExtra(AlertReceiver.OPEN);
        if (open == null) return "";
        intent.removeExtra(AlertReceiver.OPEN);
        return open;
    }
}
