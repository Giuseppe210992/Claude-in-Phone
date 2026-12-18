package app.cip.core.model

import kotlinx.serialization.Serializable

/** Identifica una sessione agente, dal prompt dell'utente alla chiusura. */
@Serializable
@JvmInline
value class SessionId(val value: String)

/** Identifica uno step (una transizione registrata) dentro una sessione. */
@Serializable
@JvmInline
value class StepId(val value: String)

/** Identifica un'osservazione. Le azioni portano lo SnapshotId su cui il modello ha deciso. */
@Serializable
@JvmInline
value class SnapshotId(val value: String)

/** Riferimento a un elemento, valido solo nello snapshot che l'ha generato (es. "e12"). */
@Serializable
@JvmInline
value class ElementRef(val value: String)
