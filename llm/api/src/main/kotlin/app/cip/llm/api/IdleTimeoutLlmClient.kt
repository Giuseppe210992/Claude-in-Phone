package app.cip.llm.api

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.channelFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/**
 * Se il provider non emette nulla per [firstEvent] (primo evento) o per [idle] (dopo), annulla la richiesta ed emette
 * un errore di rete ripetibile: senza questo una connessione appesa blocca l'agente in "planning" per minuti.
 * Va messo SOTTO `RetryingLlmClient`, cosi' ogni tentativo ha il suo limite.
 */
class IdleTimeoutLlmClient(
    private val delegate: LlmClient,
    private val firstEvent: Duration = 60.seconds,
    private val idle: Duration = 60.seconds,
) : LlmClient {
    override val provider: String get() = delegate.provider

    override fun stream(request: LlmRequest): Flow<LlmEvent> = channelFlow {
        coroutineScope {
            val inbox = Channel<LlmEvent>(Channel.RENDEZVOUS)
            val producer = launch(start = CoroutineStart.UNDISPATCHED) {
                try {
                    delegate.stream(request).collect { inbox.send(it) }
                    inbox.close()
                } catch (e: CancellationException) {
                    inbox.close()
                    throw e
                } catch (e: Throwable) {
                    inbox.close(e)
                }
            }
            var wait = firstEvent
            while (true) {
                val received = withTimeoutOrNull(wait) { inbox.receiveCatching() }
                if (received == null) {
                    producer.cancel()
                    send(LlmEvent.Failed(LlmError.Network("nessuna risposta dal modello in ${wait.inWholeSeconds} s")))
                    return@coroutineScope
                }
                if (received.isClosed) {
                    received.exceptionOrNull()?.let { throw it }
                    return@coroutineScope
                }
                send(received.getOrThrow())
                wait = idle
            }
        }
    }
}
