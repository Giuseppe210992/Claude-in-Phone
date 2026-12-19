package app.cip.core.policy

import app.cip.core.model.NodeFlag
import app.cip.core.model.Rect
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RedactorTest {
    private val vault = RedactionVault()
    private fun redactor(config: PolicyConfig = PolicyConfig(), masker: ScreenshotMasker? = null) = DefaultRedactor(vault, config, masker)
    private fun text(s: String, config: PolicyConfig = PolicyConfig()) = redactor(config).redactText(s)

    @Test fun validCardIsRedactedAndInvalidIsLeft() {
        assertEquals("carta «REDACTED:card#1» ok", text("carta 4111 1111 1111 1111 ok"))
        assertEquals("carta 4111 1111 1111 1112 ok", text("carta 4111 1111 1111 1112 ok"))
        assertEquals("ordine 1234567890123", text("ordine 1234567890123"))
    }

    @Test fun italianIbanIsRedactedAndInvalidIsLeft() {
        assertEquals("IBAN: «REDACTED:iban#1»", text("IBAN: IT60 X054 2811 1010 0000 0123 456"))
        assertEquals("«REDACTED:iban#1»", text("IT60X0542811101000000123456"), "stesso valore, stesso segnaposto")
        assertEquals("IT61 X054 2811 1010 0000 0123 456", text("IT61 X054 2811 1010 0000 0123 456"))
    }

    @Test fun otpIsRedactedOnlyNearAKeyword() {
        assertEquals("Il tuo codice è «REDACTED:otp#1»", text("Il tuo codice è 482913"))
        assertEquals("OTP: «REDACTED:otp#2» scade", text("OTP: 4829 scade"))
        assertEquals("Prezzo 4829 euro", text("Prezzo 4829 euro"))
    }

    @Test fun emailAndPhoneOnlyWhenEnabled() {
        val s = "scrivi a mario.rossi@example.com o chiama +39 333 1234567"
        assertEquals(s, text(s))
        val on = text(s, PolicyConfig(redactEmail = true, redactPhone = true))
        assertFalse("mario.rossi" in on)
        assertFalse("1234567" in on)
        assertTrue("«REDACTED:email#1»" in on && "«REDACTED:phone#1»" in on)
    }

    @Test fun datesAndPricesAreNotPhones() {
        val s = "dal 2026-12-18 al 2026-12-20 costa 1.234,56 euro"
        assertEquals(s, text(s, PolicyConfig(redactPhone = true)))
    }

    @Test fun sameValueGetsTheSamePlaceholder() {
        val r = redactor()
        assertEquals(r.redactText("4111111111111111"), r.redactText("4111 1111 1111 1111"))
        assertEquals("«REDACTED:card#2»", r.redactText("5500 0000 0000 0004"))
    }

    @Test fun passwordValuesAreAlwaysRedactedAndNeverStored() {
        val s = snap(node("e1", "textbox", "Password", value = "hunter2-segreto", flags = setOf(NodeFlag.PASSWORD, NodeFlag.EDITABLE)))
        val out = redactor().redact(s)
        assertEquals("«REDACTED:password»", out.find(app.cip.core.model.ElementRef("e1"))?.value)
        assertNull(vault.resolve("«REDACTED:password»"))
        assertFalse(vault.toString().contains("hunter2"))
    }

    @Test fun noOriginalValueSurvivesInTheRedactedSnapshot() {
        val secrets = listOf("hunter2-segreto", "4111 1111 1111 1111", "IT60X0542811101000000123456", "482913", "mario.rossi@example.com", "123-45-6789-CVV")
        val s = snap(
            node("e1", "textbox", "Password", value = secrets[0], flags = setOf(NodeFlag.PASSWORD)),
            node("e2", "textbox", "Carta", value = secrets[1]),
            node("e3", "other", "Conto ${secrets[2]}"),
            node("e4", "other", "Il tuo codice ${secrets[3]}"),
            node("e5", "link", "Scrivi a ${secrets[4]}"),
            node("e6", "textbox", "CVV", value = secrets[5], flags = setOf(NodeFlag.SENSITIVE)),
        )
        val json = Json.encodeToString(redactor(PolicyConfig(redactEmail = true)).redact(s))
        secrets.forEach { assertFalse(it in json, "valore originale rimasto: $it") }
        assertEquals(secrets[5], vault.resolve("«REDACTED:sensitive#1»"))
    }

    @Test fun vaultRestoresPlaceholdersForTheUiOnly() {
        val r = redactor()
        val red = r.redactText("paga con 4111111111111111")
        assertEquals("paga con 4111111111111111", vault.restore(red))
        vault.clear()
        assertEquals(red, vault.restore(red))
    }

    @Test fun screenshotIsDroppedWithoutAMaskerOrWithATruncatedTree() {
        val s = snap(node("e1"), screenshot = IMG)
        assertNull(redactor().redact(s).screenshot)
        assertNull(redactor(masker = { i, _ -> i }).redact(snap(node("e1"), screenshot = IMG, truncated = true)).screenshot)
    }

    @Test fun maskerReceivesTheRegionsOfRedactedNodes() {
        var seen: List<Rect> = emptyList()
        val s = snap(
            node("e1", "textbox", value = "x", bounds = Rect(1, 2, 3, 4), flags = setOf(NodeFlag.PASSWORD)),
            node("e2", "other", "ok", bounds = Rect(5, 5, 6, 6)),
            node("e3", "other", "carta 4111111111111111", bounds = Rect(7, 7, 8, 8)),
            screenshot = IMG,
        )
        val out = redactor(masker = { img, regions -> seen = regions; img }).redact(s)
        assertNotNull(out.screenshot)
        assertEquals(listOf(Rect(1, 2, 3, 4), Rect(7, 7, 8, 8)), seen)
    }

    @Test fun maskerFailureDropsTheScreenshot() {
        assertNull(redactor(masker = { _, _ -> null }).redact(snap(node("e1"), screenshot = IMG)).screenshot)
    }

    @Test fun blockedPagesAreNotShownToTheModel() {
        val s = snap(node("e1", "button", "Conto corrente 1000 €"), url = "https://www.banca.example/area?token=abc", screenshot = IMG)
        val out = redactor(PolicyConfig(denyHosts = setOf("banca.example"))).redact(s)
        assertEquals(1, out.root.walk().count())
        assertEquals("https://www.banca.example/", out.url)
        assertNull(out.screenshot)
        assertFalse("Conto corrente" in Json.encodeToString(out))
        val sys = redactor().redact(snap(node("e1", "button", "Disinstalla"), url = null, pkg = "com.android.settings"))
        assertEquals(DefaultRedactor.BLOCKED_LABEL, sys.root.label)
    }
}
