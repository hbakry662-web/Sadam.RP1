import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor configuration — wraps the built web app (in /dist) inside a native
 * Android WebView so it can be packaged as an installable APK.
 *
 * The web app talks to the Express API over HTTP. When building the APK, point
 * VITE_API_BASE at the school server's reachable URL so the app on the phone
 * reaches the school database through the API:
 *   e.g. VITE_API_BASE=https://jeel.school.edu/api
 */
const config: CapacitorConfig = {
  appId: "com.jeelalalfquran.app",
  appName: "جيل القرآن",
  webDir: "dist",
  // Capacitor serves the bundle locally; allow it to reach the school API over
  // HTTPS from the device.
  server: {
    // Cleartext allowed so the app can reach an internal/self-hosted school
    // server over HTTP as well as HTTPS.
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
