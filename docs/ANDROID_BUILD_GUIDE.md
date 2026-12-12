# Android APK Build & Release Guide — SwarPay

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners  
**Android Package Name:** `com.swarpay.app` (`frontend/app.json`)

---

## 1. Verified Android Configuration Checklist

Inspected in [app.json](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/app.json) and [eas.json](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/eas.json):

- **Expo SDK:** `~51.0.39` (`react-native` `0.74.5`)
- **Android Package Identifier:** `com.swarpay.app` (`versionCode: 1`)
- **Android Permissions Declared:**
  - `CAMERA` (live UPI QR scanning via `expo-camera` `~15.0.16`)
  - `RECORD_AUDIO` (voice recording via `expo-av` `~14.0.7`)
  - `MODIFY_AUDIO_SETTINGS`
  - `READ_CONTACTS` (phone contact picker via `expo-contacts` `~13.0.5`)
- **Expo Config Plugins Configured:** `expo-camera`, `expo-image-picker`
- **EAS Build Profiles ([eas.json](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/eas.json)):**
  - `preview`: `"android": { "buildType": "apk" }` for direct sideloadable Android APK distribution.
  - `production`: `"android": { "buildType": "app-bundle" }`.
- **Voice & Audio Native Config:** `expo-av` (`~14.0.7`) for `.m4a` audio capture with atomic lock protection in [speechRecognition.ts](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/src/features/voice/speechRecognition.ts), and `expo-speech` (`~12.0.2`) for `te-IN`/`en-IN` narration in [speech.ts](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/src/services/speech.ts).
- **Current Build Status:** Configuration is verified via `npx expo config --type public`, **not** yet compiled into an `.apk` artifact (requires `eas login` + deployed HTTPS backend URL or local Android SDK/JDK 17).

---

## 2. Backend URL Requirement Before Building the APK

`localhost` inside an Android APK refers to the phone itself, **not** your computer!

Before building the APK:
1. Deploy the FastAPI backend to an HTTPS host (Render, Railway, Fly.io, AWS, or an HTTPS tunnel such as Cloudflare Quick Tunnel / ngrok pointing at `uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`).
2. Update `frontend/.env` (or EAS Secrets / `eas.json` env):
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://<your-swarpay-backend-url>
   ```
   > Note: Android 9+ (`targetSdkVersion 34` in Expo SDK 51) blocks cleartext `http://` traffic in release/preview APKs by default. Using an HTTPS URL avoids cleartext network failures without lowering Android transport security.

---

## 3. Exact Commands to Generate the Android APK

### Option A: Cloud APK Build via Expo EAS (Recommended on Windows — No local Android SDK needed)

```powershell
cd frontend
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

Once finished, EAS provides a QR code and direct `.apk` download link to install on any Android phone.

### Option B: Local Native Android Gradle Build (Requires Android Studio + JDK 17 + Android SDK)

```powershell
cd frontend
npx expo prebuild --platform android
cd android
.\gradlew assembleRelease
# Output APK: frontend\android\app\build\outputs\apk\release\app-release.apk
```

---

## 4. Physical Device Verification Steps After Installing APK

1. Confirm Telugu (`te-IN`) Google Speech Services voice pack is enabled in Android **Settings -> Accessibility / Text-to-Speech output**.
2. Grant **Camera**, **Microphone**, and **Contacts** permissions when prompted.
3. Verify live QR scan of PhonePe / Google Pay / Paytm QR codes, Telugu & English voice recording, spoken TTS readback, simulated transfers, and daily Business Summary refresh on the real device.
