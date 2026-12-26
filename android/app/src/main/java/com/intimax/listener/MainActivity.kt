package com.intimax.listener

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationManagerCompat
import com.google.android.material.switchmaterial.SwitchMaterial
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private val executor = Executors.newSingleThreadExecutor()

    private lateinit var permissionStatus: TextView
    private lateinit var lastStatus: TextView
    private lateinit var webhookInput: EditText
    private lateinit var apiKeyInput: EditText
    private lateinit var enabledSwitch: SwitchMaterial

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        permissionStatus = findViewById(R.id.permissionStatus)
        lastStatus = findViewById(R.id.lastStatus)
        webhookInput = findViewById(R.id.webhookUrlInput)
        apiKeyInput = findViewById(R.id.apiKeyInput)
        enabledSwitch = findViewById(R.id.enabledSwitch)

        val prefs = getSharedPreferences(IngestClient.PREFS_NAME, MODE_PRIVATE)
        webhookInput.setText(
            prefs.getString(IngestClient.KEY_WEBHOOK_URL, IngestClient.DEFAULT_WEBHOOK_URL)
        )
        apiKeyInput.setText(prefs.getString(IngestClient.KEY_API_KEY, ""))
        enabledSwitch.isChecked = prefs.getBoolean(IngestClient.KEY_ENABLED, true)

        findViewById<Button>(R.id.grantPermissionButton).setOnClickListener {
            startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
        }

        findViewById<Button>(R.id.saveButton).setOnClickListener {
            savePreferences()
            lastStatus.text = "Configuration saved"
        }

        findViewById<Button>(R.id.testButton).setOnClickListener {
            savePreferences()
            val url = webhookInput.text.toString()
            val key = apiKeyInput.text.toString()
            lastStatus.text = "Sending test alert..."
            executor.execute {
                val result = IngestClient.sendAlert(
                    url,
                    key,
                    "android:com.intimax.listener",
                    "Test notification from Android Notification Listener",
                )
                IngestClient.saveLastStatus(applicationContext, result.message)
                runOnUiThread {
                    lastStatus.text = result.message
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        val granted = NotificationManagerCompat
            .getEnabledListenerPackages(this)
            .contains(packageName)
        permissionStatus.text = if (granted) {
            "Notification access: Granted"
        } else {
            "Notification access: Not granted"
        }
        val prefs = getSharedPreferences(IngestClient.PREFS_NAME, MODE_PRIVATE)
        lastStatus.text = prefs.getString(IngestClient.KEY_LAST_STATUS, "Waiting for notifications")
    }

    private fun savePreferences() {
        getSharedPreferences(IngestClient.PREFS_NAME, MODE_PRIVATE)
            .edit()
            .putString(IngestClient.KEY_WEBHOOK_URL, webhookInput.text.toString().trim())
            .putString(IngestClient.KEY_API_KEY, apiKeyInput.text.toString().trim())
            .putBoolean(IngestClient.KEY_ENABLED, enabledSwitch.isChecked)
            .apply()
    }

    override fun onDestroy() {
        executor.shutdown()
        super.onDestroy()
    }
}
