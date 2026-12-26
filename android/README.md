# Intima-X Android Notification Listener

Lightweight Kotlin Android client using `NotificationListenerService` to forward incoming device notifications (with explicit user permission) to your Intima-X backend `POST /ingest` endpoint.

## Setup
1. Open the `android/` directory in **Android Studio**.
2. Sync Gradle and run the `app` configuration on an Android Emulator or physical Android device (Android 8.0+ / API 26+).
3. In the Intima-X web workspace, go to **Settings -> Webhook and API keys**, generate an API key, and copy it.
4. In the Android app:
   - Tap **Open Notification Access Settings** and enable **Intima-X Notification Listener**.
   - Set **Webhook URL**:
     - Emulator talking to local backend: `http://10.0.2.2:8000/ingest`
     - Physical device on same Wi-Fi: `http://<your-pc-lan-ip>:8000/ingest`
   - Paste your **Intima-X API Key**, tap **Save Configuration**, and tap **Send Test Alert**.
