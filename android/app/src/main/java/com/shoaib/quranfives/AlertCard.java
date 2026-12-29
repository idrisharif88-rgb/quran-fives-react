package com.shoaib.quranfives;

import android.app.PendingIntent;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;
import androidx.core.content.res.ResourcesCompat;

/**
 * رسالة وقت الصلاة: اسم الوقت بخط تجوال العريض، وتحته ساعته، بأخضر الخماسيات (اختيار المالك ب، 2026-12-29).
 * الكلام يُرسم صورة: شاشة الإشعارات (سامسونج) تتجاهل خطّ التطبيق وتكتب بخطّها. والنصّ نفسه وصفٌ لقارئ الشاشة.
 */
final class AlertCard {
    private static final int WHITE = 0xFFFFFFFF;
    private static final int GREEN = 0xFF0D5F0D;
    private static final float MAX_FONT_SCALE = 1.15f;   // ارتفاع الرسالة المطويّة محدود

    private AlertCard() { }

    /** stop: زرّ «إيقاف» للأذان والمنبّه، أو null لتنبيه لا صوت طويلاً له */
    static void apply(Context context, NotificationCompat.Builder builder, String title, String time, PendingIntent stop) {
        RemoteViews large = view(context, R.layout.alert_card_large, title, 24, time, 17, stop, 16);
        builder.setCustomContentView(view(context, R.layout.alert_card_small, title, 18, time, 13, stop, 14))
                .setCustomBigContentView(large)
                .setCustomHeadsUpContentView(large);
    }

    private static RemoteViews view(Context context, int layout, String title, int titleSize, String time, int timeSize, PendingIntent stop, int stopSize) {
        RemoteViews view = new RemoteViews(context.getPackageName(), layout);
        write(context, view, R.id.alert_title, title, titleSize, WHITE);
        write(context, view, R.id.alert_time, time, timeSize, WHITE);
        if (stop != null) {
            write(context, view, R.id.alert_stop, "إيقاف", stopSize, GREEN);
            view.setViewVisibility(R.id.alert_stop, View.VISIBLE);
            view.setOnClickPendingIntent(R.id.alert_stop, stop);
        }
        return view;
    }

    private static void write(Context context, RemoteViews view, int id, String text, int size, int color) {
        view.setImageViewBitmap(id, draw(context, text, size, color));
        view.setContentDescription(id, text);
    }

    private static Bitmap draw(Context context, String text, int size, int color) {
        float scale = Math.min(context.getResources().getConfiguration().fontScale, MAX_FONT_SCALE);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        Typeface font = ResourcesCompat.getFont(context, R.font.tajawal_extrabold);
        paint.setTypeface(font == null ? Typeface.DEFAULT_BOLD : font);
        paint.setTextSize(size * scale * context.getResources().getDisplayMetrics().density);
        paint.setColor(color);
        // حدود الحروف نفسها لا مقاييس الخطّ: أعلى الحروف كان يُقصّ
        Rect box = new Rect();
        paint.getTextBounds(text, 0, text.length(), box);
        int edge = Math.round(context.getResources().getDisplayMetrics().density);
        int width = Math.max(1, box.width() + 2 * edge);
        int height = Math.max(1, box.height() + 2 * edge);
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        bitmap.setDensity(context.getResources().getDisplayMetrics().densityDpi);
        new Canvas(bitmap).drawText(text, edge - box.left, edge - box.top, paint);
        return bitmap;
    }
}
