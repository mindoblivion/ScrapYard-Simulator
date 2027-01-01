# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Keep the Activity and its WebView bridge as a unit. The bridge is a non-static inner
# class and R8 previously merged an outer Activity method into bridge.vibrate despite
# @Keep on the bridge entry points. Keeping both classes prevents cross-class merging.
-keep class com.mindoblivion.scrapyard.MainActivity { *; }
-keep class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge { *; }

# R8 has continued to merge bridge.vibrate(long) into billingState() in the optimized
# release mapping even with the class/member keep rules above. Explicitly prohibit
# class merging/inlining for this JS-exposed inner bridge. WebView resolves these
# methods by their literal Java names, so a merge/rename breaks runtime callbacks.
-nevermerge class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge
-neverclassinline class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge
-keepclassmembers class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge {
    public void vibrate(long);
    public java.lang.String getPlatform();
    public java.lang.String getStore();
    public void exportSaveJson(java.lang.String,java.lang.String);
    public void requestImportSaveJson();
    public java.lang.String billingState();
    public void billingPurchase();
    public void billingRestore();
    public void exitApp();
}

# Keep WebView JS bridge methods so R8 minification preserves native callbacks.
# The web game calls these by name through window.AndroidBridge; a renamed method silently
# becomes undefined in JS (no crash, the feature just stops working).
-keepattributes JavascriptInterface,*Annotation*,InnerClasses,EnclosingMethod
-keep class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge { *; }
-keepclassmembers class com.mindoblivion.scrapyard.MainActivity$AndroidPlatformBridge {
    @android.webkit.JavascriptInterface <methods>;
    public *;
}
# Any other class that exposes @JavascriptInterface methods.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Google Play Billing. The library ships consumer rules, but the Yard Owner Pass is the only
# revenue path, so keep its API surface explicitly rather than rely on them.
-keep class com.android.billingclient.api.** { *; }
-keep class com.android.vending.billing.** { *; }
-dontwarn com.android.billingclient.**

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Amazon Appstore IAP. Preserve SDK callbacks and receipt model fields used by reflection.
-keep class com.amazon.device.iap.** { *; }
-keep class com.amazon.device.iap.model.** { *; }
-dontwarn com.amazon.device.iap.**
