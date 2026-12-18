package app.cip.core.tools

import app.cip.core.model.Snapshot
import app.cip.core.model.ToolCall
import app.cip.core.model.ToolResult
import app.cip.surface.api.ObserveOptions
import app.cip.surface.api.Surface
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.time.TimeSource

/**
 * Esegue una chiamata già approvata dalla policy: applica timeout e kill-switch e converte ogni esito in un [ToolResult].
 *
 * [killed] è lo stato del kill-switch (in WP4 `KillSwitch.engaged`). Se è già attivo non parte nulla; se si attiva
 * durante l'esecuzione, il lavoro in corso viene cancellato. Il gesto già consegnato al sistema non si richiama.
 */
class ToolExecutor(
    private val registry: ToolRegistry,
    private val killed: StateFlow<Boolean>,
) {
    private class KillSignal : RuntimeException("kill-switch")

    suspend fun execute(
        call: ToolCall,
        surface: Surface,
        snapshot: Snapshot,
        observe: suspend (ObserveOptions) -> Snapshot,
    ): ToolResult {
        val start = TimeSource.Monotonic.markNow()
        fun elapsed() = start.elapsedNow().inWholeMilliseconds

        if (killed.value) return toolError(call.id, ToolErrorCode.CANCELLED, "kill-switch attivo: nessuna azione eseguita.", elapsed())

        val bound = when (val bind = registry.bind(call)) {
            is ToolRegistry.Bind.Failed -> return toolError(call.id, bind.code, bind.message, elapsed())
            is ToolRegistry.Bind.Ok -> bind.call
        }
        if (surface.kind !in bound.spec.supportedSurfaces) {
            return toolError(call.id, ToolErrorCode.UNSUPPORTED_SURFACE, "il tool ${call.name} non è disponibile su questa superficie.", elapsed())
        }

        val ctx = ToolContext(call.id, surface, snapshot, observe)
        val outcome = try {
            withTimeoutOrNull(bound.spec.timeout) { runUnlessKilled(bound, ctx) }
        } catch (_: KillSignal) {
            return toolError(call.id, ToolErrorCode.CANCELLED, "kill-switch attivato durante l'esecuzione.", elapsed())
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // Solo il tipo: il messaggio potrebbe contenere testo della pagina.
            return toolError(call.id, ToolErrorCode.INTERNAL, "errore interno nel tool ${call.name} (${e::class.simpleName}).", elapsed())
        }
        return outcome?.copy(callId = call.id, durationMs = elapsed())
            ?: toolError(call.id, ToolErrorCode.TIMEOUT, "il tool ${call.name} non ha risposto entro ${bound.spec.timeout.inWholeMilliseconds} ms.", elapsed())
    }

    private suspend fun runUnlessKilled(bound: BoundCall<*>, ctx: ToolContext): ToolResult = coroutineScope {
        val watcher = launch {
            killed.first { it }
            throw KillSignal()
        }
        try {
            bound.run(ctx)
        } finally {
            watcher.cancel()
        }
    }
}
