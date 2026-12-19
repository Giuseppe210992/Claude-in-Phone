package app.cip.core.agent

import kotlin.time.Duration
import kotlin.time.Duration.Companion.minutes

/**
 * Limiti di una sessione. Superarli porta la sessione in ERROR(BudgetExceeded).
 * Modello ed effort non stanno qui: li conosce il Planner (adattatore LLM, WP5).
 */
data class AgentConfig(
    val maxSteps: Int = 80,
    val sessionTimeout: Duration = 20.minutes,
    val maxConsecutiveErrors: Int = 3,
) {
    init {
        require(maxSteps > 0) { "maxSteps deve essere positivo" }
        require(maxConsecutiveErrors > 0) { "maxConsecutiveErrors deve essere positivo" }
        require(sessionTimeout.isPositive()) { "sessionTimeout deve essere positivo" }
    }
}
