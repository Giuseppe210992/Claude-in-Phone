package app.cip.llm.api

import kotlin.time.Duration

enum class StopReason { END_TURN, TOOL_USE, MAX_TOKENS, REFUSAL, OTHER }

sealed interface LlmEvent {
    data class TextDelta(val text: String) : LlmEvent
    data class ToolCallStarted(val id: String, val name: String) : LlmEvent

    /** [inputJson] è l'input completo, ma va comunque validato contro lo schema: può essere troncato o non valido. */
    data class ToolCallCompleted(val id: String, val name: String, val inputJson: String) : LlmEvent
    data class Usage(val inputTokens: Int, val outputTokens: Int, val cacheReadTokens: Int) : LlmEvent

    /** Ultimo evento di una risposta riuscita. [responseRef] vedi [LlmMessage.Assistant]. */
    data class Stopped(val reason: StopReason, val responseRef: String? = null) : LlmEvent
    data class Failed(val error: LlmError) : LlmEvent
}

sealed interface LlmError {
    val retryable: Boolean

    /** Testo breve per la UI e i log: mai contenuti della richiesta, mai chiavi. */
    val summary: String

    data class RateLimited(val retryAfter: Duration?) : LlmError {
        override val retryable = true
        override val summary get() = "limite di richieste raggiunto"
    }

    data class Overloaded(val retryAfter: Duration?) : LlmError {
        override val retryable = true
        override val summary get() = "servizio sovraccarico"
    }

    data class Network(val cause: String) : LlmError {
        override val retryable = true
        override val summary get() = "errore di rete ($cause)"
    }

    data object Unauthorized : LlmError {
        override val retryable = false
        override val summary get() = "chiave API non valida"
    }

    data object QuotaExhausted : LlmError {
        override val retryable = false
        override val summary get() = "quota o budget esauriti"
    }

    data class Refused(val category: String?) : LlmError {
        override val retryable = false
        override val summary get() = "il modello ha rifiutato la richiesta" + (category?.let { " ($it)" } ?: "")
    }

    data class BadRequest(val message: String) : LlmError {
        override val retryable = false
        override val summary get() = "richiesta non valida: $message"
    }
}
