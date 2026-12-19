plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "app.cip.surface.webview"
    compileSdk = libs.versions.android.compileSdk.get().toInt()

    defaultConfig {
        minSdk = libs.versions.android.minSdk.get().toInt()
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.toVersion(libs.versions.jvm.target.get())
        targetCompatibility = JavaVersion.toVersion(libs.versions.jvm.target.get())
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.fromTarget(libs.versions.jvm.target.get()))
    }
}

dependencies {
    api(project(":surface:api"))
    implementation(project(":core:model"))
    implementation(project(":core:policy"))

    api(platform(libs.compose.bom))
    api(libs.compose.ui)

    testImplementation(rootProject.libs.kotlin.test.junit5)
    testImplementation(rootProject.libs.junit.jupiter.params)
    testRuntimeOnly(rootProject.libs.junit.platform.launcher)
}

// I test sono JVM puri (WebPage è un'interfaccia: nessun WebView reale): JUnit 5 come negli altri moduli.
tasks.withType<Test>().configureEach { useJUnitPlatform() }
