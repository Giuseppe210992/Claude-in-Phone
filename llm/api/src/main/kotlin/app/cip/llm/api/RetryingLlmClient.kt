package app.cip.llm.api

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flow
import kotlin.random.Random
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.seconds

/**
 * Ripete solo gli errori `retryable` e solo se per quel tentativo non è ancora stato emesso alcun evento:
 * uno stream a metà non si ripete. Backoff esponenziale con jitter; rispetta `retryAfter`.
 * L'SDK sottostante va configurato a 0 retry per non moltiplicare i tentativi.
 */
class RetryingLlmClient(
    private val delegate: LlmClient,
    private val maxAttempts: Int = 3,
    private val baseDelay: Duration = 500.milliseconds,
    private val maxDelay: Duration = 30.seconds,
    private val random: Random = Random.Default,
    private val sleep: suspend (Duration) -> Unit = { delay(it) },
) : LlmClient {
    init {
        require(maxAttempts >= 1) { "maxAttempts deve essere almeno 1" }
    }

    override val provider: String get() = delegate.provider

    override fun stream(request: LlmRequest): Flow<LlmEvent> = flow {
        var attempt = 1
        while (true) {
            var emitted = false
            var retryAfterFailure: LlmError? = null
            delegate.stream(request)
                // Guasto imprevisto del trasporto: diventa un errore di rete (solo il tipo, mai il messaggio).
                // `catch` vede solo gli errori a monte: quelli del chiamante a valle non vengono intercettati.
                .catch { e -> emit(LlmEvent.Failed(LlmError.Network(e::class.simpleName ?: "errore"))) }
                .collect { event ->
                    if (retryAfterFailure != null) return@collect
                    if (!emitted && event is LlmEvent.Failed && event.error.retryable && attempt < maxAttempts) {
                        retryAfterFailure = event.error
                        return@collect
                    }
                    emitted = true
                    emit(event)
                }
            val error = retryAfterFailure ?: return@flow
            sleep(delayFor(error, attempt))
            attempt++
        }
    }

    private fun delayFor(error: LlmError, attempt: Int): Duration {
        val hint = when (error) {
            is LlmError.RateLimited -> error.retryAfter
            is LlmError.Overloaded -> error.retryAfter
            else -> null
        }
        val exp = (baseDelay * (1 shl (attempt - 1)).toDouble()).coerceAtMost(maxDelay)
        val jittered = exp * (1.0 + random.nextDouble() * 0.25)
        return (hint ?: jittered).coerceAtMost(maxDelay)
    }
}
