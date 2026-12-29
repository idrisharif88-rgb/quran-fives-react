package com.shoaib.quranfives;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;

import java.io.IOException;

/**
 * سماع أذان أو نغمة قبل اختيارها، بصوت الوسائط (أزرار الصوت تضبطه). صوت واحد في كلّ مرّة.
 * يُستعمل من خيط الواجهة وحده.
 */
@SuppressWarnings("deprecation")   // طلب التركيز بالصيغة القديمة: يعمل من أندرويد 7
final class SoundPreview {
    private final Context context;
    private final Runnable onEnd;
    private final AudioManager.OnAudioFocusChangeListener focus;
    private MediaPlayer player;

    /** onEnd: انتهى الصوت من نفسه، أو أوقفته مكالمة أو تطبيق آخر، أو تعذّر */
    SoundPreview(Context context, Runnable onEnd) {
        this.context = context;
        this.onEnd = onEnd;
        this.focus = change -> { if (change < 0) end(); };
    }

    void play(int resource) {
        stop();
        MediaPlayer next = new MediaPlayer();
        player = next;
        try (AssetFileDescriptor file = context.getResources().openRawResourceFd(resource)) {
            next.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            next.setDataSource(file.getFileDescriptor(), file.getStartOffset(), file.getLength());
            next.setOnCompletionListener(p -> { if (p == player) end(); });
            next.setOnErrorListener((p, what, extra) -> { if (p == player) end(); return true; });
            next.setOnPreparedListener(p -> {
                if (p != player) return;   // اختير صوت آخر أثناء التحضير
                audio().requestAudioFocus(focus, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
                p.start();
            });
            next.prepareAsync();
        } catch (IOException | RuntimeException e) {
            end();
        }
    }

    void stop() {
        if (player == null) return;
        player.release();
        player = null;
        audio().abandonAudioFocus(focus);
    }

    private void end() {
        stop();
        onEnd.run();
    }

    private AudioManager audio() {
        return context.getSystemService(AudioManager.class);
    }
}
