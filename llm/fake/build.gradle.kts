plugins {
    alias(libs.plugins.kotlin.jvm)
}

dependencies {
    implementation(project(":llm:api"))
    implementation(project(":core:model"))
}
