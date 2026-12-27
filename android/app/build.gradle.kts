plugins { id("com.android.application") }

// web/config.js is the one place for these settings.
val config = file("../../web/config.js").readText()
fun setting(name: String) = Regex("""export const $name = "([^"]*)"""").find(config)?.groupValues?.get(1) ?: error("$name is missing from web/config.js")
val (webHost, webPath) = Regex("https://([^/]+)(/.*)").matchEntire(setting("WEB_ADDRESS"))?.destructured ?: error("WEB_ADDRESS must be a full https address")

android {
    namespace = "com.diptej7.sealednotes"
    compileSdk = 36
    defaultConfig {
        applicationId = setting("APP_ID")
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        manifestPlaceholders["webHost"] = webHost
        manifestPlaceholders["webPath"] = webPath
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    // One shared key for test builds, so a new one installs over the old one and keeps its notes.
    // It protects nothing and is public. The Play Store build needs its own private key.
    signingConfigs.getByName("debug") {
        storeFile = file("test-builds.keystore")
        storePassword = "android"
        keyAlias = "androiddebugkey"
        keyPassword = "android"
    }
    // The screens are the web page itself, copied in as they are.
    sourceSets["main"].assets.srcDir("../../web")
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint { abortOnError = true }
}

dependencies {
    implementation("androidx.activity:activity:1.10.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.webkit:webkit:1.14.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test:core:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
}
