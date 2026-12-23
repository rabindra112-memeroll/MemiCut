package com.memicut.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/**
 * Keeps the WebView export alive when the app is minimized / the screen is off.
 * Runs as a foreground service with a partial WakeLock and shows live progress in the notification.
 * Removing the app from recent apps (swiping it away) stops it.
 */
public class ExportService extends Service {
    private static final String CHANNEL = "memicut_export";
    private static final String CHANNEL_DONE = "memicut_export_done";
    private static final int NOTIF_ID = 9001;
    private static final int DONE_ID = 9002;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static volatile ExportService instance;
    private static volatile int lastPct = 0;
    private static volatile String lastText = "";

    private PowerManager.WakeLock wakeLock;
    private NotificationManager nm;

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        nm = getSystemService(NotificationManager.class);
        ensureChannels(this, nm);
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MemiCut:backgroundExport");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire();
        } catch (Exception e) { wakeLock = null; }
        Notification n = buildOngoing();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        else startForeground(NOTIF_ID, n);
    }

    private static void ensureChannels(Context ctx, NotificationManager nm) {
        if (nm == null || Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Export in progress", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Shown while MemiCut / Memi Motion is exporting a video in the background.");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
            NotificationChannel done = new NotificationChannel(CHANNEL_DONE, "Export finished", NotificationManager.IMPORTANCE_DEFAULT);
            done.setDescription("Tells you when a background export is ready to save.");
            nm.createNotificationChannel(done);
        } catch (Exception e) { }
    }

    private Notification buildOngoing() {
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String text = (lastText == null || lastText.isEmpty())
                ? "Preparing export… Don't remove MemiCut from recent apps"
                : lastText + " · Don't swipe app from recents";
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.stat_sys_upload)
         .setContentTitle(lastPct > 0 && lastPct < 100 ? "Exporting video… " + lastPct + "%" : "Exporting video…")
         .setContentText(text)
         .setContentIntent(pi)
         .setOnlyAlertOnce(true)
         .setShowWhen(false)
         .setOngoing(true)
         .setProgress(100, Math.max(0, Math.min(100, lastPct)), false);
        return b.build();
    }

    private void refresh() {
        try {
            if (instance == null || nm == null) return;
            nm.notify(NOTIF_ID, buildOngoing());
        } catch (Exception e) { }
    }

    /** Called from the JS bridge whenever export progress changes. */
    public static void updateProgress(int pct, String text) {
        lastPct = Math.max(0, Math.min(100, pct));
        if (text != null && !text.isEmpty()) lastText = text;
        MAIN.post(() -> {
            ExportService s = instance;
            if (s != null) s.refresh();
        });
    }

    /** Post a completion notification when the export finished while the app was in the background. */
    public static void showDone(Context ctx, String name) {
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm == null) return;
            ensureChannels(ctx, nm);
            Intent open = new Intent(ctx, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            open.putExtra("open_export", true);
            PendingIntent pi = PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            String safe = name == null || name.trim().isEmpty() ? "Your video" : name.trim();
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL_DONE) : new Notification.Builder(ctx);
            b.setSmallIcon(android.R.drawable.stat_sys_download_done)
             .setContentTitle("Export complete ✓")
             .setContentText(safe + " is ready — tap to open MemiCut and save it")
             .setStyle(new Notification.BigTextStyle().bigText(safe + " is ready to save. Tap to open MemiCut, then save it to your gallery."))
             .setContentIntent(pi)
             .setAutoCancel(true);
            nm.notify(DONE_ID, b.build());
        } catch (Exception e) { }
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) { return START_NOT_STICKY; }
    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public void onDestroy() {
        try { if (wakeLock != null && wakeLock.isHeld()) wakeLock.release(); } catch (Exception e) { }
        wakeLock = null;
        if (instance == this) instance = null;
        try { stopForeground(true); } catch (Exception e) { }
        super.onDestroy();
    }

    @Override public void onTaskRemoved(Intent rootIntent) {
        try { stopSelf(); } catch (Exception e) { }
        super.onTaskRemoved(rootIntent);
    }
}
