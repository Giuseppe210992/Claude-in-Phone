package app.cip.core.policy

import java.math.BigInteger

/** Riconoscitori di dati sensibili nel testo. Ogni funzione sostituisce solo ciò che supera il controllo di validità. */
internal object SensitivePatterns {
    private val CARD = Regex("(?<!\\d)\\d(?:[ -]?\\d){12,18}(?!\\d)")
    private val IBAN = Regex("(?<![A-Za-z0-9])[A-Za-z]{2}\\d{2}(?: ?[A-Za-z0-9]{4}){2,7}(?: ?[A-Za-z0-9]{1,3})?(?![A-Za-z0-9])")
    private val OTP = Regex("(?i)\\b(?:codice|otp|code|pin|password monouso|one[- ]time)\\b[^\\d\\n]{0,20}?(\\d{4,8})(?!\\d)")
    private val EMAIL = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}")
    private val PHONE = Regex(
        "(?<![\\w.])(?:(?:\\+|00)\\d{1,3}[ .-]?\\d{2,4}(?:[ .-]?\\d{2,4}){2,3}|3\\d{2}[ .-]?\\d{6,7}|0\\d{1,3}[ ./-]?\\d{5,8})(?![\\w])",
    )

    fun luhn(digits: String): Boolean {
        if (digits.length !in 13..19 || !digits.all(Char::isDigit)) return false
        var sum = 0
        for ((i, c) in digits.reversed().withIndex()) {
            var d = c - '0'
            if (i % 2 == 1) { d *= 2; if (d > 9) d -= 9 }
            sum += d
        }
        return sum % 10 == 0
    }

    fun ibanValid(raw: String): Boolean {
        val s = raw.replace(" ", "").uppercase()
        if (s.length !in 15..34 || !s.all { it.isLetterOrDigit() }) return false
        if (!s[0].isLetter() || !s[1].isLetter() || !s[2].isDigit() || !s[3].isDigit()) return false
        val rearranged = s.substring(4) + s.substring(0, 4)
        val numeric = buildString { rearranged.forEach { append(if (it.isDigit()) it.toString() else (it - 'A' + 10).toString()) } }
        return BigInteger(numeric).mod(BigInteger.valueOf(97)) == BigInteger.ONE
    }

    fun redactIban(text: String, replace: (String) -> String): String =
        IBAN.replace(text) { if (ibanValid(it.value)) replace(it.value.replace(" ", "").uppercase()) else it.value }

    fun redactCards(text: String, replace: (String) -> String): String =
        CARD.replace(text) {
            val digits = it.value.filter(Char::isDigit)
            if (luhn(digits)) replace(digits) else it.value
        }

    fun redactOtp(text: String, replace: (String) -> String): String =
        OTP.replace(text) { m ->
            val g = m.groups[1]!!
            m.value.replaceRange(g.range.first - m.range.first, g.range.last - m.range.first + 1, replace(g.value))
        }

    fun redactEmails(text: String, replace: (String) -> String): String = EMAIL.replace(text) { replace(it.value) }

    fun redactPhones(text: String, replace: (String) -> String): String =
        PHONE.replace(text) { if (it.value.count(Char::isDigit) in 8..15) replace(it.value) else it.value }
}
