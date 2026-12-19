package app.cip.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Testo della richiesta di conferma. Contiene solo testo redatto: la UI sostituisce i segnaposto
 * con i valori reali leggendo il RedactionVault al momento di mostrarla. Così può finire nell'audit.
 */
@Serializable
data class ConfirmPrompt(
    val action: String,
    val target: String?,
    val domain: String?,
    /** Se non null, la conferma riguarda solo il sito: la UI può offrire «Sempre su questo sito». Mai per azioni protette. */
    val siteHost: String? = null,
)

/** Decisione della policy. Combinazione: Deny vince su Confirm, Confirm vince su Allow. */
@Serializable
sealed interface PolicyDecision {
    val reasons: List<String>

    @Serializable
    @SerialName("allow")
    data class Allow(override val reasons: List<String>) : PolicyDecision

    @Serializable
    @SerialName("confirm")
    data class Confirm(override val reasons: List<String>, val prompt: ConfirmPrompt) : PolicyDecision

    @Serializable
    @SerialName("deny")
    data class Deny(override val reasons: List<String>) : PolicyDecision
}
