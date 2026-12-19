package app.cip.surface.webview

import app.cip.core.model.ElementRef
import app.cip.core.model.NodeFlag
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class DomBridgeTest {
    private val sample = """
        {"v":1,"url":"https://e.test/","truncated":true,"root":{"r":"e0","role":"document","l":"Titolo","b":[0,0,1080,1920],"f":[],
         "c":[{"r":"e1","role":"button","l":"Acquista","b":[20,40,220,76],"f":["CLICKABLE","FOCUSED","BOGUS"],"c":[]},
              {"r":"e2","role":"textbox","l":"Cerca","v":"ciao","b":[20,100,220,136],"f":["EDITABLE","PASSWORD"],"c":[]}]}}
    """.trimIndent()

    @Test fun decodesSnapshotTreeWithRefsRolesLabelsBoundsFlags() {
        val dom = assertNotNull(DomBridge.decodeSnapshot(parse(sample)))
        assertTrue(dom.truncated)
        assertEquals("https://e.test/", dom.url)
        val (button, field) = dom.root.children
        assertEquals(ElementRef("e1"), button.ref)
        assertEquals("button", button.role)
        assertEquals("Acquista", button.label)
        assertEquals(20, button.bounds.left)
        assertEquals(setOf(NodeFlag.CLICKABLE, NodeFlag.FOCUSED), button.flags) // flag sconosciuto ignorato
        assertEquals("ciao", field.value)
        assertTrue(NodeFlag.PASSWORD in field.flags)
    }

    @Test fun evaluateResultIsDoubleEncodedJsonString() {
        val raw = Json.encodeToString(kotlinx.serialization.json.JsonPrimitive.serializer(), kotlinx.serialization.json.JsonPrimitive(sample))
        assertNotNull(DomBridge.decodeEvaluateResult(raw))
    }

    @Test fun nullOrGarbageResultsDecodeToNull() {
        assertNull(DomBridge.decodeEvaluateResult("null"))
        assertNull(DomBridge.decodeEvaluateResult("\"not json\""))
        assertNull(DomBridge.decodeEvaluateResult("not even a literal"))
        assertNull(DomBridge.decodeSnapshot(parse("""{"v":1}""")))
    }

    @Test fun invertedBoundsDoNotCrash() {
        val node = assertNotNull(DomBridge.decodeNode(parse("""{"r":"e1","role":"button","b":[50,60,10,20]}""")))
        assertEquals(50, node.bounds.right)
        assertEquals(60, node.bounds.bottom)
    }

    @Test fun decodesActResults() {
        assertEquals(DomActResult.Ok("scrolled"), DomBridge.decodeAct(parse("""{"ok":true,"detail":"scrolled"}""")))
        assertEquals(DomActResult.Stale, DomBridge.decodeAct(parse("""{"ok":false,"error":"stale"}""")))
        assertEquals(DomActResult.RefNotFound("e9"), DomBridge.decodeAct(parse("""{"ok":false,"error":"ref_not_found","ref":"e9"}""")))
        assertIs<DomActResult.Rejected>(DomBridge.decodeAct(parse("""{"ok":false,"error":"il campo è disabilitato"}""")))
        assertNull(DomBridge.decodeAct(parse("""{"x":1}""")))
    }

    @Test fun modelTextTravelsAsJsonLiteralNeverAsCode() {
        val evil = "'); fetch('//evil'); (' \u2028 \u2029 </script> \" \\ \n"
        val args = buildJsonObject { put("text", evil) }
        val script = DomBridge.compose("function (args) { return JSON.stringify(args); }", args)
        // Il letterale non contiene terminatori di riga raw né la sequenza di chiusura </script>.
        assertFalse("\u2028" in script || "\u2029" in script || "</script>" in script)
        assertTrue(script.startsWith("(function (args) { return JSON.stringify(args); })({"))
        // E il letterale, riletto, restituisce esattamente il testo originale.
        val literal = script.removePrefix("(function (args) { return JSON.stringify(args); })(").removeSuffix(")")
        assertEquals(evil, (parse(literal)["text"] as kotlinx.serialization.json.JsonPrimitive).content)
    }

    private fun parse(s: String): JsonObject = Json.parseToJsonElement(s) as JsonObject
    private val Json = kotlinx.serialization.json.Json
}
