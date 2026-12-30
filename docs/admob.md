# AdMob interstitials

Flappy Animals shows a Google AdMob interstitial after Game Over, before the
restart prompt. When an ad is due, a one-second pause comes first so a fast tapper
does not open it by accident. Ads never appear during a run. If an ad is missing,
still loading, blocked by consent, or fails to present, the prompt appears at once.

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

Production builds also need these, and `app.config.ts` stops the build if one is
missing:

- `EXPO_PUBLIC_PRIVACY_POLICY_URL`: opened by the Privacy button
- `EXPO_PUBLIC_SUPPORT_EMAIL`: used by the Report an ad button

Other builds use `example.com` placeholders. In EAS, do not give any of these
values "secret" visibility: EAS CLI cannot read secrets when it loads the config.

## Child-safe ads

The game is for all ages, including under 13, and never asks a player's age. So
every player is treated as a child:

- Every request uses `AgeRestrictedTreatment.CHILD`, a maximum content rating of G,
  and non-personalized ads.
- The Android advertising ID and interest topics permissions are blocked.
- There is no App Tracking Transparency prompt.

Do not loosen any of these without adding a neutral age screen first. Add no other
ad network unless it is on Google Play's Families Self-Certified list.

## Consent

On every launch the app asks UMP whether it may request ads, with
`tagForUnderAgeOfConsent` set, then initializes the Mobile Ads SDK only if
`canRequestAds` is true. No player should see a form.

Still publish the European regulations message in AdMob Privacy & messaging, for
both apps. Without a published message UMP can report an error, and the app then
requests no ads.

Before release, also publish the privacy policy and complete the App Store and
Play privacy answers.

Optional development geography: `EXPO_PUBLIC_ADMOB_CONSENT_DEBUG=EEA` (or `US` /
`OTHER`). Leave this unset in release builds.

## Device validation

Simulators are not enough for ads or consent.

1. Create a development build and install it on a real iPhone and Android device:
   `npx @expo/agent-cli dev --ios` and `npx @expo/agent-cli dev --android`.
2. Confirm a sample interstitial appears, with no consent form and no iOS tracking
   prompt, including with the `EEA` and `US` test settings. Confirm the Privacy and
   Report an ad buttons work.
3. Play six short runs. Games 1–3 should show no ad. Game 4 should show
   one, before "Tap to restart", if it loaded. Game 5 should skip. Game 6 should show only if 120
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
