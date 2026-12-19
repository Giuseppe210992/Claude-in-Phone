plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "app.cip.surface.accessibility"
    compileSdk = libs.versions.android.compileSdk.get().toInt()

    defaultConfig {
        minSdk = libs.versions.android.minSdk.get().toInt()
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

    testImplementation(rootProject.libs.kotlin.test.junit5)
    testImplementation(rootProject.libs.junit.jupiter.params)
    testRuntimeOnly(rootProject.libs.junit.platform.launcher)
}

tasks.withType<Test>().configureEach { useJUnitPlatform() }
