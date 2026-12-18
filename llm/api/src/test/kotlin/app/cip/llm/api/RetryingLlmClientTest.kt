package app.cip.llm.api

import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import java.io.IOException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.seconds

class RetryingLlmClientTest {
    private val rate = LlmEvent.Failed(LlmError.RateLimited(null))
    private val sleeps = mutableListOf<Duration>()
    private fun wrap(c: LlmClient, attempts: Int = 3) =
        RetryingLlmClient(c, attempts, baseDelay = 100.milliseconds, random = kotlin.random.Random(1), sleep = { sleeps += it })

    @Test fun twoRateLimitsThenSuccessYieldsOneSuccessfulStream() = runBlocking {
        val inner = StepClient(events(rate), events(rate), events(*OK))
        val out = wrap(inner).stream(req()).toList()
        assertEquals(OK.toList(), out)
        assertEquals(3, inner.calls)
        assertEquals(2, sleeps.size)
        assert(sleeps[1] > sleeps[0]) { "il backoff deve crescere" }
    }

    @Test fun errorAfterTheFirstEventIsNotRetried() = runBlocking {
        val inner = StepClient(events(LlmEvent.TextDelta("a"), rate), events(*OK))
        val out = wrap(inner).stream(req()).toList()
        assertEquals(listOf(LlmEvent.TextDelta("a"), rate), out)
        assertEquals(1, inner.calls)
        assertEquals(0, sleeps.size)
    }

    @Test fun nonRetryableErrorsPassThroughImmediately() = runBlocking {
        val inner = StepClient(events(LlmEvent.Failed(LlmError.Unauthorized)))
        assertEquals(listOf<LlmEvent>(LlmEvent.Failed(LlmError.Unauthorized)), wrap(inner).stream(req()).toList())
        assertEquals(1, inner.calls)
    }

    @Test fun givesUpAfterMaxAttemptsAndReportsTheLastError() = runBlocking {
        val inner = StepClient(events(rate))
        assertEquals(listOf<LlmEvent>(rate), wrap(inner, 3).stream(req()).toList())
        assertEquals(3, inner.calls)
    }

    @Test fun retryAfterIsRespected() = runBlocking {
        val inner = StepClient(events(LlmEvent.Failed(LlmError.Overloaded(7.seconds))), events(*OK))
        wrap(inner).stream(req()).toList()
        assertEquals(listOf(7.seconds), sleeps)
    }

    @Test fun transportExceptionsBecomeRetryableNetworkErrors() = runBlocking {
        val inner = StepClient(throwing(IOException("segreto nel messaggio")), events(*OK))
        assertEquals(OK.toList(), wrap(inner).stream(req()).toList())
        val failing = StepClient(throwing(IOException("segreto nel messaggio")))
        val last = wrap(failing, 2).stream(req()).toList().single()
        assertIs<LlmEvent.Failed>(last)
        assertEquals("IOException", (last.error as LlmError.Network).cause)
    }

    @Test fun backoffIsCapped() = runBlocking {
        val c = RetryingLlmClient(StepClient(events(rate)), 6, 10.seconds, 15.seconds, kotlin.random.Random(1)) { sleeps += it }
        c.stream(req()).toList()
        assert(sleeps.all { it <= 15.seconds })
    }
}
