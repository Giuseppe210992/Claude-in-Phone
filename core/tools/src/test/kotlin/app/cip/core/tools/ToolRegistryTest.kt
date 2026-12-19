package app.cip.core.tools

import app.cip.core.model.RiskLevel
import app.cip.core.model.SurfaceKind
import app.cip.core.model.ToolResult
import app.cip.core.tools.specs.DefaultTools
import app.cip.core.tools.specs.FinishTool
import app.cip.core.tools.specs.ReadContextTool
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertTrue

private val prettyJson = kotlinx.serialization.json.Json { prettyPrint = true }

class ToolRegistryTest {
    private val registry = DefaultTools.registry()

    @Test fun defaultOrderIsStable() = assertEquals(
        listOf("read_context", "find", "tap", "type", "scroll", "open_url", "back", "wait", "ask_user", "finish", "get_page_text", "propose_plan"),
        registry.definitions(SurfaceKind.WEBVIEW).map { it.name },
    )

    @Test fun orderIsIdenticalAcross100Calls() {
        val first = registry.definitions(SurfaceKind.WEBVIEW).map { it.toJson().toString() }
        repeat(100) { assertEquals(first, registry.definitions(SurfaceKind.WEBVIEW).map { it.toJson().toString() }) }
    }

    @Test fun everySpecIsWellFormed() = registry.definitions(SurfaceKind.WEBVIEW).forEach { s ->
        val schema = s.inputSchema
        assertEquals("object", (schema["type"] as JsonPrimitive).content, s.name)
        assertEquals("false", (schema["additionalProperties"] as JsonPrimitive).content, s.name)
        val props = schema["properties"] as JsonObject
        (schema["required"] as JsonArray).forEach { assertTrue((it as JsonPrimitive).content in props, s.name) }
        props.values.forEach { assertTrue(((it as JsonObject)["description"] as JsonPrimitive).content.isNotBlank(), s.name) }
        assertTrue(s.description.isNotBlank())
    }

    @Test fun risksMatchTheCatalog() = assertEquals(
        mapOf("read_context" to RiskLevel.READ, "find" to RiskLevel.READ, "tap" to RiskLevel.INPUT, "type" to RiskLevel.INPUT,
            "scroll" to RiskLevel.READ, "open_url" to RiskLevel.NAVIGATE, "back" to RiskLevel.NAVIGATE,
            "wait" to RiskLevel.READ, "ask_user" to RiskLevel.READ, "finish" to RiskLevel.READ,
            "get_page_text" to RiskLevel.READ, "propose_plan" to RiskLevel.READ),
        registry.definitions(SurfaceKind.WEBVIEW).associate { it.name to it.baseRisk },
    )

    @Test fun goldenFileMatches() {
        val actual = JsonArray(registry.definitions(SurfaceKind.WEBVIEW).map { it.toJson() }).toString()
        val pretty = prettyJson.encodeToString(JsonArray.serializer(), JsonArray(registry.definitions(SurfaceKind.WEBVIEW).map { it.toJson() })) + "\n"
        val path = File("src/test/resources/tool_definitions.golden.json")
        if (System.getenv("UPDATE_GOLDEN") == "1") { path.writeText(pretty); return }
        val expected = path.readText()
        assertEquals(expected, pretty, "le definizioni dei tool sono cambiate: rigenera con UPDATE_GOLDEN=1 solo se voluto ($actual)")
    }

    @Test fun duplicateNamesAreRejected() {
        assertFailsWith<IllegalArgumentException> { ToolRegistry(listOf(ReadContextTool, ReadContextTool)) }
    }

    @Test fun unknownToolAndBadInputAreBindFailures() {
        val unknown = registry.bind(toolCall("rm_rf"))
        assertEquals(ToolErrorCode.UNKNOWN_TOOL, assertIs<ToolRegistry.Bind.Failed>(unknown).code)
        val bad = registry.bind(toolCall("tap", "snapshot_id" to "s1"))
        assertEquals(ToolErrorCode.INVALID_INPUT, assertIs<ToolRegistry.Bind.Failed>(bad).code)
        val both = registry.bind(toolCall("tap", "snapshot_id" to "s1", "ref" to "e1", "x" to 1, "y" to 2))
        assertEquals(ToolErrorCode.INVALID_INPUT, assertIs<ToolRegistry.Bind.Failed>(both).code)
        assertIs<ToolRegistry.Bind.Ok>(registry.bind(toolCall("tap", "snapshot_id" to "s1", "ref" to "e1")))
        assertIs<ToolRegistry.Bind.Ok>(registry.bind(toolCall("finish", "summary" to "ok")))
    }

    @Test fun finishSpecExists() = assertEquals("finish", FinishTool.spec.name)
    @Test fun toolErrorFormat() {
        val r: ToolResult = toolError("c", ToolErrorCode.TIMEOUT, "troppo lento", 5)
        assertEquals("timeout", r.errorCode)
        assertTrue(r.content.startsWith("timeout: "))
        assertTrue(r.isError)
    }
}
