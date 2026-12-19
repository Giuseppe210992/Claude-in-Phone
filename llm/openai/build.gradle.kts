plugins {
    alias(libs.plugins.kotlin.jvm)
}

// Client per le API "chat/completions" compatibili OpenAI: Gemini (endpoint di compatibilita'), FreeLLMAPI, Groq...
// Solo JDK (HttpURLConnection) + kotlinx-serialization: nessuna dipendenza nuova, gira identico su JVM e Android.
dependencies {
    api(project(":llm:api"))
    implementation(project(":core:model"))
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.coroutines.core)
}
