package app.cip.core.tools

import kotlinx.serialization.json.JsonObject
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue

class SchemaValidatorTest {
    private val schema = Schemas.obj(
        mapOf(
            "name" to Schemas.string("n", minLength = 2, maxLength = 5, pattern = "^[a-z]+$"),
            "n" to Schemas.integer("i", minimum = 1, maximum = 3),
            "d" to Schemas.number("d", minimum = 0.0, maximum = 1.0),
            "dir" to Schemas.string("e", enum = listOf("up", "down")),
            "flag" to Schemas.boolean("b"),
        ),
        required = listOf("name"),
    )

    private fun errors(vararg p: Pair<String, Any>) = SchemaValidator.validate(schema, input(*p))

    @Test fun validInputPasses() = assertTrue(errors("name" to "abc", "n" to 2, "d" to 0.5, "dir" to "up", "flag" to true).isEmpty())
    @Test fun missingRequiredIsReported() = assertTrue(errors("n" to 1).isNotEmpty())
    @Test fun unknownPropertyIsRejected() = assertTrue(errors("name" to "abc", "zzz" to 1).isNotEmpty())
    @Test fun wrongTypesAreRejected() {
        assertTrue(errors("name" to 5).isNotEmpty())
        assertTrue(errors("name" to "abc", "n" to "1").isNotEmpty())
        assertTrue(errors("name" to "abc", "n" to 1.5).isNotEmpty())
        assertTrue(errors("name" to "abc", "flag" to "true").isNotEmpty())
    }
    @Test fun boundsEnumLengthAndPatternAreEnforced() {
        assertTrue(errors("name" to "a").isNotEmpty())
        assertTrue(errors("name" to "abcdef").isNotEmpty())
        assertTrue(errors("name" to "AB1").isNotEmpty())
        assertTrue(errors("name" to "abc", "n" to 4).isNotEmpty())
        assertTrue(errors("name" to "abc", "n" to 0).isNotEmpty())
        assertTrue(errors("name" to "abc", "d" to 1.5).isNotEmpty())
        assertTrue(errors("name" to "abc", "dir" to "left").isNotEmpty())
    }
    @Test fun messagesNeverEchoTheValue() {
        val secret = "hunter2-segreto"
        val msgs = SchemaValidator.validate(schema, input("name" to secret, "dir" to secret))
        assertTrue(msgs.isNotEmpty())
        assertFalse(msgs.any { secret in it })
    }
    @Test fun truncatedJsonIsRejected() {
        assertIs<SchemaValidator.Parsed.Invalid>(SchemaValidator.parseObject("{\"name\": \"ab"))
        assertIs<SchemaValidator.Parsed.Invalid>(SchemaValidator.parseObject("[1,2]"))
        val ok = SchemaValidator.parseObject("{\"name\":\"abc\"}")
        assertIs<SchemaValidator.Parsed.Ok>(ok)
        assertEquals("abc", (ok.value["name"] as kotlinx.serialization.json.JsonPrimitive).content)
    }
    @Test fun nonObjectValueIsRejected() =
        assertTrue(SchemaValidator.validate(schema, kotlinx.serialization.json.JsonPrimitive("x")).isNotEmpty())
    @Test fun unsupportedKeywordsInASchemaAreRejected() {
        val bad = JsonObject(schema + ("oneOf" to kotlinx.serialization.json.JsonArray(emptyList())))
        runCatching { SchemaValidator.requireSupported(bad) }.also { assertTrue(it.isFailure) }
    }
}
