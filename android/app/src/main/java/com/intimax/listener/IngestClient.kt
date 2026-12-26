package com.intimax.listener

import android.content.Context
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object IngestClient {
    const val PREFS_NAME = "intima_x_prefs"
    const val KEY_WEBHOOK_URL = "webhook_url"
    const val KEY_API_KEY = "api_key"
    const val KEY_ENABLED = "forwarding_enabled"
    const val KEY_LAST_STATUS = "last_status"
    const val DEFAULT_WEBHOOK_URL = "http://10.0.2.2:8000/ingest"

    data class IngestResult(
        val success: Boolean,
        val statusCode: Int,
        val message: String,
    )

    fun sendAlert(
        webhookUrl: String,
        apiKey: String,
        source: String,
        text: String,
    ): IngestResult {
        if (webhookUrl.isBlank() || apiKey.isBlank()) {
            return IngestResult(false, 0, "Webhook URL and API key are required.")
        }

        val payload = JSONObject()
            .put("source", source.take(100))
            .put("text", text.take(10000))
            .toString()

        var connection: HttpURLConnection? = null
        return try {
            val url = URL(webhookUrl.trim())
            connection = (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 8000
                readTimeout = 8000
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
                setRequestProperty("X-API-Key", apiKey.trim())
            }
            connection.outputStream.use { out ->
                out.write(payload.toByteArray(Charsets.UTF_8))
            }

            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            if (code in 200..299) {
                val parsed = runCatching { JSONObject(body) }.getOrNull()
                val urgency = parsed?.optString("urgency").orEmpty()
                val status = parsed?.optString("status").orEmpty()
                val summary = if (urgency.isNotEmpty()) {
                    "HTTP $code ($urgency / $status)"
                } else {
                    "HTTP $code delivered"
                }
                IngestResult(true, code, summary)
            } else {
                IngestResult(false, code, "HTTP $code: ${body.take(160)}")
            }
        } catch (exc: Exception) {
            IngestResult(false, 0, exc.message ?: "Network error")
        } finally {
            connection?.disconnect()
        }
    }

    fun saveLastStatus(context: Context, message: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LAST_STATUS, message)
            .apply()
    }
}
