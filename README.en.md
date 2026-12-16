# DDL — Offline Plan Calendar for Huawei Phones

[简体中文](README.md) | English

**A fully offline, account-free, ad-free 75-day plan calendar APK.**  
Designed for a portrait Huawei nova 10 / HarmonyOS 4.2 workflow. The interface is English + emoji, works immediately, and keeps all data on the phone.

<p align="center">
  <img src="docs/icon-preview.png" width="500" alt="DDL launcher icon">
</p>

## Why I made DDL

I wanted to finish all my deadlines before February 28, 2027, so I built a planner for myself and called it **DDL**. I wanted to open my phone and see what's due, how much time I have left, and what to tackle today. To get through my deadlines, I gave myself one more.

## Download

- **APK (v1.0.1):** [DDL-v1.0.1.apk](https://github.com/Orlando0206/ddl-study-calendar/releases/download/v1.0.1/DDL-v1.0.1.apk)
- **SHA-256:** `80626f07de6a048ffc94e3020edce26727c873442e500187c3cbd7de6c7650ed`
- **Checksums:** [dist/SHA256SUMS.txt](dist/SHA256SUMS.txt)
- **App / launcher name:** DDL
- **Package:** `com.orlando.studycalendar`
- **Target device:** Huawei nova 10 (HarmonyOS 4.2.0.199); Android 8.0 and newer
- **Version:** 1.0.1

This is a sideloadable local APK, not a store build. The device may warn that the app has not been verified by an app market; that is expected. The app requests no network permission and needs no PC, server or Internet connection after installation.

### Install

1. Transfer the APK to the phone by cable, Huawei Share or a file-transfer tool.
2. Open it from the phone's Files app.
3. Allow installation from unknown sources if prompted.
4. Open **DDL**; the launcher icon appears on the home screen.

> Some HarmonyOS NEXT / HarmonyOS 5+ versions do not install Android APKs by default. This project targets HarmonyOS 4.2 and Android 8.0+.

## Features

### Single-screen calendar

- Fixed range: **2026-12-16 — 2027-02-28**, 75 days.
- Sunday-first weekday header (`SUN` to `SAT`) and all 12 date rows visible.
- Header: `DDL` at top-left, local 12-hour clock and `⏳` countdown at top-right.
- Today is only highlighted in the grid; there is no separate "today" chip.
- The main page does not scroll or drag, to avoid mistaps and dropped frames.
- Tap any day to open its editor.

### Day marks and notes

- `○ ✅`: on track.
- `△ ⏸️`: postponed.
- `〰 📝`: important note; can coexist with ○ or △.
- Circle and triangle are mutually exclusive; tap the active option again to clear it.
- The circle and triangle fully enclose the day number; the wavy line sits below it.
- Notes allow up to 300 characters and are editable only while `〰` is on.
- Tags appear as emoji only in the UI; their names below are for accessibility and documentation.
- One tag per note, default `📌`:

| Tag | Meaning | Underline / corner color |
| :---: | --- | --- |
| 🚗 | license / driving | blue `#2867E8` |
| 🏥 | hospital | red `#D7463B` |
| 💞 | companion | purple `#7A4DD8` |
| 📌 | other (default) | green `#1C9B55` |

- When a day has non-empty note text, its top-right corner shows the tag emoji plus a matching dot.
- Turning `〰` on without a note shows no corner emoji.
- Turning `〰` off hides the tag, note and corner marker but preserves the data; turning it back on restores them.

### Countdown, counters and Avg

- The countdown is inclusive of today:
  - 2026-12-16 → 75
  - 2026-12-17 → 74
  - 2027-02-28 → 1
  - after 2027-02-28 → 0
- The clock uses the phone's local time in 12-hour format (e.g. `09:30am`) and updates every minute.
- Opening other dates does not change today's highlight or the countdown.
- Bottom counters:
  - CS, Math and Eng. start at 0 and target **51, 44 and 99** respectively.
  - Tap the count area to add 1; multiple taps per day are allowed and accumulate across days.
  - Counters are independent of calendar marks.
  - The small `−` corrects an accidental tap; counters cannot exceed their targets.
- SCI is an editable text field (up to 80 characters) with initial placeholder `——`; it is excluded from Avg.
- Every change is saved automatically.

**Avg formula**

```text
a = current CS + Math + Eng. counts
b = 51 + 44 + 99 = 194
c = countdown shown in the header
Avg = ceil((b - a) / c)
```

- Example: initial state `ceil((194 - 0) / 75) ≈ 2.59 → 3`.
- After the deadline, `c = 0` and Avg shows `—`.
- After a counter reaches its target, Avg still follows the remaining work and days.

## Data and privacy

- All code and pages are packaged inside the APK and read only local assets.
- Data lives in app-private storage:
  - Android `SharedPreferences` (primary)
  - WebView `localStorage` (mirror)
- No account, server, network or browser plugin is needed.
- **No Android permissions are requested**, including `INTERNET`; there are no analytics, ads, crash reporting or cloud sync.
- `android:allowBackup="false"` opts out of Android auto backup.
- Uninstalling the app or clearing its data deletes the records. There is currently no export/import or device-to-device sync.
- Clock, countdown and Avg follow the phone's local date; changing the system clock changes those values.

## Compatibility and verification

**Target:** Huawei nova 10, HarmonyOS 4.2.0.199.  
**Technical boundary:** minSdk 26 (Android 8.0), targetSdk 34; a plain Android WebView shell with no third-party runtime dependencies.

Verified in this project so far:

- Browser viewports 360×720, 360×740, 360×760, 360×800 and 390×844: the main interface fits without scrolling; the day editor remains operable at shorter heights.
- Android 13 (API 33) emulator at 1080×2400, 480 dpi, system WebView 101.0.4951.61: effective CSS viewport 360×707; all 75 days and the bottom controls fit without scrolling.
- Cold launch in airplane mode succeeds.
- After a force-stop and relaunch, CS/Math/Eng. counts, SCI, day marks, tags and notes restore from local storage.
- Browser logic tests cover boundary dates (75 / 74 / 1 / 0), counter caps, Avg rounding and mark behavior.
- The APK is signed with APK Signature Scheme v2, and `apkanalyzer manifest permissions` reports no permissions.
- The new launcher icon was confirmed in the Android 13 app drawer; v1.0.1 installs as an in-place update over v1.0.0 with the same signing key.

A physical nova 10 has not been visually tested. System fonts, display scaling and WebView versions can cause small layout differences; issue reports are welcome.

- Android screen after an offline cold launch: [docs/android-offline.png](docs/android-offline.png)

## Build from source

**Requirements**

- JDK 17
- Android SDK: Platform 34, Build-Tools 36.0.0, Platform-Tools
- The repository ships a Gradle wrapper (8.7) and uses Android Gradle Plugin 8.6.0
- The first build downloads Gradle/AGP dependencies; the app itself runs fully offline.

**SDK location**

Set `sdk.dir` in `local.properties` or set `ANDROID_HOME` / `ANDROID_SDK_ROOT` in the shell. See [local.properties.example](local.properties.example).

**Commands**

```bash
# macOS / Linux
chmod +x gradlew
./gradlew :app:assembleDebug

# Windows PowerShell / CMD
.\gradlew.bat :app:assembleDebug
```

Debug output:

```text
app/build/outputs/apk/debug/app-debug.apk
```

The debug applicationId has a `.debug` suffix and can be installed alongside the release app. You can also open the repository root in Android Studio.

**Release build and signing**

1. Create your own signing key (never commit it):

```bash
keytool -genkeypair -v -keystore signing/ddl-release.jks \
  -alias ddl -keyalg RSA -keysize 2048 -validity 10000
```

2. Copy the template and fill in the real passwords:

```bash
cp keystore.properties.example keystore.properties
```

3. Build:

```bash
./gradlew :app:assembleRelease
```

Release output:

```text
app/build/outputs/apk/release/app-release.apk
```

Without `keystore.properties`, `assembleRelease` falls back to debug signing. That is suitable only for local testing, not for a public build. The passwords in `keystore.properties.example` are placeholders.

> No release private key is included in this repository. `DDL-v1.0.1.apk` was signed with the project's private release key. A build using a different key cannot be installed as an update over that APK. To publish smoothly upgradeable releases, keep using the same signing key or tell users to uninstall the old version first.

**Non-ASCII paths on Windows**

Android Gradle Plugin normally warns about non-ASCII project paths. This repository sets `android.overridePathCheck=true` in `gradle.properties`, and was successfully built from a Chinese directory. An ASCII-only checkout path is still recommended if any toolchain issue appears.

## Repository layout

```text
.
├── app/
│   ├── build.gradle
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/orlando/studycalendar/MainActivity.java
│       ├── res/                         # launcher icon, theme, strings
│       └── assets/www/
│           ├── index.html               # markup
│           ├── styles.css               # visual design and no-scroll layout
│           ├── app.js                   # calendar, marks, counters, Avg, storage
│           └── icon.png
├── dist/
│   └── SHA256SUMS.txt
├── docs/                                # screenshots, icon preview and architecture notes
├── gradle/wrapper/                      # Gradle wrapper
├── icon/                                # launcher icon sources
├── build.gradle
├── settings.gradle
├── gradle.properties
├── gradlew / gradlew.bat
├── keystore.properties.example
├── local.properties.example
├── CHANGELOG.md
├── LICENSE
├── README.md
└── README.en.md
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for implementation details.

## Maintaining and releasing

- Bump `versionCode` / `versionName` in `app/build.gradle`, update [CHANGELOG.md](CHANGELOG.md) and `dist/SHA256SUMS.txt` together.
- Distribute the APK through GitHub Releases; keep only checksums in `dist/`.
- Never commit `keystore.properties`, `signing/`, `*.jks`, `local.properties` or `app/build/`; they are excluded by [.gitignore](.gitignore).
- Back up the release signing key separately. Without it, you cannot publish an in-place upgrade signed consistently.
- This repository does not currently include a GitHub Actions workflow; add one if automated builds are desired.

## Known limitations

- Single-device local app: no cloud sync, export/import or migration.
- Portrait-only, fixed 12-row calendar and fixed date range; the user cannot choose another range.
- Fixed English UI; there is no settings screen.
- No in-app update mechanism; new versions require a manual APK install.
- Only Android 13 / WebView 101 has been tested; newer WebViews or vendor Android builds may need small layout adjustments.

## License

[MIT License](LICENSE).

The launcher icon illustration was provided by the project author and adapted for this app. Confirm that you have the right to redistribute the illustration before publishing this repository. The MIT License covers this project's code and original work; it is not a representation that third-party artwork is licensed.

## Disclaimer

This is a personal study/planning tool. It is not affiliated with, sponsored by or endorsed by Huawei, HarmonyOS or any app store.
