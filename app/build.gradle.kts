plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.kotlin.compose)
}

// Release identity lives in gradle.properties (APP_ID) so it changes in one line.
// VERSION_CODE / VERSION_NAME can be passed by CI: ./gradlew bundleRelease -PVERSION_CODE=12
val appId: String = providers.gradleProperty("APP_ID").get()
val appVersionCode: Int =
    providers.gradleProperty("VERSION_CODE").orNull?.toIntOrNull()
        ?: providers.gradleProperty("DEFAULT_VERSION_CODE").get().toInt()
val appVersionName: String =
    providers.gradleProperty("VERSION_NAME").orNull?.takeIf { it.isNotBlank() }
        ?: providers.gradleProperty("DEFAULT_VERSION_NAME").get()

android {
  namespace = "com.mindoblivion.scrapyard"
  compileSdk { version = release(37) { minorApiLevel = 1 } }

  defaultConfig {
    applicationId = appId
    minSdk = 24
    targetSdk = 36
    versionCode = appVersionCode
    versionName = appVersionName

    testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
  }

  // One codebase, two storefronts. `play` ships Google Play Billing (Yard Owner
  // Pass); `amazon` (Fire tablets) ships no Google/Play library at all and hides
  // the Pass for v1.0 (Amazon IAP is planned for v1.1). The web bundle reads
  // the store through AndroidBridge.getStore().
  flavorDimensions += "store"
  productFlavors {
    create("play") {
      dimension = "store"
      buildConfigField("String", "STORE", "\"play\"")
    }
    create("amazon") {
      dimension = "store"
      buildConfigField("String", "STORE", "\"amazon\"")
      // Public endpoint only; the RVS shared secret stays in Worker secrets.
      val rvsUrl = providers.gradleProperty("AMAZON_RVS_URL")
        .orElse(providers.environmentVariable("AMAZON_RVS_URL"))
        .getOrElse("")
      require(rvsUrl.isBlank() || rvsUrl.startsWith("https://")) {
        "AMAZON_RVS_URL must be an HTTPS endpoint"
      }
      buildConfigField("String", "AMAZON_RVS_URL", "\"$rvsUrl\"")
    }
  }

  // Do not remove or modify these signingConfigs. They are necessary for building, installing,
  // and updating Android apps in AI Studio.
  signingConfigs {
    create("release") {
      val keystorePath = System.getenv("KEYSTORE_PATH") ?: "${rootDir}/my-upload-key.jks"
      storeFile = file(keystorePath)
      storePassword = System.getenv("STORE_PASSWORD")
      keyAlias = "upload"
      keyPassword = System.getenv("KEY_PASSWORD")
    }
    create("debugConfig") {
      storeFile = file("${rootDir}/debug.keystore")
      storePassword = "android"
      keyAlias = "androiddebugkey"
      keyPassword = "android"
    }
  }

  buildTypes {
    release {
      isCrunchPngs = false
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
      // Do not remove or modify this signingConfig assignment. It is necessary for Android apps in
      // AI Studio.
      signingConfig = signingConfigs.getByName("release")
    }
    debug {
      // Do not remove or modify this signingConfig assignment. It is necessary for Android apps in
      // AI Studio.
      signingConfig = signingConfigs.getByName("debugConfig")
    }
  }
  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_11
    targetCompatibility = JavaVersion.VERSION_11
  }
  buildFeatures {
    compose = true
    buildConfig = true
  }
  testOptions { unitTests { isIncludeAndroidResources = true } }
  dependenciesInfo {
    includeInApk = false
    includeInBundle = true
  }
}

// Kept deliberately small so the Play Data safety form stays minimal: no analytics,
// ads, Firebase, networking, camera or location libraries. Play Billing is the only
// Google Play service the play flavor talks to; the amazon flavor has none.
dependencies {
  implementation(platform(libs.androidx.compose.bom))
  implementation(libs.androidx.activity.compose)
  implementation(libs.androidx.compose.foundation)
  implementation(libs.androidx.compose.ui)
  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.webkit)
  implementation(libs.androidx.core.splashscreen)
  add("playImplementation", libs.play.billing)
  add("amazonImplementation", libs.amazon.appstore.sdk)
  implementation(libs.androidx.fragment.ktx)
  testImplementation(libs.androidx.core)
  testImplementation(libs.androidx.junit)
  testImplementation(libs.junit)
  testImplementation(libs.robolectric)
  androidTestImplementation(platform(libs.androidx.compose.bom))
  androidTestImplementation(libs.androidx.espresso.core)
  androidTestImplementation(libs.androidx.junit)
  androidTestImplementation(libs.androidx.runner)
}
