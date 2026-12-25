package com.memicut.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * MemiCut Lite / Memi Motion Android wrapper.
 * One WebView loads the single-file offline app from assets (index.html for Memi Motion, lite.html for MemiCut Lite).
 * Works on Android 10 (API 29) and above. No Play Services, no analytics, no ads.
 */
public class MainActivity extends Activity {
    private static final int REQ_FILE = 1001;
    private static final int REQ_AUDIO = 1002;
    private static final int REQ_NOTIF = 1003;
    private static final int MAX_SHARED_BYTES = 12 * 1024 * 1024;

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingPermission;
    private String pendingSharedJson;
    private boolean pageLoaded = false;
    private boolean pendingOpenExport = false;
    private volatile boolean appVisible = true;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private final List<Runnable> ttsPending = new ArrayList<>();
    private final Map<String, File> ttsFiles = new HashMap<>();

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.parseColor("#05070C"));
        getWindow().setNavigationBarColor(Color.parseColor("#05070C"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#05070C"));
        root.setFitsSystemWindows(true);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#05070C"));
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        // Harden WebView: local assets only; never allow file:// pages to read other local files / remote origins.
        try { s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false); } catch (Exception e) { }
        try { s.setSafeBrowsingEnabled(true); } catch (Exception e) { }
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);

        web.addJavascriptInterface(new Bridge(), "MemiCutAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String scheme = u.getScheme() == null ? "" : u.getScheme();
                if (scheme.equals("file")) return false;
                if (scheme.equals("http") || scheme.equals("https")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                    return true;
                }
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
                deliverShared();
                if (pendingOpenExport) {
                    pendingOpenExport = false;
                    try { view.evaluateJavascript("(function(){try{if(window.V3&&V3.openExportQueue)V3.openExportQueue();}catch(e){}})()", null); } catch (Exception e) { }
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) { try { filePathCallback.onReceiveValue(null); } catch (Exception e) { } }
                filePathCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    if (params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(Intent.createChooser(intent, "Choose file"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "No file picker found on this phone.", Toast.LENGTH_LONG).show();
                    return false;
                }
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                final String[] res = request.getResources();
                boolean needsAudio = false;
                for (String r : res) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) needsAudio = true;
                if (!needsAudio) { request.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { request.grant(res); return; }
                pendingPermission = request;
                requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, REQ_AUDIO);
            }
        });

        // Offline Text-to-Speech engine for AI Voiceover (uses phone's installed TTS voices; no internet/key).
        try {
            tts = new TextToSpeech(this, status -> {
                ttsReady = (status == TextToSpeech.SUCCESS);
                if (ttsReady) {
                    try {
                        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override public void onStart(String utteranceId) { }
                            @Override public void onDone(String utteranceId) {
                                File f = ttsFiles.remove(utteranceId);
                                if (f == null) return;
                                try {
                                    byte[] bytes = readAllBytes(f);
                                    f.delete();
                                    sendTtsResult(utteranceId, Base64.encodeToString(bytes, Base64.NO_WRAP), "");
                                } catch (Exception e) { try { f.delete(); } catch (Exception e2) { } sendTtsResult(utteranceId, "", "read_failed"); }
                            }
                            @Override public void onError(String utteranceId) {
                                File f = ttsFiles.remove(utteranceId);
                                if (f != null) { try { f.delete(); } catch (Exception e) { } }
                                sendTtsResult(utteranceId, "", "tts_error");
                            }
                        });
                    } catch (Exception e) { }
                }
                List<Runnable> q = new ArrayList<>(ttsPending); ttsPending.clear();
                runOnUiThread(() -> { for (Runnable r : q) { try { r.run(); } catch (Exception e) { } } });
            });
        } catch (Exception e) { tts = null; }

        Intent startIntent = getIntent();
        if (startIntent != null && startIntent.getBooleanExtra("open_export", false)) pendingOpenExport = true;
        handleShareIntent(startIntent);
        String asset = BuildConfig.APP_ASSET;
        web.loadUrl("file:///android_asset/" + asset);
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_AUDIO && pendingPermission != null) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) pendingPermission.grant(pendingPermission.getResources());
            else pendingPermission.deny();
            pendingPermission = null;
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_FILE) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                ClipData clip = data.getClipData();
                ArrayList<Uri> list = new ArrayList<>();
                for (int i = 0; i < clip.getItemCount(); i++) {
                    Uri u = clip.getItemAt(i).getUri(); if (u != null) list.add(u);
                }
                if (!list.isEmpty()) result = list.toArray(new Uri[0]);
            }
            if (result == null && data.getData() != null) result = new Uri[]{ data.getData() };
        }
        if (filePathCallback != null) { filePathCallback.onReceiveValue(result); filePathCallback = null; }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShareIntent(intent);
        if (intent != null && intent.getBooleanExtra("open_export", false)) {
            if (pageLoaded && web != null) {
                try { web.evaluateJavascript("(function(){try{if(window.V3&&V3.openExportQueue)V3.openExportQueue();}catch(e){}})()", null); } catch (Exception e) { }
            } else pendingOpenExport = true;
        }
    }

    private void handleShareIntent(Intent intent) {
        if (intent == null) return;
        Uri uri = null;
        if (Intent.ACTION_SEND.equals(intent.getAction())) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        else if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        if (uri == null) return;
        final Uri furi = uri;
        final String mime = intent.getType() != null ? intent.getType() : getContentResolver().getType(furi);
        new Thread(() -> {
            try {
                String name = "shared-file";
                try (Cursor c = getContentResolver().query(furi, null, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        if (idx >= 0) name = c.getString(idx);
                    }
                } catch (Exception e) { }
                InputStream in = getContentResolver().openInputStream(furi);
                if (in == null) return;
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[65536]; int n, total = 0;
                while ((n = in.read(buf)) > 0) {
                    total += n; if (total > MAX_SHARED_BYTES) { in.close(); runOnUiThread(() -> Toast.makeText(MainActivity.this, "Shared file is too large for share-to-edit (max 12 MB in APK bridge).", Toast.LENGTH_LONG).show()); return; }
                    bos.write(buf, 0, n);
                }
                in.close();
                JSONObject o = new JSONObject();
                o.put("name", name); o.put("mime", mime == null ? "" : mime); o.put("data", Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP));
                pendingSharedJson = o.toString();
                runOnUiThread(this::deliverShared);
            } catch (Exception e) { }
        }).start();
    }
    private byte[] readAllBytes(File f) throws Exception {
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            return bos.toByteArray();
        }
    }

    private void sendTtsResult(final String reqId, final String b64, final String err) {
        if (web == null) return;
        final String js = "window.MC_TTS && window.MC_TTS(" + JSONObject.quote(reqId == null ? "" : reqId) + "," + JSONObject.quote(b64 == null ? "" : b64) + "," + JSONObject.quote(err == null ? "" : err) + ")";
        runOnUiThread(() -> { try { web.evaluateJavascript(js, null); } catch (Exception e) { } });
    }

    private void deliverShared() {
        if (pageLoaded && pendingSharedJson != null && web != null) {
            final String json = pendingSharedJson; pendingSharedJson = null;
            web.evaluateJavascript("window.V3 && V3.onSharedFile && V3.onSharedFile(" + JSONObject.quote(json) + ")", null);
        }
    }

    /** Ask the web app to flush its draft journal, resume point and project save before Android pauses/stops us (call, update, task switch). */
    private void flushEditing() {
        try {
            if (web != null) web.evaluateJavascript("(function(){try{if(window.MC&&window.MC.onAppPause)window.MC.onAppPause();}catch(e){}})()", null);
        } catch (Exception e) { }
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        flushEditing();
        super.onBackPressed();
    }

    @Override protected void onResume() {
        super.onResume();
        appVisible = true;
        try { if (web != null) web.resumeTimers(); } catch (Exception e) { }
    }

    @Override protected void onPause() {
        appVisible = false;
        flushEditing();
        super.onPause();
    }

    @Override protected void onStop() {
        flushEditing();
        super.onStop();
    }

    @Override protected void onDestroy() {
        flushEditing();
        try { if (tts != null) { tts.stop(); tts.shutdown(); tts = null; } } catch (Exception e) { }
        try { if (web != null) { web.removeJavascriptInterface("MemiCutAndroid"); web.destroy(); } } catch (Exception e) { }
        super.onDestroy();
    }

    /** JavaScript bridge exposed as window.MemiCutAndroid */
    public class Bridge {
        private OutputStream out;
        private Uri uri;
        private String pendingFileMime;

        @JavascriptInterface public String begin(String name, String mime) {
            try {
                closePending(false);
                String safe = (name == null ? "file" : name).replaceAll("[^A-Za-z0-9._ -]", "_");
                if (mime == null || mime.isEmpty()) mime = "application/octet-stream";
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                Uri collection;
                if (mime.startsWith("video/")) { collection = MediaStore.Video.Media.EXTERNAL_CONTENT_URI; v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/MemiCut"); }
                else if (mime.startsWith("image/")) { collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI; v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/MemiCut"); }
                else { collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI; v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MemiCut"); }
                Uri u = getContentResolver().insert(collection, v);
                if (u == null) return "";
                OutputStream os = getContentResolver().openOutputStream(u, "w");
                if (os == null) { getContentResolver().delete(u, null, null); return ""; }
                uri = u; out = os; pendingFileMime = mime;
                return u.toString();
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface public boolean write(String b64) {
            if (out == null) return false;
            try { out.write(Base64.decode(b64, Base64.DEFAULT)); return true; }
            catch (Exception e) { return false; }
        }

        @JavascriptInterface public String end() {
            try {
                if (out != null) { out.flush(); out.close(); }
                String s = uri != null ? uri.toString() : "";
                out = null; uri = null;
                return s;
            } catch (Exception e) { closePending(true); return ""; }
        }

        @JavascriptInterface public void cancel() { closePending(true); }
        private void closePending(boolean delete) {
            try { if (out != null) out.close(); } catch (Exception e) { }
            if (delete && uri != null) { try { getContentResolver().delete(uri, null, null); } catch (Exception e) { } }
            out = null; uri = null;
        }

        @JavascriptInterface public void share(final String uriStr, final String mime, final String title) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime == null ? "*/*" : mime);
                    i.putExtra(Intent.EXTRA_STREAM, Uri.parse(uriStr));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, title == null ? "Share" : title));
                } catch (Exception e) { Toast.makeText(MainActivity.this, "Could not open share sheet.", Toast.LENGTH_SHORT).show(); }
            });
        }

        @JavascriptInterface public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                try {
                    if (on) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                            try { requestPermissions(new String[]{ Manifest.permission.POST_NOTIFICATIONS }, REQ_NOTIF); } catch (Exception pe) { }
                        }
                    } else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    // Keep the WebView renderer at high priority even while minimized so background export keeps rendering frames.
                    try {
                        if (web != null) {
                            if (Build.VERSION.SDK_INT >= 26) {
                                web.setRendererPriorityPolicy(on ? WebView.RENDERER_PRIORITY_IMPORTANT : WebView.RENDERER_PRIORITY_BOUND, false);
                            }
                            if (on) web.resumeTimers();
                        }
                    } catch (Exception re) { }
                    Intent svc = new Intent(MainActivity.this, ExportService.class);
                    if (on) { if (Build.VERSION.SDK_INT >= 26) startForegroundService(svc); else startService(svc); }
                    else stopService(svc);
                } catch (Exception e) { }
            });
        }

        @JavascriptInterface public void exportProgress(final int percent, final String text) {
            ExportService.updateProgress(percent, text);
        }

        @JavascriptInterface public void exportDone(final String name) {
            if (appVisible) return;
            runOnUiThread(() -> { try { ExportService.showDone(MainActivity.this, name); } catch (Exception e) { } });
        }

        @JavascriptInterface public void toast(final String msg) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, msg == null ? "" : msg, Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface public void ttsSpeak(final String text, final String lang, final float rate, final float pitch, final String reqId) {
            if (text == null || text.trim().isEmpty() || reqId == null) { sendTtsResult(reqId == null ? "" : reqId, "", "empty_text"); return; }
            if (text.length() > 2500) { sendTtsResult(reqId, "", "text_too_long"); return; }
            final String t = text.trim();
            final String rid = reqId;
            Runnable job = () -> runOnUiThread(() -> {
                try {
                    if (tts == null || !ttsReady) { sendTtsResult(rid, "", "tts_not_ready"); return; }
                    Locale loc = Locale.forLanguageTag(lang == null || lang.trim().isEmpty() ? "en-IN" : lang.trim());
                    int av = tts.setLanguage(loc);
                    if (av == TextToSpeech.LANG_MISSING_DATA || av == TextToSpeech.LANG_NOT_SUPPORTED) {
                        loc = Locale.forLanguageTag("en-IN");
                        av = tts.setLanguage(loc);
                        if (av == TextToSpeech.LANG_MISSING_DATA || av == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.US);
                    }
                    tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate <= 0 ? 1.0f : rate)));
                    tts.setPitch(Math.max(0.5f, Math.min(2.0f, pitch <= 0 ? 1.0f : pitch)));
                    File out = new File(getCacheDir(), "tts_" + rid.replaceAll("[^A-Za-z0-9_]", "_") + ".wav");
                    if (out.exists()) out.delete();
                    ttsFiles.put(rid, out);
                    int r = tts.synthesizeToFile(t, null, out, rid);
                    if (r != TextToSpeech.SUCCESS) { ttsFiles.remove(rid); try { out.delete(); } catch (Exception e) { } sendTtsResult(rid, "", "synth_failed"); }
                } catch (Exception e) { sendTtsResult(rid, "", "tts_exception"); }
            });
            if (!ttsReady) ttsPending.add(job); else job.run();
        }

        @JavascriptInterface public String getEdition() { return BuildConfig.EDITION; }

        @JavascriptInterface public String getVersionName() {
            try { PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0); return pi.versionName == null ? "" : pi.versionName; }
            catch (Exception e) { return ""; }
        }

        @JavascriptInterface public int getVersionCode() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                return (int) (Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
            } catch (Exception e) { return 0; }
        }

        @JavascriptInterface public void openLink(final String url) {
            if (url == null || url.trim().isEmpty()) return;
            final String u = url.trim();
            // Only allow web links from the app bridge (blocks file/content/javascript/intent schemes).
            if (!(u.startsWith("https://") || u.startsWith("http://"))) return;
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(u));
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/rabindra112-memeroll/MemiCut/releases/latest"));
                        fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(fallback);
                    } catch (Exception e2) {
                        Toast.makeText(MainActivity.this, "No browser found to open this link.", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }
    }
}
