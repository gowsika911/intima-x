package com.intimax.listener

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.Executors

class IntimaXNotificationListenerService : NotificationListenerService() {

    private val executor = Executors.newSingleThreadExecutor()

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        if (sbn.packageName == applicationContext.packageName) return

        val notification = sbn.notification ?: return
        if ((notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val prefs = getSharedPreferences(IngestClient.PREFS_NAME, MODE_PRIVATE)
        val enabled = prefs.getBoolean(IngestClient.KEY_ENABLED, true)
        if (!enabled) return

        val webhookUrl = prefs.getString(IngestClient.KEY_WEBHOOK_URL, "").orEmpty()
        val apiKey = prefs.getString(IngestClient.KEY_API_KEY, "").orEmpty()
        if (webhookUrl.isBlank() || apiKey.isBlank()) return

        val extras = notification.extras
        val title = extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val text = extras?.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
        val bigText = extras?.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()

        val body = bigText.ifEmpty { text }
        val combined = listOf(title, body).filter { it.isNotEmpty() }.joinToString(": ")
        if (combined.isBlank()) return

        val source = "android:${sbn.packageName}"
        executor.execute {
            val result = IngestClient.sendAlert(webhookUrl, apiKey, source, combined)
            IngestClient.saveLastStatus(
                applicationContext,
                "${sbn.packageName}: ${result.message}",
            )
        }
    }

    override fun onDestroy() {
        executor.shutdown()
        super.onDestroy()
    }
}
