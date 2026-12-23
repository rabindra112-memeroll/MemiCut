# Keep the JavaScript bridge methods used by the WebView app
-keepclassmembers class com.memicut.app.MainActivity$Bridge {
    public *;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keep class com.memicut.app.BuildConfig { *; }
