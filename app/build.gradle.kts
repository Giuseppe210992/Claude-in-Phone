plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "app.cip.app"
    compileSdk = libs.versions.android.compileSdk.get().toInt()

    defaultConfig {
        applicationId = "app.cip"
        minSdk = libs.versions.android.minSdk.get().toInt()
        targetSdk = libs.versions.android.targetSdk.get().toInt()
        versionCode = 1
        versionName = "0.1.0"
    }

    // Chiave di firma "da sideload" del progetto, committata di proposito e NON segreta (password nota):
    // serve solo a dare agli APK una firma stabile, cosi' ogni build si installa sopra la precedente.
    // Non e' una chiave di pubblicazione: per il Play Store va creata una chiave privata a parte.
    signingConfigs {
        create("sideload") {
            storeFile = file("signing/cip-sideload.jks")
            storePassword = "cipsideload"
            keyAlias = "cip"
            keyPassword = "cipsideload"
        }
    }

    buildTypes {
        debug { signingConfig = signingConfigs.getByName("sideload") }
        release {
            // R8 spento: l'app non e' mai stata provata con la minificazione (Jackson/OkHttp via reflection).
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("sideload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.toVersion(libs.versions.jvm.target.get())
        targetCompatibility = JavaVersion.toVersion(libs.versions.jvm.target.get())
    }

    buildFeatures {
        compose = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.fromTarget(libs.versions.jvm.target.get()))
    }
}

dependencies {
    implementation(project(":core:model"))
    implementation(project(":core:agent"))
    implementation(project(":core:tools"))
    implementation(project(":core:policy"))
    implementation(project(":core:audit"))
    implementation(project(":llm:api"))
    implementation(project(":llm:anthropic"))
    implementation(project(":llm:openai"))
    implementation(project(":surface:api"))
    implementation(project(":surface:webview"))
    implementation(project(":surface:accessibility"))

    implementation(platform(libs.compose.bom))
    implementation(libs.compose.material3)
    implementation(libs.activity.compose)
    implementation(libs.kotlinx.coroutines.android)

    testImplementation(project(":llm:fake"))
    testImplementation(libs.kotlin.test.junit5)
    testRuntimeOnly(libs.junit.platform.launcher)
}

// I test dell'app sono JVM (logica di sessione senza Android): JUnit 5 come negli altri moduli.
tasks.withType<Test>().configureEach { useJUnitPlatform() }
