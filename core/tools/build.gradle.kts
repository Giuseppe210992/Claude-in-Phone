plugins {
    alias(libs.plugins.kotlin.jvm)
}

dependencies {
    implementation(project(":core:model"))
    implementation(project(":surface:api"))
    implementation(libs.kotlinx.coroutines.core)
}
