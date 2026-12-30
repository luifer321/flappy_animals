import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Google sample App IDs. Safe for development and preview builds only. */
const SAMPLE_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const SAMPLE_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511';

/**
 * The game is for all ages, so the advertising ID and interest topics must stay
 * unavailable. The ads SDK's own manifest would otherwise add these permissions.
 */
const BLOCKED_AD_PERMISSIONS = [
  'com.google.android.gms.permission.AD_ID',
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_TOPICS',
];

/** Without these a store build would show no ads or miss a required link. */
const REQUIRED_PRODUCTION_VALUES = [
  'EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID',
  'EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID',
  'EXPO_PUBLIC_PRIVACY_POLICY_URL',
  'EXPO_PUBLIC_SUPPORT_EMAIL',
];

/**
 * SKAdNetwork IDs published with react-native-google-mobile-ads Expo install docs.
 * Refresh this list when Google updates conversion tracking partners.
 */
const SK_AD_NETWORK_ITEMS = [
  'cstr6suwn9.skadnetwork',
  '4fzdc2evr5.skadnetwork',
  '2fnua5tdw4.skadnetwork',
  'ydx93a7ass.skadnetwork',
  'p78axxw29g.skadnetwork',
  'v72qych5uu.skadnetwork',
  'ludvb6z3bs.skadnetwork',
  'cp8zw746q7.skadnetwork',
  '3sh42y64q3.skadnetwork',
  'c6k4g5qg8m.skadnetwork',
  's39g8k73mm.skadnetwork',
  'wg4vff78zm.skadnetwork',
  '3qy4746246.skadnetwork',
  'f38h382jlk.skadnetwork',
  'hs6bdukanm.skadnetwork',
  'mlmmfzh3r3.skadnetwork',
  'v4nxqhlyqp.skadnetwork',
  'wzmmz9fp6w.skadnetwork',
  'su67r6k2v3.skadnetwork',
  'yclnxrl5pm.skadnetwork',
  't38b2kh725.skadnetwork',
  '7ug5zh24hu.skadnetwork',
  'gta9lk7p23.skadnetwork',
  'vutu7akeur.skadnetwork',
  'y5ghdn5j9k.skadnetwork',
  'v9wttpbfk9.skadnetwork',
  'n38lu8286q.skadnetwork',
  '47vhws6wlr.skadnetwork',
  'kbd757ywx3.skadnetwork',
  '9t245vhmpl.skadnetwork',
  'a2p9lx4jpn.skadnetwork',
  '22mmun2rn5.skadnetwork',
  '44jx6755aq.skadnetwork',
  'k674qkevps.skadnetwork',
  '4468km3ulz.skadnetwork',
  '2u9pt9hc89.skadnetwork',
  '8s468mfl3y.skadnetwork',
  'klf5c3l5u5.skadnetwork',
  'ppxm28t8ap.skadnetwork',
  'kbmxgpxpgc.skadnetwork',
  'uw77j35x4d.skadnetwork',
  '578prtvx9j.skadnetwork',
  '4dzt52r2t5.skadnetwork',
  'tl55sbb4fm.skadnetwork',
  'c3frkrj4fj.skadnetwork',
  'e5fvkxwrpn.skadnetwork',
  '8c4e2ghe7u.skadnetwork',
  '3rd42ekr43.skadnetwork',
  '97r2b46745.skadnetwork',
  '3qcr597p9d.skadnetwork',
];

function pluginName(plugin: NonNullable<ExpoConfig['plugins']>[number]): string {
  return Array.isArray(plugin) ? String(plugin[0]) : String(plugin);
}

function admobAppIds(): { androidAppId: string; iosAppId: string } {
  const useProductionIds = process.env.EXPO_PUBLIC_ADMOB_USE_PRODUCTION_IDS === '1';
  if (!useProductionIds) {
    return { androidAppId: SAMPLE_ANDROID_APP_ID, iosAppId: SAMPLE_IOS_APP_ID };
  }

  const androidAppId = process.env.ADMOB_ANDROID_APP_ID;
  const iosAppId = process.env.ADMOB_IOS_APP_ID;
  if (!androidAppId || !iosAppId) {
    throw new Error(
      'Production AdMob App IDs are required. Set ADMOB_ANDROID_APP_ID and ADMOB_IOS_APP_ID.'
    );
  }
  const missing = REQUIRED_PRODUCTION_VALUES.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Production builds also need: ${missing.join(', ')}. See docs/admob.md.`);
  }
  return { androidAppId, iosAppId };
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const { androidAppId, iosAppId } = admobAppIds();
  const plugins = (config.plugins ?? []).filter(
    (plugin) => pluginName(plugin) !== 'react-native-google-mobile-ads'
  );

  return {
    ...config,
    name: config.name ?? 'Flappy Animals',
    slug: config.slug ?? 'flappy_animals',
    android: {
      ...config.android,
      blockedPermissions: [
        ...new Set([...(config.android?.blockedPermissions ?? []), ...BLOCKED_AD_PERMISSIONS]),
      ],
    },
    plugins: [
      ...plugins,
      [
        'react-native-google-mobile-ads',
        {
          androidAppId,
          iosAppId,
          delayAppMeasurementInit: true,
          skAdNetworkItems: SK_AD_NETWORK_ITEMS,
        },
      ],
    ],
  };
};
