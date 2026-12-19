plugins {
    alias(libs.plugins.kotlin.jvm)
}

// Modulo JVM puro (nessun android.*): l'SDK ufficiale gira su JVM e lo si prova con test locali.
// Il suo funzionamento su un dispositivo Android (Jackson/OkHttp, minSdk 26) è lo "spike" di WP5: vedi ARCHITECTURE.md.
dependencies {
    api(project(":llm:api"))
    implementation(project(":core:model"))
    implementation(libs.anthropic.java)
    implementation(libs.kotlinx.coroutines.core)
}
