plugins {
    alias(libs.plugins.kotlin.jvm)
}

dependencies {
    implementation(project(":core:model"))
    implementation(project(":core:tools"))
    implementation(project(":core:policy"))
    implementation(project(":llm:api"))
    implementation(project(":surface:api"))
    implementation(libs.kotlinx.coroutines.core)
    testImplementation(project(":llm:fake"))
}
