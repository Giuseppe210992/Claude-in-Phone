package app.cip.core.model

import kotlinx.serialization.Serializable

/** Stati del ciclo agente. Le transizioni ammesse sono in docs/ARCHITECTURE.md §2.1. */
@Serializable
enum class AgentState {
    IDLE,
    OBSERVING,
    PLANNING,
    AWAITING_CONFIRMATION,
    EXECUTING,
    VERIFYING,
    DONE,
    ERROR,

    /** ask_user: serve una risposta libera dall'utente, non un sì/no. */
    AWAITING_USER,

    /** Kill-switch o annullamento esplicito. Distinto da ERROR per audit e UI. */
    CANCELLED,
    ;

    val isTerminal: Boolean get() = this == DONE || this == ERROR || this == CANCELLED
}
