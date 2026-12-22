# Inkline for Android

Small WebView wrapper for https://www.leonlink.net/inkline.html.
The installable, signed build is served at `/downloads/inkline.apk`.

- Package: `net.leonlink.inkline`
- Min Android: 10 (API 29), target API 34
- Label: Inkline
- Icon: Inkline card art, cropped to an adaptive icon with a gold edge
- Permissions: internet only
- Opens Inkline directly, no browser chrome
- Back button walks WebView history, then exits
- File inputs use the Android file picker (Open from device)
- Exports (`.docx`, `.html`, `.txt`, `.md`, `.json` backups) are saved to the
  device Downloads folder through a small JS bridge (`assets/inkline_shell.js`)
- External links open in the system browser

## Rebuild

Needs JDK 17+ and Android SDK build-tools 34.0.0 with platform android-34.

```bash
JAVA_HOME=/path/to/jdk ANDROID_HOME=/path/to/android-sdk INKLINE_KEYSTORE_PASS=... ./android/inkline/build.sh
```

The signing key is kept outside the repo (default `/tmp/inkline-release.jks`).
Keep a permanent copy safe if you plan to ship updates with the same signature.
