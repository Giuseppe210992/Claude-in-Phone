plugins {
    alias(libs.plugins.kotlin.jvm)
}

dependencies {
    api(project(":core:model"))
    api(project(":surface:api"))
    api(libs.kotlinx.coroutines.core)
}
