import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.dsl.KotlinJvmProjectExtension

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.jvm) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.kotlin.compose) apply false
}

val jvmTargetVersion = libs.versions.jvm.target.get()

/** Moduli che devono restare Kotlin/JVM puri (docs/ARCHITECTURE.md §1.1). */
val pureModules = setOf(
    ":core:model", ":core:agent", ":core:tools", ":core:policy",
    ":llm:api", ":llm:fake", ":llm:openai", ":surface:api",
)

/** Moduli JVM che dipendono da un SDK di provider: stessa configurazione dei puri, ma possono importare com.anthropic.*. */
val sdkJvmModules = setOf(":llm:anthropic")
val jvmModules = pureModules + sdkJvmModules

/** Dipendenze di progetto ammesse per modulo (docs/ARCHITECTURE.md §1.1). ":app" può dipendere da tutto. */
val allowedProjectDeps = mapOf(
    ":core:model" to emptySet(),
    ":llm:api" to setOf(":core:model"),
    ":surface:api" to setOf(":core:model"),
    ":core:tools" to setOf(":core:model", ":surface:api"),
    ":core:policy" to setOf(":core:model", ":surface:api"),
    ":core:agent" to setOf(":core:model", ":core:tools", ":core:policy", ":llm:api", ":surface:api", ":llm:fake"), // llm:fake solo come testImplementation
    ":core:audit" to setOf(":core:model"),
    ":llm:anthropic" to setOf(":llm:api", ":core:model"),
    ":llm:openai" to setOf(":llm:api", ":core:model"),
    ":llm:fake" to setOf(":llm:api", ":core:model"),
    ":surface:webview" to setOf(":surface:api", ":core:model", ":core:policy"),
    ":surface:accessibility" to setOf(":surface:api", ":core:model", ":core:policy"),
)

subprojects {
    if (path in pureModules) {
        // Ogni modulo puro dichiara da sé il plugin Kotlin/JVM; qui si fissa la configurazione comune.
        afterEvaluate {
            check(pluginManager.hasPlugin("org.jetbrains.kotlin.jvm")) {
                "$path è un modulo JVM puro: deve applicare il plugin kotlin-jvm"
            }
            check(!pluginManager.hasPlugin("com.android.base")) {
                "$path è un modulo JVM puro: non può applicare plugin Android"
            }
        }
    }
    if (path in jvmModules) pluginManager.withPlugin("org.jetbrains.kotlin.jvm") {
        extensions.configure<JavaPluginExtension> {
            sourceCompatibility = JavaVersion.toVersion(jvmTargetVersion)
            targetCompatibility = JavaVersion.toVersion(jvmTargetVersion)
        }
        extensions.configure<KotlinJvmProjectExtension> {
            compilerOptions {
                jvmTarget.set(JvmTarget.fromTarget(jvmTargetVersion))
                allWarningsAsErrors.set(true)
            }
        }

        dependencies {
            "testImplementation"(rootProject.libs.kotlin.test.junit5)
            "testImplementation"(rootProject.libs.junit.jupiter.params)
            "testRuntimeOnly"(rootProject.libs.junit.platform.launcher)
        }

        tasks.withType<Test>().configureEach { useJUnitPlatform() }

        // Un modulo puro non deve mai importare Android né l'SDK di un provider LLM.
        if (path in pureModules) {
        val checkPureSources = tasks.register("checkPureSources") {
            group = "verification"
            description = "Fallisce se un modulo JVM puro importa android.*, androidx.* o com.anthropic.*"
            val sources = fileTree("src") { include("**/*.kt") }
            inputs.files(sources)
            doLast {
                val forbidden = Regex("""^\s*import\s+(android|androidx|com\.anthropic)\.""", RegexOption.MULTILINE)
                val offenders = sources.files.filter { forbidden.containsMatchIn(it.readText()) }
                if (offenders.isNotEmpty()) {
                    throw GradleException(
                        "Import vietati in un modulo JVM puro:\n" + offenders.joinToString("\n") { "  $it" },
                    )
                }
            }
        }
        tasks.named("check") { dependsOn(checkPureSources) }
        }
        // llm:anthropic può usare com.anthropic ma non Android.
        if (path in sdkJvmModules) {
            val checkNoAndroid = tasks.register("checkNoAndroid") {
                group = "verification"
                val sources = fileTree("src") { include("**/*.kt") }
                inputs.files(sources)
                doLast {
                    val forbidden = Regex("""^\s*import\s+(android|androidx)\.""", RegexOption.MULTILINE)
                    val offenders = sources.files.filter { forbidden.containsMatchIn(it.readText()) }
                    if (offenders.isNotEmpty()) throw GradleException("Import Android vietati in $path:\n" + offenders.joinToString("\n") { "  $it" })
                }
            }
            tasks.named("check") { dependsOn(checkNoAndroid) }
        }
    }
}

// Verifica il grafo di dipendenze tra moduli rispetto alla tabella dell'architettura.
val verifyModuleGraph = tasks.register("verifyModuleGraph") {
    group = "verification"
    description = "Fallisce se un modulo dipende da un modulo non ammesso da docs/ARCHITECTURE.md §1.1"
    val graph = provider {
        // I progetti contenitore (:core, :llm, :surface) non hanno build file: non sono moduli.
        subprojects.filter { it.buildFile.exists() }.associate { p ->
            p.path to p.configurations
                .flatMap { it.dependencies.withType(ProjectDependency::class.java) }
                .map { it.path }
                .filter { it != p.path }
                .toSet()
        }
    }
    doLast {
        val violations = graph.get().flatMap { (module, deps) ->
            if (module == ":app") emptyList()
            else {
                val allowed = allowedProjectDeps[module]
                    ?: throw GradleException("Modulo $module assente da allowedProjectDeps: aggiornare build.gradle.kts e l'architettura")
                (deps - allowed).map { "$module -> $it" }
            }
        }
        if (violations.isNotEmpty()) {
            throw GradleException("Dipendenze non ammesse:\n" + violations.joinToString("\n") { "  $it" })
        }
    }
}

tasks.register("check") {
    group = "verification"
    dependsOn(verifyModuleGraph)
}
