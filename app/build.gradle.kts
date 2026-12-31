plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.kotlin.compose)
}

// Release identity lives in gradle.properties (APP_ID) so it changes in one line.
// VERSION_CODE / VERSION_NAME can be passed by CI: ./gradlew bundlePlayRelease -PVERSION_CODE=12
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

  flavorDimensions += "store"
  productFlavors {
    create("play") { dimension = "store" }
    create("amazon") {
      dimension = "store"
      // Public endpoint only; the RVS shared secret remains server-side.
      val rvsUrl = providers.gradleProperty("AMAZON_RVS_URL")
        .orElse(providers.environmentVariable("AMAZON_RVS_URL"))
        .getOrElse("")
      val escapedRvsUrl = rvsUrl.replace("\\", "\\\\").replace("\"", "\\\"")
      buildConfigField("String", "AMAZON_RVS_URL", "\"$escapedRvsUrl\"")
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

// Keep the game lean: no analytics, ads, Firebase, camera or location libraries.
// Each store flavor adds only its own billing SDK and required network permissions.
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
  add("playImplementation", libs.androidx.fragment.ktx)
  testImplementation(libs.androidx.core)
  testImplementation(libs.androidx.junit)
  testImplementation(libs.junit)
  testImplementation(libs.robolectric)
  androidTestImplementation(platform(libs.androidx.compose.bom))
  androidTestImplementation(libs.androidx.espresso.core)
  androidTestImplementation(libs.androidx.junit)
  androidTestImplementation(libs.androidx.runner)
}
