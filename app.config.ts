// Load environment variables with proper priority (system > .env)
import "./scripts/load-env.js";
import type { ExpoConfig } from "expo/config";

// Bundle ID format: space.manus.<project_name_dots>.<timestamp>
// e.g., "my-app" created at 2024-01-15 10:30:45 -> "space.manus.my.app.t20240115103045"
// Bundle ID can only contain letters, numbers, and dots
// Android requires each dot-separated segment to start with a letter
const rawBundleId = "space.manus.lingobuddy.t210504479260654";
const bundleId =
  rawBundleId
    .replace(/[-_]/g, ".") // Replace hyphens/underscores with dots
    .replace(/[^a-zA-Z0-9.]/g, "") // Remove invalid chars
    .replace(/\.+/g, ".") // Collapse consecutive dots
    .replace(/^\.+|\.+$/g, "") // Trim leading/trailing dots
    .toLowerCase()
    .split(".")
    .map((segment) => {
      // Android requires each segment to start with a letter
      // Prefix with 'x' if segment starts with a digit
      return /^[a-zA-Z]/.test(segment) ? segment : "x" + segment;
    })
    .join(".") || "space.manus.app";
// Extract timestamp from bundle ID and prefix with "manus" for deep link scheme
// e.g., "space.manus.my.app.t20240115103045" -> "manus20240115103045"
const timestamp = bundleId.split(".").pop()?.replace(/^t/, "") ?? "";
const schemeFromBundleId = `manus${timestamp}`;

const env = {
  // App branding - update these values directly (do not use env vars)
  appName: "Morrow",
  appSlug: "morrow",
  // S3 URL of the app logo - set this to the URL returned by generate_image when creating custom logo
  // Leave empty to use the default icon from assets/images/icon.png
  logoUrl: "https://files.manuscdn.com/user_upload_by_module/session_file/310519664012352434/NxUPHwvBQzXmWSae.png",
  scheme: schemeFromBundleId,
  iosBundleId: bundleId,
  androidPackage: bundleId,
};

// Expo serializes this browser-safe subset into native and web bundles. The server-only
// MANUS_API_KEY and MANUS_JWT_SECRET must never enter this object.
const publicRuntime = {
  oauthPortalUrl:
    process.env.MANUS_OAUTH_PORTAL_URL ??
    process.env.VITE_OAUTH_PORTAL_URL ??
    process.env.EXPO_PUBLIC_OAUTH_PORTAL_URL ??
    "",
  oauthServerUrl:
    process.env.MANUS_OAUTH_API_URL ??
    process.env.OAUTH_SERVER_URL ??
    process.env.EXPO_PUBLIC_OAUTH_SERVER_URL ??
    "",
  appId:
    process.env.MANUS_PROJECT_ID ??
    process.env.VITE_APP_ID ??
    process.env.EXPO_PUBLIC_APP_ID ??
    "",
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "",
  eas: {
    projectId: "d857a4b5-9fc0-4113-8839-03a5d752b400",
  },
};

// 릴리즈(.apk)에서 R8이 지워 버리면 안 되는 클래스들.
// Expo SDK 58은 릴리즈 빌드에서 R8(코드 축소)을 기본으로 켠다. R8은 리플렉션으로만
// 만들어지는 생성자를 "쓰는 곳이 없다"고 보고 지우는데, 그 클래스가 앱 시작 시점에
// 만들어지면 React Native가 뜨기도 전에 앱이 꺼진다(WorkManager/Room, 알림 저장소).
// 아래 keep 규칙은 그 경우를 막는다.
const androidProguardKeepRules = [
  "-keep class * extends androidx.room.RoomDatabase { <init>(); }",
  "-keep class * extends androidx.work.InputMerger { <init>(); }",
  "-keep class expo.modules.notifications.** { *; }",
].join("\n");

const config: ExpoConfig = {
  name: env.appName,
  slug: env.appSlug,
  owner: "lsums-team",
  version: "1.0.0",
  extra: publicRuntime,
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: env.scheme,
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    bundleIdentifier: env.iosBundleId,
    "infoPlist": {
        "ITSAppUsesNonExemptEncryption": false
      }
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    package: env.androidPackage,
    versionCode: 2,
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          {
            scheme: env.scheme,
            host: "*",
          },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  web: {
    bundler: "metro",
    // Daily content, theme, login state and tablet layout depend on the visitor's device and date.
    // Render the web app in the browser instead of hydrating HTML frozen at build time.
    output: "single",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-asset",
    "expo-router",
    [
      "expo-audio",
      {
        microphonePermission: "Allow $(PRODUCT_NAME) to access your microphone.",
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 200,
        resizeMode: "contain",
        backgroundColor: "#F5FCFA",
        dark: {
          backgroundColor: "#0C1614",
        },
      },
    ],
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: ["armeabi-v7a", "arm64-v8a"],
          // Expo 모듈 v2는 안드로이드 7(API 24/25)에서 앱이 켜지자마자 죽는다
          // (java.nio.file.Path 없음). 안드로이드 8.0(API 26)부터 지원한다.
          minSdkVersion: 26,
          // SDK 58은 릴리즈 빌드에서 R8(코드 축소)을 기본으로 켠다. R8이 리플렉션으로만
          // 만들어지는 클래스를 지우면 React Native가 뜨기도 전에 앱이 꺼지므로 끈다.
          // (안드로이드 앱 크기는 조금 커지지만, 그 대신 시작 실패를 막는다.)
          enableMinifyInReleaseBuilds: false,
          // 나중에 R8을 다시 켜더라도 최소한 이 클래스들은 남도록 keep 규칙을 넣어 둔다.
          extraProguardRules: androidProguardKeepRules,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    // React Compiler는 릴리즈 빌드에서 컴포넌트를 다시 써서 넣는 실험 기능이라,
    // "켜자마자 꺼짐" 원인을 줄이기 위해 일단 끈다(필요하면 되살릴 수 있다).
    reactCompiler: false,
  },
};

export default config;
