package app.cip.llm.api

import app.cip.core.model.SessionId
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals

class BudgetGuardLlmClientTest {
    private val quota = listOf<LlmEvent>(LlmEvent.Failed(LlmError.QuotaExhausted))

    @Test fun recordsUsageAndBlocksOnceTheSessionCapIsReached() = runBlocking {
        val inner = StepClient(events(*OK))
        val guard = BudgetGuardLlmClient(inner, InMemoryUsageLedger(), BudgetLimits(perSession = 20))
        assertEquals(OK.toList(), guard.stream(req()).toList())   // usa 15 token
        assertEquals(OK.toList(), guard.stream(req()).toList())   // 15 < 20: passa, arriva a 30
        assertEquals(quota, guard.stream(req()).toList())
        assertEquals(2, inner.calls)
    }

    @Test fun otherSessionsAreNotBlockedBySessionCap() = runBlocking {
        val inner = StepClient(events(*OK))
        val guard = BudgetGuardLlmClient(inner, InMemoryUsageLedger(), BudgetLimits(perSession = 10))
        guard.stream(req()).toList()
        assertEquals(quota, guard.stream(req()).toList())
        assertEquals(OK.toList(), guard.stream(req(SessionId("altra"))).toList())
    }

    @Test fun dailyCapBlocksAcrossSessionsAndResetsNextDay() = runBlocking {
        var day = 100L
        val inner = StepClient(events(*OK))
        val guard = BudgetGuardLlmClient(inner, InMemoryUsageLedger { day }, BudgetLimits(perDay = 15))
        guard.stream(req(SessionId("a"))).toList()
        assertEquals(quota, guard.stream(req(SessionId("b"))).toList())
        day = 101
        assertEquals(OK.toList(), guard.stream(req(SessionId("b"))).toList())
    }

    @Test fun noLimitsMeansNoBlocking() = runBlocking {
        val guard = BudgetGuardLlmClient(StepClient(events(*OK)), InMemoryUsageLedger(), BudgetLimits())
        repeat(5) { assertEquals(OK.toList(), guard.stream(req()).toList()) }
    }
}
