# AdMob interstitials

Flappy Animals shows a Google AdMob interstitial after Game Over, and only when
the player taps to restart. Ads never appear during a run. If an ad is missing,
still loading, blocked by consent, or fails to present, restart continues
immediately.

Expo Go cannot run this native module. Use a development build.

## Frequency

- Games 1 and 2: no ad
- After that: games 4, 6, 8, … when an ad is loaded
- At least 120 seconds between successful displays
- A future No Ads entitlement can disable interstitials through
  `setInterstitialsEnabled(false)` without changing the game engine

## IDs

Development and preview builds use Google sample App IDs and `TestIds.INTERSTITIAL`.

Production App IDs are native and must be present at prebuild:

- `ADMOB_ANDROID_APP_ID`
- `ADMOB_IOS_APP_ID`

Production interstitial units are used only when
`EXPO_PUBLIC_ADMOB_USE_PRODUCTION_IDS=1` and the build is not `__DEV__`:

- `EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID`
- `EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID`

The EAS `production` profile sets the production flag. Store the real IDs as EAS
environment variables. Do not ship sample App IDs in a store build.

## Consent

On every launch the app gathers UMP consent, requests App Tracking Transparency
on iOS, then initializes the Mobile Ads SDK only if `canRequestAds` is true.
`delayAppMeasurementInit` is enabled so measurement waits for that flow.

Before release, publish GDPR / UK / Swiss and US state messages in AdMob Privacy
& messaging, add a privacy policy URL, and complete App Store / Play privacy
labels.

Optional development geography: `EXPO_PUBLIC_ADMOB_CONSENT_DEBUG=EEA` (or `US` /
`OTHER`). Leave this unset in release builds.

## Device validation

Simulators are not enough for ads or consent.

1. Create a development build and install it on a real iPhone and Android device:
   `npx @expo/agent-cli dev --ios` and `npx @expo/agent-cli dev --android`.
2. Confirm a sample interstitial, the UMP form, and the iOS ATT prompt.
3. Play six short runs. Games 1–3 should restart with no ad. Game 4 should show
   an ad if one loaded. Game 5 should skip. Game 6 should show only if 120
   seconds have passed.
4. Turn on airplane mode and confirm Game Over restart still works.
5. Background the app on Game Over and while an ad is open. Resume without a
   crash, stuck overlay, or auto-restart.
6. For a production build, inspect `Info.plist` `GADApplicationIdentifier` and
   the Android `com.google.android.gms.ads.APPLICATION_ID` value. Confirm they
   are the real App IDs and that test ads are gone.

If an Android interstitial disappears when returning from Home, check
`MainActivity` `launchMode`. Expo templates often use `singleTask`, which can
clear AdMob's `AdActivity`. Fix that with a config plugin, not a committed
native edit.
