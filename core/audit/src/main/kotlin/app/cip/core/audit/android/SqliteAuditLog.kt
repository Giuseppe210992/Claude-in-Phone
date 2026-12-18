package app.cip.core.audit.android

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import app.cip.core.audit.AuditCodec
import app.cip.core.audit.SessionRegistry
import app.cip.core.model.AgentState
import app.cip.core.model.SessionId
import app.cip.core.model.audit.AuditEntry
import app.cip.core.model.audit.AuditLog
import app.cip.core.model.audit.SessionSummary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.onStart
import kotlinx.coroutines.withContext
import kotlinx.datetime.Clock
import kotlinx.datetime.Instant

/**
 * Audit su SQLite (senza Room: niente KSP/kapt da configurare). Solo in aggiunta: esistono `append` e
 * `registerSession` (che ignora una sessione già registrata); nessun UPDATE né DELETE sulle voci.
 */
class SqliteAuditLog(
    context: Context,
    private val clock: () -> Instant = { Clock.System.now() },
    name: String = "cip_audit.db",
) : AuditLog, SessionRegistry {

    private val helper = object : SQLiteOpenHelper(context.applicationContext, name, null, VERSION) {
        override fun onCreate(db: SQLiteDatabase) {
            db.execSQL("CREATE TABLE sessions (id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, prompt TEXT NOT NULL)")
            db.execSQL(
                "CREATE TABLE entries (seq INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, at INTEGER NOT NULL, " +
                    "to_state TEXT NOT NULL, json TEXT NOT NULL)",
            )
            db.execSQL("CREATE INDEX entries_by_session ON entries(session_id, seq)")
        }

        override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit
    }

    private val changes = MutableSharedFlow<Unit>(extraBufferCapacity = 64)

    override fun registerSession(id: SessionId, prompt: String) {
        val values = ContentValues().apply {
            put("id", id.value)
            put("started_at", clock().toEpochMilliseconds())
            put("prompt", prompt)
        }
        helper.writableDatabase.insertWithOnConflict("sessions", null, values, SQLiteDatabase.CONFLICT_IGNORE)
    }

    override suspend fun append(entry: AuditEntry) {
        withContext(Dispatchers.IO) {
            val values = ContentValues().apply {
                put("session_id", entry.sessionId.value)
                put("at", entry.at.toEpochMilliseconds())
                put("to_state", entry.toState.name)
                put("json", AuditCodec.encode(entry))
            }
            val row = helper.writableDatabase.insert("entries", null, values)
            // Un audit che non si scrive deve fermare la sessione (il runtime è fail-closed): si segnala con un'eccezione.
            check(row != -1L) { "audit non scritto" }
        }
        changes.tryEmit(Unit)
    }

    override fun session(id: SessionId): Flow<List<AuditEntry>> = flow {
        changes.onStart { emit(Unit) }.collect { emit(load(id)) }
    }

    private suspend fun load(id: SessionId): List<AuditEntry> = withContext(Dispatchers.IO) {
        helper.readableDatabase.rawQuery("SELECT json FROM entries WHERE session_id = ? ORDER BY seq", arrayOf(id.value)).use { c ->
            buildList { while (c.moveToNext()) add(AuditCodec.decode(c.getString(0))) }
        }
    }

    override suspend fun sessions(limit: Int): List<SessionSummary> = withContext(Dispatchers.IO) {
        val sql = "SELECT s.id, s.started_at, s.prompt, " +
            "(SELECT COUNT(*) FROM entries e WHERE e.session_id = s.id), " +
            "(SELECT e.to_state FROM entries e WHERE e.session_id = s.id ORDER BY e.seq DESC LIMIT 1) " +
            "FROM sessions s ORDER BY s.started_at DESC LIMIT ?"
        helper.readableDatabase.rawQuery(sql, arrayOf(limit.toString())).use { c ->
            buildList {
                while (c.moveToNext()) {
                    val last = c.getString(4)?.let { runCatching { AgentState.valueOf(it) }.getOrNull() }
                    add(
                        SessionSummary(
                            id = SessionId(c.getString(0)),
                            startedAt = Instant.fromEpochMilliseconds(c.getLong(1)),
                            prompt = c.getString(2),
                            finalState = last?.takeIf { it.isTerminal },
                            steps = c.getInt(3),
                        ),
                    )
                }
            }
        }
    }

    private companion object { const val VERSION = 1 }
}
