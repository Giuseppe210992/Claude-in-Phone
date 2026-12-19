package app.cip.llm.api

import kotlinx.coroutines.flow.Flow

interface LlmClient {
    val provider: String

    /** Flusso freddo; la cancellazione chiude la connessione. Termina con `Stopped` oppure con `Failed`. */
    fun stream(request: LlmRequest): Flow<LlmEvent>
}
