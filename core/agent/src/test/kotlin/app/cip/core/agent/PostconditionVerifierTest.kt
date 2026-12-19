package app.cip.core.agent

import app.cip.core.model.ToolResult
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class PostconditionVerifierTest {
    private val ok = ToolResult.ok("c1", "ok", 1)

    private fun verifier(vararg after: app.cip.core.model.Snapshot): PostconditionVerifier {
        val queue = after.toMutableList()
        return PostconditionVerifier { queue.removeFirst() }
    }

    @Test
    fun tapWithAChangedPageIsReported() = runBlocking {
        val before = snapshot("s1", "https://example.org/a")
        val outcome = verifier(snapshot("s2", "https://example.org/b")).verify(call("c1", "tap", "ref" to "e1"), ok, before)
        assertTrue(outcome.ok)
        assertTrue("cambiata" in outcome.note)
    }

    @Test
    fun tapWithoutChangeStaysOkButWarns() = runBlocking {
        val before = snapshot("s1")
        val outcome = verifier(snapshot("s2")).verify(call("c1", "tap", "ref" to "e1"), ok, before)
        assertTrue(outcome.ok)
        assertTrue("Nessun cambiamento" in outcome.note)
    }

    @Test
    fun typeSucceedsWhenTheFieldHoldsTheText() = runBlocking {
        val after = snapshot("s2", "https://example.org/", Triple("e5", "Nome", "Mario"))
        val outcome = verifier(after).verify(call("c1", "type", "ref" to "e5", "text" to "Mario"), ok, snapshot("s1"))
        assertTrue(outcome.ok)
    }

    @Test
    fun typeAcceptsARedactedValue() = runBlocking {
        val after = snapshot("s2", "https://example.org/", Triple("e5", "Email", "«REDACTED:email#1»"))
        val outcome = verifier(after).verify(call("c1", "type", "ref" to "e5", "text" to "mario@example.org"), ok, snapshot("s1"))
        assertTrue(outcome.ok)
    }

    @Test
    fun typeFailsWhenTheFieldHasOtherText() = runBlocking {
        val after = snapshot("s2", "https://example.org/", Triple("e5", "Nome", "altro"))
        val outcome = verifier(after).verify(call("c1", "type", "ref" to "e5", "text" to "Mario"), ok, snapshot("s1"))
        assertFalse(outcome.ok)
    }

    @Test
    fun typeWithSubmitToleratesAMissingField() = runBlocking {
        val outcome = verifier(snapshot("s2")).verify(call("c1", "type", "ref" to "e5", "text" to "x", "submit" to "true"), ok, snapshot("s1"))
        assertTrue(outcome.ok)
    }

    @Test
    fun openUrlComparesTheHost() = runBlocking {
        val good = verifier(snapshot("s2", "https://www.example.org/home")).verify(call("c1", "open_url", "url" to "https://example.org/x"), ok, snapshot("s1"))
        val bad = verifier(snapshot("s2", "https://altro.test/")).verify(call("c1", "open_url", "url" to "https://example.org/x"), ok, snapshot("s1"))
        assertTrue(good.ok)
        assertFalse(bad.ok)
        assertEquals(true, "altro.test" in bad.note)
    }

    @Test
    fun toolsWithoutPostconditionDoNotObserve() = runBlocking {
        val outcome = PostconditionVerifier { error("non deve osservare") }.verify(call("c1", "scroll"), ok, snapshot("s1"))
        assertTrue(outcome.ok)
    }
}
