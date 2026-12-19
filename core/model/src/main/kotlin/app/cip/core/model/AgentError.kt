package app.cip.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class BudgetKind { STEPS, SESSION_TIME, CONSECUTIVE_ERRORS, TOKENS }

/** Errori che portano la sessione in ERROR. Messaggi senza dati sensibili. */
@Serializable
sealed interface AgentError {
    @Serializable
    @SerialName("illegal_transition")
    data class IllegalTransition(val from: AgentState, val event: String) : AgentError

    @Serializable
    @SerialName("budget_exceeded")
    data class BudgetExceeded(val kind: BudgetKind) : AgentError

    @Serializable
    @SerialName("surface")
    data class Surface(val message: String) : AgentError

    @Serializable
    @SerialName("llm")
    data class Llm(val message: String) : AgentError

    @Serializable
    @SerialName("internal")
    data class Internal(val message: String) : AgentError
}
