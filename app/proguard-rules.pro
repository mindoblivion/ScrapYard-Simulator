# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Keep the WebView bridge as a standalone top-level class. It is registered with
# WebView.addJavascriptInterface and every public method is invoked by literal name
# from JavaScript. Keeping the class and methods prevents R8 shrinking, renaming,
# or optimizing away the runtime entry points.
-keep class com.mindoblivion.scrapyard.AndroidPlatformBridge { *; }
-keep class com.mindoblivion.scrapyard.AndroidHapticsBridge { *; }

# Keep WebView JS bridge methods so R8 minification preserves native callbacks.
# The web game calls these by name through window.AndroidBridge; a renamed method silently
# becomes undefined in JS (no crash, the feature just stops working).
-keepattributes JavascriptInterface,*Annotation*,InnerClasses,EnclosingMethod
-keep class com.mindoblivion.scrapyard.AndroidPlatformBridge { *; }
-keepclassmembers class com.mindoblivion.scrapyard.AndroidPlatformBridge {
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
