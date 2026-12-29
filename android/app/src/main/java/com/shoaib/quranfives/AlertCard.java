package com.shoaib.quranfives;

import android.app.PendingIntent;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;

/** رسالة وقت الصلاة: اسم الوقت بخط تجوال العريض، وتحته ساعته، بأخضر الخماسيات (اختيار المالك ب، 2026-12-29) */
final class AlertCard {
    private AlertCard() { }

    /** stop: زرّ «إيقاف» للأذان والمنبّه، أو null لتنبيه لا صوت طويلاً له */
    static void apply(Context context, NotificationCompat.Builder builder, String title, String time, PendingIntent stop) {
        RemoteViews large = view(context, R.layout.alert_card_large, title, time, stop);
        builder.setCustomContentView(view(context, R.layout.alert_card_small, title, time, stop))
                .setCustomBigContentView(large)
                .setCustomHeadsUpContentView(large);
    }

    private static RemoteViews view(Context context, int layout, String title, String time, PendingIntent stop) {
        RemoteViews view = new RemoteViews(context.getPackageName(), layout);
        view.setTextViewText(R.id.alert_title, title);
        view.setTextViewText(R.id.alert_time, time);
        if (stop != null) {
            view.setViewVisibility(R.id.alert_stop, View.VISIBLE);
            view.setOnClickPendingIntent(R.id.alert_stop, stop);
        }
        return view;
    }
}
