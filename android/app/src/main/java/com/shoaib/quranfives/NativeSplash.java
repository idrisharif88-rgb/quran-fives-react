package com.shoaib.quranfives;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;

import com.getcapacitor.Bridge;
import com.getcapacitor.WebViewListener;

/**
 * غطاء الافتتاح: لون مصمت فوق الصفحة من أوّل إطار حتى تُرسم.
 *
 * الحركة نفسها (النجمة والمدارات والمصحف، وتلاوة الحصري، وزرّ التخطّي) ترسمها الصفحة
 * (src/components/SplashIntro) وتبدأ من اللون نفسه، فلا قفزة عند التسليم.
 * اللون يختاره المستخدم في «شاشة البداية»؛ الصفحة تحفظه هنا (saveColor) للفتح القادم.
 */
final class NativeSplash {

    private static final String PREFS = "quran-fives-splash";
    private static final String KEY_COLOR = "color";
    private static final int GREEN = 0xFF0E5340;
    private static final long GIVE_UP_MS = 8000; // صفحة لم تُبلغ برسمها قطّ

    private static boolean showing = false;

    private final Activity activity;
    private final Bridge bridge;
    private final Runnable onDone;
    private FrameLayout overlay;
    private boolean leaving = false;

    private NativeSplash(Activity activity, Bridge bridge, Runnable onDone) {
        this.activity = activity;
        this.bridge = bridge;
        this.onDone = onDone;
    }

    /** onDone: بعد رحيل الغطاء (لإعادة لون أيقونات أشرطة النظام حسب خلفية التطبيق). */
    static void show(Activity activity, Bridge bridge, Runnable onDone) {
        new NativeSplash(activity, bridge, onDone).start();
    }

    /** ما دام الغطاء ظاهراً تبقى أيقونات أشرطة النظام فاتحة فوق اللون. */
    static boolean isShowing() {
        return showing;
    }

    static void saveColor(Context context, String color) {
        try {
            Color.parseColor(color);
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_COLOR, color).apply();
        } catch (IllegalArgumentException ignored) { }
    }

    /** لون شاشة البداية المحفوظ (الأخضر إن لم يُختر لون). */
    static int savedColor(Context context) {
        try {
            String c = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_COLOR, null);
            return c == null ? GREEN : Color.parseColor(c);
        } catch (IllegalArgumentException e) {
            return GREEN;
        }
    }

    private void start() {
        showing = true;
        WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView())
                .setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView())
                .setAppearanceLightNavigationBars(false);

        ViewGroup content = activity.findViewById(android.R.id.content);
        overlay = new FrameLayout(activity);
        int color = savedColor(activity);
        overlay.setBackgroundColor(color);
        activity.getWindow().setStatusBarColor(color);
        activity.getWindow().setNavigationBarColor(color);
        overlay.setClickable(true);
        content.addView(overlay, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                // إطارات قليلة أخرى، لتكون شاشة البداية في الصفحة مرسومة حين تنكشف
                view.postDelayed(() -> leave(), 250);
            }
        });
        overlay.postDelayed(this::leave, GIVE_UP_MS);
    }

    private void leave() {
        if (leaving) return;
        leaving = true;
        overlay.animate().alpha(0f).setDuration(150).withEndAction(() -> {
            ViewGroup parent = (ViewGroup) overlay.getParent();
            if (parent != null) parent.removeView(overlay);
            showing = false;
            if (onDone != null) onDone.run();
        }).start();
    }
}
