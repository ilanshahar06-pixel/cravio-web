import { bundleIdFor } from "./xcode";

export const PWABUILDER_ANDROID_ENDPOINT =
  "https://pwabuilder-cloudapk.azurewebsites.net/generateAppPackage";
export const THEME = "#0c0714";

export type AppSource = { name: string; slug: string; origin: string; tagline?: string };

export const appStartUrl = (slug: string) => `/p/${encodeURIComponent(slug)}?app=1`;
export const appIconUrl = (origin: string, slug: string, size: number, maskable = false) =>
  `${origin}/api/app-icon/${encodeURIComponent(slug)}?size=${size}${maskable ? "&maskable=1" : ""}`;
export const appManifestUrl = (origin: string, slug: string) =>
  `${origin}/api/manifest/${encodeURIComponent(slug)}`;

/** The web app manifest of a published creation, so it installs as its own app. */
export function appManifest(src: AppSource) {
  const short = src.name.length > 12 ? src.name.slice(0, 12).trim() : src.name;
  return {
    id: `/p/${src.slug}`,
    name: src.name,
    short_name: short,
    description: src.tagline || `${src.name} – made with Cravio`,
    start_url: appStartUrl(src.slug),
    scope: `/p/${src.slug}`,
    display: "standalone",
    orientation: "any",
    background_color: THEME,
    theme_color: THEME,
    icons: [
      {
        src: appIconUrl(src.origin, src.slug, 192),
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: appIconUrl(src.origin, src.slug, 512),
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: appIconUrl(src.origin, src.slug, 512, true),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

/** Request body for PWABuilder's Android packager (Trusted Web Activity → APK + signed AAB). */
export function pwabuilderAndroidOptions(src: AppSource, creator: string) {
  const host = new URL(src.origin).host;
  const pkg = bundleIdFor(src.slug);
  const launcher = src.name.length > 30 ? src.name.slice(0, 30).trim() : src.name;
  return {
    appVersion: "1.0.0",
    appVersionCode: 1,
    backgroundColor: THEME,
    display: "standalone",
    enableNotifications: false,
    enableSiteSettingsShortcut: false,
    fallbackType: "customtabs",
    features: { locationDelegation: { enabled: false }, playBilling: { enabled: false } },
    host,
    iconUrl: appIconUrl(src.origin, src.slug, 512),
    includeSourceCode: false,
    isChromeOSOnly: false,
    isMetaQuest: false,
    launcherName: launcher,
    maskableIconUrl: appIconUrl(src.origin, src.slug, 512, true),
    monochromeIconUrl: null,
    name: src.name.slice(0, 50),
    navigationColor: THEME,
    navigationColorDark: THEME,
    navigationDividerColor: THEME,
    navigationDividerColorDark: THEME,
    orientation: "default",
    packageId: pkg,
    pwaUrl: `${src.origin}/p/${src.slug}`,
    shortcuts: [],
    signing: {
      alias: "cravio",
      countryCode: "US",
      fullName: creator.slice(0, 60) || "Cravio Creator",
      keyPassword: "",
      organization: creator.slice(0, 60) || "Cravio Creator",
      organizationalUnit: "Apps",
      storePassword: "",
    },
    signingMode: "new",
    splashScreenFadeOutDuration: 300,
    startUrl: appStartUrl(src.slug),
    themeColor: THEME,
    themeColorDark: THEME,
    webManifestUrl: appManifestUrl(src.origin, src.slug),
    fullScopeUrl: `${src.origin}/p/${src.slug}`,
    minSdkVersion: 21,
  };
}

/** Link to build by hand on pwabuilder.com when the cloud packager is unavailable. */
export const pwabuilderManualUrl = (origin: string, slug: string) =>
  `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(`${origin}/p/${slug}`)}`;
