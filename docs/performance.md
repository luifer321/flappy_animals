# Milestone 1 performance check

**Status: partly measured.** Run 1 and the memory check passed on 23 December
2026 with a Release build on the iPhone 13 Pro. The same day, the project owner
chose to skip the rest and start Milestone 4: runs 2 and 3, the stress run, touch
latency, and the background and resume cycles. Those are **not passed**, only
skipped. Simulator and development builds do not count.

All results below were measured with the placeholder shapes. Performance with the
final animals and environments has **not** been measured.

## Before you start

- Free at least 8 GB of disk space on the Mac for the device build.
- iPhone 13 Pro connected by cable, unlocked, Developer Mode on.
- On the iPhone: Low Power Mode off, auto-brightness off with brightness at 50%,
  Auto-Lock set to Never, Do Not Disturb on, not too warm to the touch.

## Build and install

Generate `ios/` first if it is missing or `app.json` has changed:

```sh
npx expo prebuild --platform ios --clean
```

`prebuild` rewrites the `ios` and `android` scripts in `package.json`. Put them
back to `expo start --ios` and `expo start --android`.

Then build, install and launch. This is the command used on 23 December 2026.
It leaves out debug symbols to save disk space, which does not change how the
code is optimized, but Instruments traces will not show function names.

```sh
EXPO_PUBLIC_PERF=1 xcodebuild -workspace ios/flappyanimals.xcworkspace \
  -scheme flappyanimals -configuration Release \
  -destination 'id=00008110-001C31A23E84401E' -allowProvisioningUpdates \
  DEVELOPMENT_TEAM=ALTP53R8LR CODE_SIGN_STYLE=Automatic \
  GCC_GENERATE_DEBUGGING_SYMBOLS=NO DEBUG_INFORMATION_FORMAT=dwarf \
  COMPILER_INDEX_STORE_ENABLE=NO build

xcrun devicectl device install app --device 00008110-001C31A23E84401E \
  ~/Library/Developer/Xcode/DerivedData/flappyanimals-*/Build/Products/Release-iphoneos/flappyanimals.app
xcrun devicectl device process launch --device 00008110-001C31A23E84401E \
  com.luifeavila.flappyanimals
```

The phone's screen can be captured from the Mac:

```sh
xcrun devicectl device capture screenshot \
  --device 00008110-001C31A23E84401E --destination traces/report.png
```

`EXPO_PUBLIC_PERF=1` adds the buttons at the bottom of the screen:

| Button | What it does |
| --- | --- |
| Auto | Plays the game by itself, so runs can be repeated |
| Stress | Adds 150 moving sprites and starts a new game |
| Reset | Clears the frame log |
| Report | Shows the frame log so far, with a Share button |

The frame log skips the first 5 seconds after the game starts or after Reset.

## Runs

1. Three normal runs: Auto on, Reset, wait 5 minutes, Report, Share.
2. One stress run: Stress on, Auto on, Reset, wait 5 minutes, Report, Share.

## Instruments

Record these while a run is in progress. Keep the traces out of git.

```sh
# Frame hitches, as a cross-check of the in-app log
xcrun xctrace record --device 00008110-001C31A23E84401E \
  --template 'Animation Hitches' --attach flappyanimals \
  --time-limit 5m --output traces/hitches.trace

# Memory: read the app's footprint at minutes 1, 5 and 10
xcrun xctrace record --device 00008110-001C31A23E84401E \
  --template 'Activity Monitor' --attach flappyanimals \
  --time-limit 10m --output traces/memory.trace
```

## Manual checks

- **Touch latency:** film the screen and your finger at 240 fps with a second
  camera. For 20 taps, count the frames from contact to the bird's first upward
  movement, multiply by 4.17 ms, and take the median.
- **Background and resume:** 20 times, leave the app mid-run and come back. Each
  time it should be paused where you left it, with no jump, death or crash.

## Results

| Check | Target | Run 1 | Run 2 | Run 3 | Stress |
| --- | --- | --- | --- | --- | --- |
| Frame rate | record it | 120.0 fps | | | |
| Frames logged | 5 minutes or more | 60,129 (501 s) | | | |
| Late frames (over 1.5x p50) | at most 1% | 0.008% | | | |
| Frames over 50 ms | 0 | 0 (longest 25 ms) | | | |
| Game work, p99 (max) | at most 2 ms | 0.24 (0.56) ms | | | |

Run 1 was not reset when autopilot started, so its log includes some time on the
waiting screen. An Activity Monitor recording ran during it.

| Check | Target | Result |
| --- | --- | --- |
| Median touch-to-movement | at most 80 ms | |
| Memory growth, minute 1 to 10 | under 10 MB | Passes: 88.8 to 94.1 MiB (+5.3 MiB), range 87 to 96 |
| 20 background/resume cycles | no jump, unfair death or crash | |
| Same inputs, same result at 60/90/120 Hz | unit test passes | Passes (`pnpm test`) |

## Simulator checks (function only, not performance)

Run on an iOS 26.5 simulator, 23 December 2026: tap to start, flap, crash, game
over, restart, pause on backgrounding, resume, autopilot, stress mode and the
report all behaved as intended.
