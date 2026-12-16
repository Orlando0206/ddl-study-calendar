# Architecture

DDL is deliberately small: one Android `Activity` hosts a `WebView`, and the
entire interface is a set of local HTML/CSS/JS assets. There is no network
stack, no app-level third-party dependency and no server component.

## High level

```text
MainActivity (Android)
├── WebView
│   ├── loads https://appassets.androidplatform.net/index.html
│   ├── WebViewClient intercepts requests and serves app/src/main/assets/www/*
│   └── JavaScript lives in index.html + styles.css + app.js
└── AndroidStore JavaScript bridge
    └── SharedPreferences("study_calendar_store")["state"]
```

The JavaScript runtime also mirrors state into WebView
`localStorage` under `ddl.calendar.v1`.

## Android shell

[MainActivity.java](../app/src/main/java/com/orlando/studycalendar/MainActivity.java)
is the only Java class.

- Creates the WebView, enables JavaScript and DOM storage, disables file and
  content access, zoom controls, popups, media autoplay and cache.
- Loads `https://appassets.androidplatform.net/index.html`. A `WebViewClient`
  intercepts that host in-process and serves only a whitelist of assets from
  `assets/www/`: `index.html`, `styles.css`, `app.js` and `icon.png`.
- This gives the page a stable HTTPS origin without granting the app network
  access. The manifest requests no permissions at all.
- The adaptive launcher icon uses a pure white `icon_background`; its
  foreground artwork is `icon/foreground-1024.png`, composed for the central
  adaptive-icon safe area. Legacy and round launcher icons are built from
  `icon/whole-1024.png`, a white rounded-square master.
- Exposes `window.AndroidStore.load()` and
  `window.AndroidStore.save(json)`. Both are synchronous string operations
  backed by app-private `SharedPreferences`.
- `onResume()` asks the page to refresh its date/time through
  `window.__refreshTime()`.
- The back button first asks the page to dismiss an editor or blur a text field
  through `window.__handleBack()`; if nothing consumed it, the Activity exits.
- Window colors follow the app paper background, and the activity is portrait
  only with `adjustResize`.
- WebView remote debugging is enabled only for debuggable builds.

The app sets `android:allowBackup="false"`, `usesCleartextTraffic="false"` and
does not declare `INTERNET`.

## Web layer

The UI has no framework and no external JavaScript or CSS libraries.

- [index.html](../app/src/main/assets/www/index.html) contains the static
  skeleton, buttons, editor sheet and accessibility labels.
- [styles.css](../app/src/main/assets/www/styles.css) contains the visual
  system, emoji-safe font stack, tag color variables and compact layout
  rules. Height breakpoints keep the 12-row calendar and bottom controls on
  screen. The document root receives `--app-h`, derived from
  `window.innerHeight` (and `visualViewport.height` where smaller), so the
  WebView height always maps to the available viewport.
- [app.js](../app/src/main/assets/www/app.js) owns all behavior and state.

### Calendar and time

- The range is hard-coded as `2026-12-16` through `2027-02-28`; 75 days is
  computed from the endpoints rather than typed twice.
- Dates are rendered as local calendar dates. Differences are calculated with
  UTC day stamps to avoid daylight-saving off-by-one errors in the
  countdown.
- Sunday is the first weekday; leading and trailing blanks produce exactly 12
  rows. Today is highlighted in the grid only.
- The top-right clock is 12-hour local time. A timer refreshes it at the next
  minute boundary, and also updates the countdown, today highlight and Avg
  when the date rolls over.
- Countdown is inclusive: 75 on the first day, 1 on the last day, 0 after the
  range.

### Marks and notes

State per marked date is `{ status, wave, note, tag }`:

- `status` is `done`, `postponed` or `null`; the editor keeps circle and
  triangle mutually exclusive.
- `wave` enables the wavy underline and makes notes editable.
- `note` is trimmed only for display logic; a whitespace-only note does not
  count as a visible note. The textarea caps input at 300 characters.
- `tag` is one of `license`, `hospital`, `companion`, `other`. The UI renders
  only the emoji; names are accessibility labels. Tag color is resolved in CSS.
- When `wave` is on, a missing tag falls back to `other`.
- Turning `wave` off keeps the note and tag in the record. The renderer only
  hides the underline and top-right marker. Turning it back on restores them.
- A top-right emoji plus dot is shown only when `wave` is on and the note has
  non-whitespace text.

Clearing every property of an entry removes it from the state map.

### Counters and Avg

- Subjective totals are defined once in `SUBJECTS`: CS 51, Math 44, Eng. 99.
- Tap increments and the small minus correction clamp each count to
  `0..target`. Counts are global across days, not attached to a calendar day.
- SCI is a separate string field capped at 80 characters and is excluded from
  the average.
- `Avg` is computed from current state, total targets and countdown:
  `ceil((194 - (CS + Math + Eng)) / countdown)`. When countdown is zero, the
  UI displays `—`.

### Persistence

`app.js` uses a defensive load path:

1. Read the native bridge string if the bridge exists.
2. Otherwise (or if that throws) read `localStorage`.
3. Parse and validate: unknown keys are dropped, numbers are clamped and
   floors applied, date keys must be inside the range, and old field names
   (`408`, `english`, `thesis`) are migrated.
4. On every mutation, write JSON to both the native bridge and localStorage.

The native `SharedPreferences` value is the durable copy in the installed
APK; localStorage is a mirror mostly useful when the page is opened during
browser development. Since the Activity uses app-private storage and
`allowBackup=false`, uninstalling or clearing app data removes records.

## Security posture

- No permissions declared, including `INTERNET`.
- Local-only asset host; foreign hosts return HTTP 403, unknown paths 404.
- `allowFileAccess(false)` and `allowContentAccess(false)`.
- JavaScript can only call the two string operations exposed by the bridge
  (`load` and `save`); no file paths or native intents are exposed.
- External URL loading is disabled by the `WebViewClient`.
- Release signing material is not part of this repository.

## Build configuration

- Gradle Wrapper 8.7, Android Gradle Plugin 8.6.0, Java 17.
- minSdk 26, targetSdk/compileSdk 34.
- The public build has no release keystore. If `keystore.properties` is absent,
  `assembleRelease` falls back to the debug key so source checks still build;
  this is explicitly called out in both READMEs.
- The checked-in APK in `dist/` is the tested release artifact, signed with
  the project's private key, which is kept outside this repository.

## Verification notes

- Browser-level tests exercised date boundaries, counter caps, note/tag
  preservation, layout at 360-wide heights and 390×844, and the calculated
  average with mocked clocks.
- Android 13 / WebView 101 testing covered installation, no-scroll viewport at
  360×707 CSS pixels, offline launch and SharedPreferences persistence after
  force-stop.
- The release APK is v2 signed and declares zero Android permissions.
- v1.0.1 was installed over v1.0.0 with the same signing key on the Android 13
  emulator; the launcher showed the new `DDL` icon and the app launched
  normally.

Because the manifest does not grant the `INTERNET` permission, the WebView
cannot reach remote hosts; the synthetic page origin is intercepted and served
locally by the Activity.
