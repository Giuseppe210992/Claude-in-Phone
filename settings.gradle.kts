pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Claude-in-Phone"

// Moduli Kotlin/JVM puri: nessuna dipendenza Android (vedi docs/ARCHITECTURE.md §1.1).
include(":core:model", ":core:agent", ":core:tools", ":core:policy")
include(":llm:api", ":llm:fake")
include(":surface:api")

// Moduli Android.
include(":core:audit", ":llm:anthropic", ":llm:openai")
include(":surface:webview", ":surface:accessibility")
include(":app")
