package app.cip.core.model

import kotlinx.serialization.Serializable

/** Rischio di un'azione, in ordine crescente. Il rischio effettivo è il massimo tra tool e bersaglio. */
@Serializable
enum class RiskLevel {
    READ,
    NAVIGATE,
    INPUT,
    IRREVERSIBLE,
    SYSTEM,
    ;

    fun atLeast(other: RiskLevel): RiskLevel = if (other > this) other else this
}
