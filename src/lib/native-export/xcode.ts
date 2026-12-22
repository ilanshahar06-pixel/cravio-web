import { strToU8 } from "fflate";

/** A reverse-DNS id from a slug: app.cravio.my-game → app.cravio.mygame (Apple and Google both accept it). */
export function bundleIdFor(slug: string): string {
  const part =
    slug
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .replace(/^[0-9]+/, "")
      .slice(0, 30) || "app";
  return `app.cravio.${part}`;
}

/** A folder/target name Xcode is happy with (letters and digits). */
export function targetNameFor(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim();
  const camel = ascii
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
  return (/^[A-Za-z]/.test(camel) ? camel : "Cravio" + camel).slice(0, 40) || "CravioApp";
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pbxString = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** 24-hex-digit object ids, fixed so the project file is the same on every export. */
const ID = (n: number) => `CA0000000000000000${n.toString(16).toUpperCase().padStart(6, "0")}`;

export type XcodeInput = {
  name: string;
  slug: string;
  html: string;
  icon1024?: Uint8Array | null;
  /** PNGs by pixel size (20 … 1024) for the full AppIcon set; see IOS_ICON_PIXELS. */
  icons?: Record<number, Uint8Array>;
  version?: string;
};

/** Every slot of an iPhone + iPad app icon set, as Xcode lists it, plus the 1024 store icon. */
export const IOS_ICON_SLOTS: { idiom: string; size: number; scale: number }[] = [
  ...[20, 29, 40, 60].flatMap((size) => [2, 3].map((scale) => ({ idiom: "iphone", size, scale }))),
  ...[20, 29, 40, 76].flatMap((size) => [1, 2].map((scale) => ({ idiom: "ipad", size, scale }))),
  { idiom: "ipad", size: 83.5, scale: 2 },
  { idiom: "ios-marketing", size: 1024, scale: 1 },
];

/** The distinct pixel sizes the icon set needs: 20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024. */
export const IOS_ICON_PIXELS = [...new Set(IOS_ICON_SLOTS.map((s) => s.size * s.scale))].sort((a, b) => a - b);

function appIconSet(icons: Record<number, Uint8Array>) {
  return {
    images: IOS_ICON_SLOTS.map(({ idiom, size, scale }) => {
      const px = size * scale;
      return {
        ...(icons[px] ? { filename: `AppIcon-${px}.png` } : {}),
        idiom,
        scale: `${scale}x`,
        size: `${size}x${size}`,
      };
    }),
    info: { author: "xcode", version: 1 },
  };
}

/** Files of a SwiftUI + WKWebView Xcode project with the creation bundled for offline use. */
export function xcodeProjectFiles(input: XcodeInput): Record<string, Uint8Array> {
  const T = targetNameFor(input.name);
  const bundleId = bundleIdFor(input.slug);
  const display = input.name.trim() || "Cravio App";
  const version = input.version ?? "1.0";
  const files: Record<string, string | Uint8Array> = {};

  files[`${T}/${T}App.swift`] = `import SwiftUI

@main
struct ${T}App: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .ignoresSafeArea()
                .preferredColorScheme(.dark)
        }
    }
}
`;

  files[`${T}/ContentView.swift`] = `import SwiftUI
import WebKit

/// Shows the creation bundled in www/index.html, full screen, with no browser chrome.
struct ContentView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.047, green: 0.027, blue: 0.078, alpha: 1)
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        if let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "www") {
            view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
`;

  files[`${T}/www/index.html`] = input.html;

  files[`${T}/Assets.xcassets/Contents.json`] = JSON.stringify(
    { info: { author: "xcode", version: 1 } },
    null,
    2,
  );
  const icons: Record<number, Uint8Array> = { ...(input.icons ?? {}) };
  if (input.icon1024 && !icons[1024]) icons[1024] = input.icon1024;
  files[`${T}/Assets.xcassets/AppIcon.appiconset/Contents.json`] = JSON.stringify(appIconSet(icons), null, 2);
  for (const [px, png] of Object.entries(icons))
    files[`${T}/Assets.xcassets/AppIcon.appiconset/AppIcon-${px}.png`] = png;
  files[`${T}/Assets.xcassets/LaunchBackground.colorset/Contents.json`] = JSON.stringify(
    {
      colors: [
        {
          color: {
            "color-space": "srgb",
            components: { alpha: "1.000", red: "0.047", green: "0.027", blue: "0.078" },
          },
          idiom: "universal",
        },
      ],
      info: { author: "xcode", version: 1 },
    },
    null,
    2,
  );

  files[`${T}/Info.plist`] = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDisplayName</key>
	<string>${xmlEscape(display)}</string>
	<key>CFBundleName</key>
	<string>${xmlEscape(display)}</string>
	<key>CFBundleShortVersionString</key>
	<string>${version}</string>
	<key>CFBundleDevelopmentRegion</key>
	<string>en</string>
	<key>CFBundleLocalizations</key>
	<array>
		<string>he</string>
		<string>en</string>
		<string>ar</string>
		<string>ru</string>
		<string>es</string>
	</array>
	<key>UIRequiresFullScreen</key>
	<true/>
	<key>UIStatusBarHidden</key>
	<true/>
	<key>UIViewControllerBasedStatusBarAppearance</key>
	<false/>
	<key>UIUserInterfaceStyle</key>
	<string>Dark</string>
	<key>UILaunchScreen</key>
	<dict>
		<key>UIColorName</key>
		<string>LaunchBackground</string>
	</dict>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
	<key>NSCameraUsageDescription</key>
	<string>${xmlEscape(display)} uses the camera only when you ask it to.</string>
	<key>NSMicrophoneUsageDescription</key>
	<string>${xmlEscape(display)} uses the microphone only when you ask it to.</string>
	<key>NSPhotoLibraryUsageDescription</key>
	<string>${xmlEscape(display)} opens your photos only when you choose one.</string>
	<key>NSPhotoLibraryAddUsageDescription</key>
	<string>${xmlEscape(display)} saves images to your photos only when you ask it to.</string>
	<key>NSLocationWhenInUseUsageDescription</key>
	<string>${xmlEscape(display)} uses your location only while you use it, and only when you ask.</string>
</dict>
</plist>
`;

  const P = `${T}.xcodeproj`;
  files[`${P}/project.pbxproj`] = pbxproj(T, bundleId, display, version);
  files[`${P}/project.xcworkspace/contents.xcworkspacedata`] =
    `<?xml version="1.0" encoding="UTF-8"?>
<Workspace version = "1.0">
   <FileRef location = "self:">
   </FileRef>
</Workspace>
`;

  files["README.md"] = `# ${display} – iOS project / פרויקט iOS

Made with Cravio · נוצר ב-Cravio

## English

You need a Mac with Xcode 15 or newer and an Apple Developer account ($99/year) to publish.

1. Unzip and open \`${P}\` in Xcode.
2. Select the **${T}** target → *Signing & Capabilities* → choose your Team. Change the bundle id (\`${bundleId}\`) if you like.
3. **Simulator:** pick an iPhone in the device menu at the top and press ▶ (⌘R).
4. **Your iPhone:** connect it with a cable, pick it in the device menu, press ▶. The first time, allow the developer in *Settings → General → VPN & Device Management*.
5. **App Store Connect:** at appstoreconnect.apple.com → *Apps → + → New App*, use the same bundle id. Paste the name, subtitle, description and keywords from Cravio's *Store assets* tab.
6. **TestFlight:** in Xcode choose *Any iOS Device*, then *Product → Archive* → *Distribute App → App Store Connect → Upload*. After processing (about 15 minutes) the build shows in TestFlight; add testers by email.
7. **Review:** in App Store Connect add screenshots (6.7" and 6.5" iPhone, 12.9" iPad), the privacy policy URL and the build, then *Submit for Review*.

The creation is bundled in \`${T}/www/index.html\`, so the app works offline. To update it, export again from Cravio or replace that file.
All icon sizes (20 – 1024) are in \`Assets.xcassets/AppIcon.appiconset\`.

App Store tip (guideline 4.2): Apple expects real in-app value beyond a website. Interactive creations – games, tools, utilities – are the best fit.

## עברית

כדי לפרסם צריך מק עם Xcode 15 ומעלה וחשבון Apple Developer (‏99$ לשנה).

1. פתחו את ה-ZIP ופתחו את \`${P}\` ב-Xcode.
2. בחרו את ה-Target **${T}** ← *Signing & Capabilities* ← בחרו את ה-Team שלכם. אפשר לשנות את ה-Bundle ID (\`${bundleId}\`).
3. **סימולטור:** בחרו אייפון בתפריט המכשירים למעלה ולחצו ▶ (⌘R).
4. **האייפון שלכם:** חברו בכבל, בחרו אותו בתפריט המכשירים ולחצו ▶. בפעם הראשונה אשרו את המפתח ב*הגדרות ← כללי ← VPN וניהול מכשירים*.
5. **App Store Connect:** ב-appstoreconnect.apple.com ← *Apps ← + ← New App*, עם אותו Bundle ID. הדביקו את השם, תת-הכותרת, התיאור ומילות המפתח מלשונית *נכסי חנות* ב-Cravio.
6. **TestFlight:** ב-Xcode בחרו *Any iOS Device*, ואז *Product ← Archive* ← *Distribute App ← App Store Connect ← Upload*. אחרי העיבוד (כרבע שעה) הגרסה מופיעה ב-TestFlight; הוסיפו בודקים לפי מייל.
7. **שליחה לבדיקה:** ב-App Store Connect הוסיפו צילומי מסך (אייפון 6.7" ו-6.5", אייפד 12.9"), קישור למדיניות הפרטיות ואת הגרסה, ולחצו *Submit for Review*.

היצירה ארוזה בתוך \`${T}/www/index.html\` ולכן האפליקציה עובדת גם בלי אינטרנט. לעדכון ייצאו שוב מ-Cravio או החליפו את הקובץ.
כל גדלי האייקון (20 – 1024) נמצאים ב-\`Assets.xcassets/AppIcon.appiconset\`.
`;

  const out: Record<string, Uint8Array> = {};
  for (const [k, v] of Object.entries(files)) out[k] = typeof v === "string" ? strToU8(v) : v;
  return out;
}

function pbxproj(T: string, bundleId: string, display: string, version: string): string {
  const id = {
    project: ID(1),
    mainGroup: ID(2),
    productsGroup: ID(3),
    appGroup: ID(4),
    product: ID(5),
    target: ID(6),
    appSwift: ID(10),
    contentSwift: ID(11),
    assets: ID(12),
    www: ID(13),
    plist: ID(14),
    bAppSwift: ID(20),
    bContentSwift: ID(21),
    bAssets: ID(22),
    bWww: ID(23),
    sources: ID(30),
    resources: ID(31),
    frameworks: ID(32),
    projList: ID(40),
    targetList: ID(41),
    projDebug: ID(42),
    projRelease: ID(43),
    tDebug: ID(44),
    tRelease: ID(45),
  };
  const common = `				ALWAYS_SEARCH_USER_PATHS = NO;
				CLANG_ENABLE_MODULES = YES;
				CLANG_ENABLE_OBJC_ARC = YES;
				IPHONEOS_DEPLOYMENT_TARGET = 15.0;
				SDKROOT = iphoneos;
				SWIFT_VERSION = 5.0;`;
  const targetSettings = `				ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				DEVELOPMENT_TEAM = "";
				GENERATE_INFOPLIST_FILE = YES;
				INFOPLIST_FILE = ${T}/Info.plist;
				INFOPLIST_KEY_CFBundleDisplayName = ${pbxString(display)};
				INFOPLIST_KEY_UIApplicationSupportsIndirectInputEvents = YES;
				INFOPLIST_KEY_UISupportedInterfaceOrientations = "UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight";
				INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad = "UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight";
				LD_RUNPATH_SEARCH_PATHS = "$(inherited) @executable_path/Frameworks";
				MARKETING_VERSION = ${version};
				PRODUCT_BUNDLE_IDENTIFIER = ${bundleId};
				PRODUCT_NAME = "$(TARGET_NAME)";
				SWIFT_EMIT_LOC_STRINGS = YES;
				TARGETED_DEVICE_FAMILY = "1,2";`;
  return `// !$*UTF8*$!
{
	archiveVersion = 1;
	classes = {
	};
	objectVersion = 56;
	objects = {

/* Begin PBXBuildFile section */
		${id.bAppSwift} /* ${T}App.swift in Sources */ = {isa = PBXBuildFile; fileRef = ${id.appSwift}; };
		${id.bContentSwift} /* ContentView.swift in Sources */ = {isa = PBXBuildFile; fileRef = ${id.contentSwift}; };
		${id.bAssets} /* Assets.xcassets in Resources */ = {isa = PBXBuildFile; fileRef = ${id.assets}; };
		${id.bWww} /* www in Resources */ = {isa = PBXBuildFile; fileRef = ${id.www}; };
/* End PBXBuildFile section */

/* Begin PBXFileReference section */
		${id.product} /* ${T}.app */ = {isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = ${T}.app; sourceTree = BUILT_PRODUCTS_DIR; };
		${id.appSwift} = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ${T}App.swift; sourceTree = "<group>"; };
		${id.contentSwift} = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ContentView.swift; sourceTree = "<group>"; };
		${id.assets} = {isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>"; };
		${id.www} = {isa = PBXFileReference; lastKnownFileType = folder; path = www; sourceTree = "<group>"; };
		${id.plist} = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; };
/* End PBXFileReference section */

/* Begin PBXFrameworksBuildPhase section */
		${id.frameworks} = {
			isa = PBXFrameworksBuildPhase;
			buildActionMask = 2147483647;
			files = (
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
/* End PBXFrameworksBuildPhase section */

/* Begin PBXGroup section */
		${id.mainGroup} = {
			isa = PBXGroup;
			children = (
				${id.appGroup},
				${id.productsGroup},
			);
			sourceTree = "<group>";
		};
		${id.productsGroup} = {
			isa = PBXGroup;
			children = (
				${id.product},
			);
			name = Products;
			sourceTree = "<group>";
		};
		${id.appGroup} = {
			isa = PBXGroup;
			children = (
				${id.appSwift},
				${id.contentSwift},
				${id.assets},
				${id.www},
				${id.plist},
			);
			path = ${T};
			sourceTree = "<group>";
		};
/* End PBXGroup section */

/* Begin PBXNativeTarget section */
		${id.target} = {
			isa = PBXNativeTarget;
			buildConfigurationList = ${id.targetList};
			buildPhases = (
				${id.sources},
				${id.frameworks},
				${id.resources},
			);
			buildRules = (
			);
			dependencies = (
			);
			name = ${T};
			productName = ${T};
			productReference = ${id.product};
			productType = "com.apple.product-type.application";
		};
/* End PBXNativeTarget section */

/* Begin PBXProject section */
		${id.project} = {
			isa = PBXProject;
			attributes = {
				BuildIndependentTargetsInParallel = 1;
				LastSwiftUpdateCheck = 1500;
				LastUpgradeCheck = 1500;
			};
			buildConfigurationList = ${id.projList};
			compatibilityVersion = "Xcode 14.0";
			developmentRegion = en;
			hasScannedForEncodings = 0;
			knownRegions = (
				en,
				Base,
				he,
				ar,
				ru,
				es,
			);
			mainGroup = ${id.mainGroup};
			productRefGroup = ${id.productsGroup};
			projectDirPath = "";
			projectRoot = "";
			targets = (
				${id.target},
			);
		};
/* End PBXProject section */

/* Begin PBXResourcesBuildPhase section */
		${id.resources} = {
			isa = PBXResourcesBuildPhase;
			buildActionMask = 2147483647;
			files = (
				${id.bAssets},
				${id.bWww},
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
/* End PBXResourcesBuildPhase section */

/* Begin PBXSourcesBuildPhase section */
		${id.sources} = {
			isa = PBXSourcesBuildPhase;
			buildActionMask = 2147483647;
			files = (
				${id.bAppSwift},
				${id.bContentSwift},
			);
			runOnlyForDeploymentPostprocessing = 0;
		};
/* End PBXSourcesBuildPhase section */

/* Begin XCBuildConfiguration section */
		${id.projDebug} = {
			isa = XCBuildConfiguration;
			buildSettings = {
${common}
				DEBUG_INFORMATION_FORMAT = dwarf;
				ENABLE_TESTABILITY = YES;
				GCC_OPTIMIZATION_LEVEL = 0;
				ONLY_ACTIVE_ARCH = YES;
				SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG;
				SWIFT_OPTIMIZATION_LEVEL = "-Onone";
			};
			name = Debug;
		};
		${id.projRelease} = {
			isa = XCBuildConfiguration;
			buildSettings = {
${common}
				DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym";
				SWIFT_COMPILATION_MODE = wholemodule;
				VALIDATE_PRODUCT = YES;
			};
			name = Release;
		};
		${id.tDebug} = {
			isa = XCBuildConfiguration;
			buildSettings = {
${targetSettings}
			};
			name = Debug;
		};
		${id.tRelease} = {
			isa = XCBuildConfiguration;
			buildSettings = {
${targetSettings}
			};
			name = Release;
		};
/* End XCBuildConfiguration section */

/* Begin XCConfigurationList section */
		${id.projList} = {
			isa = XCConfigurationList;
			buildConfigurations = (
				${id.projDebug},
				${id.projRelease},
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		};
		${id.targetList} = {
			isa = XCConfigurationList;
			buildConfigurations = (
				${id.tDebug},
				${id.tRelease},
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		};
/* End XCConfigurationList section */
	};
	rootObject = ${id.project};
}
`;
}
