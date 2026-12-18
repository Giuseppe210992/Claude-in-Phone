package app.cip.surface.webview

import app.cip.core.policy.PolicyConfig
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue

class NavigationGuardTest {
    private var config = PolicyConfig(denyHosts = setOf("bank.example"))
    private val guard = NavigationGuard { config }

    @Test fun allowsOrdinaryHttpAndHttps() {
        assertTrue(guard.isAllowed("https://example.org/page?q=1"))
        assertTrue(guard.isAllowed("http://example.org"))
        assertTrue(guard.isAllowed("about:blank"))
    }

    @Test fun blocksDeniedHostAndSubdomainsHoweverReached() {
        // Stessa funzione per link, redirect e open_url: tutte le forme dell'host vietato.
        listOf(
            "https://bank.example/", "https://www.bank.example/login", "HTTPS://BANK.EXAMPLE/", "https://u:p@bank.example:8443/x#f",
        ).forEach { assertIs<NavigationGuard.Verdict.Blocked>(guard.check(it), it) }
    }

    @Test fun doesNotBlockLookalikes() {
        assertTrue(guard.isAllowed("https://notbank.example/"))
        assertTrue(guard.isAllowed("https://bank.example.evil.net/"))
    }

    @Test fun blocksNonWebSchemes() {
        listOf("javascript:alert(1)", "file:///etc/passwd", "intent://x#Intent;end", "data:text/html,<b>x", "content://a/b", "blob:https://a/b", "")
            .forEach { assertFalse(guard.isAllowed(it), it) }
    }

    @Test fun blocksMalformedAddress() {
        assertIs<NavigationGuard.Verdict.Blocked>(guard.check("https://"))
    }

    @Test fun configChangesApplyToNextNavigation() {
        assertTrue(guard.isAllowed("https://shop.example/"))
        config = PolicyConfig(denyHosts = setOf("shop.example"))
        assertEquals(false, guard.isAllowed("https://shop.example/"))
    }
}
