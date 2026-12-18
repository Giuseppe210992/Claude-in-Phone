package app.cip.core.policy

import app.cip.core.model.Snapshot

/** Host e app bloccati dalla configurazione. Condiviso da Redactor (non mostrare) e DomainRule (non agire). */
internal object PageBlocklist {
    fun hostOf(url: String?): String? {
        if (url == null) return null
        val afterScheme = url.substringAfter("://", missingDelimiterValue = "")
        if (afterScheme.isEmpty()) return null
        val authority = afterScheme.substringBefore('/').substringBefore('?').substringBefore('#').substringAfterLast('@')
        val host = authority.substringBefore(':').trim('.').lowercase()
        return host.ifEmpty { null }
    }

    fun originOf(url: String?): String? {
        val host = hostOf(url) ?: return null
        return url!!.substringBefore("://") + "://" + host + "/"
    }

    fun matches(host: String, entries: Set<String>): Boolean =
        entries.any { e -> val n = e.lowercase().trim('.'); host == n || host.endsWith(".$n") }

    fun isBlocked(snapshot: Snapshot, config: PolicyConfig): Boolean {
        val pkg = snapshot.packageName
        if (pkg != null && pkg in config.blockedPackages) return true
        val host = hostOf(snapshot.url) ?: return false
        return matches(host, config.denyHosts)
    }
}
