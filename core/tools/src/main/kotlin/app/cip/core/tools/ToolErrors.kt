package app.cip.core.tools

import app.cip.core.model.ToolResult
import app.cip.surface.api.SurfaceError
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Codici stabili degli errori dei tool: stanno in `data.error_code` e in testa a `content`. */
enum class ToolErrorCode(val wire: String) {
    UNKNOWN_TOOL("unknown_tool"),
    INVALID_INPUT("invalid_input"),
    UNSUPPORTED_SURFACE("unsupported_surface"),
    TIMEOUT("timeout"),
    CANCELLED("cancelled"),
    STALE_SNAPSHOT("stale_snapshot"),
    REF_NOT_FOUND("ref_not_found"),
    SECURE_WINDOW("secure_window"),
    SERVICE_DISCONNECTED("service_disconnected"),
    UNSUPPORTED("unsupported"),
    SENSITIVE_FIELD("sensitive_field"),
    INTERNAL("internal"),
}

/** Errore per il modello: breve, azionabile, senza valori inseriti dall'utente o letti dalla pagina. */
fun toolError(callId: String, code: ToolErrorCode, message: String, durationMs: Long = 0): ToolResult = ToolResult(
    callId = callId,
    isError = true,
    content = "${code.wire}: $message",
    data = buildJsonObject { put("error_code", code.wire) },
    durationMs = durationMs,
)

/** Codice di errore di un risultato prodotto da [toolError], o null se non è un errore dei tool. */
val ToolResult.errorCode: String?
    get() = data?.get("error_code")?.let { (it as? kotlinx.serialization.json.JsonPrimitive)?.content }

internal fun SurfaceError.toResult(callId: String): ToolResult = when (this) {
    SurfaceError.StaleSnapshot ->
        toolError(callId, ToolErrorCode.STALE_SNAPSHOT, "snapshot_id obsoleto: chiama read_context e riprova con l'ultimo snapshot_id.")
    is SurfaceError.RefNotFound ->
        toolError(callId, ToolErrorCode.REF_NOT_FOUND, "il riferimento ${ref.value} non esiste nello snapshot: osserva di nuovo.")
    SurfaceError.SecureWindow ->
        toolError(callId, ToolErrorCode.SECURE_WINDOW, "la finestra è protetta e non può essere letta né comandata: chiedi all'utente di agire.")
    SurfaceError.ServiceDisconnected ->
        toolError(callId, ToolErrorCode.SERVICE_DISCONNECTED, "il servizio che controlla lo schermo non è attivo.")
    is SurfaceError.Unsupported ->
        toolError(callId, ToolErrorCode.UNSUPPORTED, "azione non supportata da questa superficie: $action.")
}
