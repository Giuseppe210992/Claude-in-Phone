package app.cip.core.policy

enum class SensitiveType(val label: String) {
    PASSWORD("password"),
    SENSITIVE("sensitive"),
    CARD("card"),
    IBAN("iban"),
    OTP("otp"),
    EMAIL("email"),
    PHONE("phone"),
}
