package app.cip.core.policy

import app.cip.core.model.ElementNode
import app.cip.core.model.ElementRef
import app.cip.core.model.MaskedImage
import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import app.cip.core.model.Snapshot

/**
 * Ultimo passaggio prima del modello. Dopo `redact` nessun valore sensibile è leggibile nello snapshot;
 * gli originali restano solo nel [RedactionVault].
 */
interface Redactor {
    fun redact(snapshot: Snapshot): Snapshot
    fun redactText(text: String): String
}

/**
 * Annerisce [regions] sull'immagine. Le implementazioni usano Bitmap, quindi vivono nei moduli Android (WP6/WP7).
 * Restituisce null se non riesce: lo screenshot viene allora scartato.
 */
fun interface ScreenshotMasker {
    fun mask(image: MaskedImage, regions: List<Rect>): MaskedImage?
}

class DefaultRedactor(
    private val vault: RedactionVault,
    private val config: PolicyConfig = PolicyConfig(),
    private val masker: ScreenshotMasker? = null,
) : Redactor {

    override fun redact(snapshot: Snapshot): Snapshot {
        if (PageBlocklist.isBlocked(snapshot, config)) return blocked(snapshot)
        val regions = mutableListOf<Rect>()
        val root = redactNode(snapshot.root, regions)
        return snapshot.copy(root = root, screenshot = maskScreenshot(snapshot, regions))
    }

    override fun redactText(text: String): String {
        var t = text
        t = SensitivePatterns.redactIban(t) { vault.register(SensitiveType.IBAN, it) }
        t = SensitivePatterns.redactCards(t) { vault.register(SensitiveType.CARD, it) }
        t = SensitivePatterns.redactOtp(t) { vault.register(SensitiveType.OTP, it) }
        if (config.redactEmail) t = SensitivePatterns.redactEmails(t) { vault.register(SensitiveType.EMAIL, it) }
        if (config.redactPhone) t = SensitivePatterns.redactPhones(t) { vault.register(SensitiveType.PHONE, it) }
        return t
    }

    private fun redactNode(node: ElementNode, regions: MutableList<Rect>): ElementNode {
        val password = NodeFlag.PASSWORD in node.flags
        val sensitive = NodeFlag.SENSITIVE in node.flags
        val newLabel = node.label?.let(::redactText)
        val newValue = when {
            node.value == null -> null
            password -> VaultPlaceholders.password
            sensitive -> vault.register(SensitiveType.SENSITIVE, node.value!!)
            else -> redactText(node.value!!)
        }
        if (password || sensitive || newLabel != node.label || newValue != node.value) regions += node.bounds
        return node.copy(label = newLabel, value = newValue, children = node.children.map { redactNode(it, regions) })
    }

    /** Lo screenshot esce solo se l'albero è completo e c'è chi sa annerire le regioni; altrimenti viene scartato. */
    private fun maskScreenshot(snapshot: Snapshot, regions: List<Rect>): MaskedImage? {
        val image = snapshot.screenshot ?: return null
        if (snapshot.truncated || masker == null) return null
        return masker.mask(image, regions)
    }

    private fun blocked(snapshot: Snapshot) = snapshot.copy(
        url = PageBlocklist.originOf(snapshot.url),
        root = ElementNode(ElementRef("e0"), "other", label = BLOCKED_LABEL, bounds = snapshot.root.bounds),
        screenshot = null,
        truncated = false,
    )

    companion object {
        const val BLOCKED_LABEL = "Contenuto bloccato dalla policy: usa back, ask_user o finish."
    }
}

internal object VaultPlaceholders {
    val password: String = RedactionVault.placeholder(SensitiveType.PASSWORD)
}
