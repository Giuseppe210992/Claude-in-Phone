package app.cip.llm.api

import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue
import kotlin.time.Duration.Companion.milliseconds

class IdleTimeoutLlmClientTest {
    private fun test(block: suspend () -> Unit) = runBlocking { block() }
    private fun client(f: () -> Flow<LlmEvent>) = IdleTimeoutLlmClient(StepClient(f), 150.milliseconds, 150.milliseconds)

    @Test fun `inoltra gli eventi di una risposta normale`() = test {
        val out = client(events(*OK)).stream(req()).toList()
        assertEquals(OK.toList(), out)
    }

    @Test fun `nessun evento entro il limite diventa un errore di rete ripetibile`() = test {
        var cancelled = false
        val out = client { flow { try { awaitCancellation() } finally { cancelled = true } } }.stream(req()).toList()
        val failed = out.single() as LlmEvent.Failed
        assertIs<LlmError.Network>(failed.error)
        assertTrue(failed.error.retryable)
        assertTrue(cancelled, "la richiesta appesa va annullata")
    }

    @Test fun `un silenzio a meta' del flusso e' un errore dopo gli eventi gia' emessi`() = test {
        val out = client { flow { emit(LlmEvent.TextDelta("a")); delay(2_000); emit(LlmEvent.TextDelta("b")) } }.stream(req()).toList()
        assertEquals(LlmEvent.TextDelta("a"), out[0])
        assertIs<LlmEvent.Failed>(out[1])
        assertEquals(2, out.size)
    }

    @Test fun `un'eccezione del delegato si propaga`() = test {
        val r = runCatching { client(throwing(IllegalStateException("x"))).stream(req()).toList() }
        assertIs<IllegalStateException>(r.exceptionOrNull())
    }

    @Test fun `sotto il retry un tentativo appeso viene ripetuto`() = test {
        val steps = StepClient({ flow { awaitCancellation() } }, events(*OK))
        val retrying = RetryingLlmClient(IdleTimeoutLlmClient(steps, 100.milliseconds, 100.milliseconds), sleep = {})
        assertEquals(OK.toList(), retrying.stream(req()).toList())
        assertEquals(2, steps.calls)
    }
}
