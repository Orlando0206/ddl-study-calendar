# Changelog

All notable changes to DDL are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/).

## [1.0.1] - 2026-12-16

### Changed

- Replaced the launcher icon with a custom illustration on a pure white
  background. The artwork is cropped and composed for the adaptive-icon safe
  zone and for circular / rounded-square masks.
- Replaced the local web page icon with `icon.png` and updated the WebView
  asset allowlist.
- Bumped versionCode to 2.

### Verified

- Built with the existing signing key and installed over v1.0.0 as an in-place
  update on Android 13.
- The new `DDL` icon appears in the emulator's launcher app drawer; the
  existing web regression tests still pass.

## [1.0.0] - 2026-12-16

### Added

- Offline, single-screen Android planner built around a fixed 75-day calendar
  (2026-12-16 through 2027-02-28).
- Header with the DDL title, local 12-hour clock and inclusive day countdown.
- Daily status marks: circle / check-in and triangle / postponed, mutually
  exclusive, with a separate wavy "important note" underline.
- Emoji-only note tags with color-coded underlines:
  - `🚗` blue (license / driving)
  - `🏥` red (hospital)
  - `💞` purple (companion)
  - `📌` green (other, default)
- Top-right tag emoji and matching dot for days that have a non-empty note.
- Task counters for CS (51), Math (44) and Eng. (99), a free-text SCI field,
  and a live average of remaining daily work.
- Average formula: `ceil((194 - completed) / countdown)`; SCI is excluded;
  the value is `—` after the deadline.
- Auto-save to app-private storage through a native SharedPreferences bridge,
  with WebView localStorage as a mirror.
- No Internet permission, no accounts, no telemetry, no server dependency.
- Custom launcher icon and a short boot screen that avoids partial-UI flashes.

### Verified

- Layout: 360x720, 360x740, 360x760, 360x800 and 390x844 browser viewports fit
  without main-screen scrolling. Android emulator at 1080x2400 / 480 dpi
  (360x707 CSS viewport) also fit without scrolling.
- Android 13 (API 33), WebView 101.0.4951.61: offline launch in airplane mode,
  native persistence after force-stop, v2-signed release APK, zero requested
  permissions.
- Date logic exercised with a mocked clock for boundary days (75 -> 74 -> 1 -> 0).

### Notes

- The release keystore is intentionally not included in this repository.
- The prebuilt APK under `dist/` was signed by the project's private
  release key. Rebuilding with a different key will not install as an update
  over that APK.
