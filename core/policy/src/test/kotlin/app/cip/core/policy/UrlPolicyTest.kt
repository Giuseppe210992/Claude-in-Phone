package app.cip.core.policy

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class UrlPolicyTest {
    private val config = PolicyConfig(denyHosts = setOf("bank.example"))

    @Test fun denyMatchesHostAndSubdomains() {
        assertTrue(UrlPolicy.isDenied("https://bank.example/login", config))
        assertTrue(UrlPolicy.isDenied("https://www.Bank.Example:8443/x?y=1#z", config))
        assertTrue(UrlPolicy.isDenied("https://user:pw@bank.example/", config))
    }

    @Test fun otherHostsAreNotDenied() {
        assertFalse(UrlPolicy.isDenied("https://notbank.example/", config))
        assertFalse(UrlPolicy.isDenied("https://bank.example.evil.net/", config))
        assertFalse(UrlPolicy.isDenied("not a url", config))
    }

    @Test fun hostOfParses() {
        assertEquals("a.b", UrlPolicy.hostOf("https://A.B/path"))
        assertEquals(null, UrlPolicy.hostOf(null))
    }
}
