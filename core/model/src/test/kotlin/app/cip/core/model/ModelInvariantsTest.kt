package app.cip.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ModelInvariantsTest {
    @Test
    fun terminalStates() {
        val terminal = AgentState.entries.filter { it.isTerminal }.toSet()
        assertEquals(setOf(AgentState.DONE, AgentState.ERROR, AgentState.CANCELLED), terminal)
    }

    @Test
    fun riskIsOrderedAndOnlyRaises() {
        assertTrue(RiskLevel.READ < RiskLevel.NAVIGATE)
        assertTrue(RiskLevel.INPUT < RiskLevel.IRREVERSIBLE)
        assertTrue(RiskLevel.IRREVERSIBLE < RiskLevel.SYSTEM)
        assertEquals(RiskLevel.IRREVERSIBLE, RiskLevel.INPUT.atLeast(RiskLevel.IRREVERSIBLE))
        assertEquals(RiskLevel.IRREVERSIBLE, RiskLevel.IRREVERSIBLE.atLeast(RiskLevel.READ))
    }

    @Test
    fun rectRejectsNegativeSize() {
        assertFailsWith<IllegalArgumentException> { Rect(10, 10, 5, 20) }
    }

    @Test
    fun findLocatesNestedNodes() {
        val leaf = ElementNode(ElementRef("e2"), "button", bounds = Rect(0, 0, 1, 1))
        val root = ElementNode(
            ElementRef("e0"), "other", bounds = Rect(0, 0, 10, 10),
            children = listOf(ElementNode(ElementRef("e1"), "other", bounds = Rect(0, 0, 5, 5), children = listOf(leaf))),
        )
        assertEquals(leaf, root.find(ElementRef("e2")))
        assertNull(root.find(ElementRef("e9")))
        assertEquals(3, root.walk().count())
    }
}
