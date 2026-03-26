import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.neuralpurge.game',
  appName: 'Neural Purge',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0a0a12',
      overlaysWebView: true,
    },
    ScreenOrientation: {
      // Lock to portrait for gameplay consistency
    },
    Haptics: {
      // Vibration feedback on hits
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#0a0a12',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
  android: {
    backgroundColor: '#0a0a12',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  ios: {
    backgroundColor: '#0a0a12',
    contentInset: 'always',
    preferredContentMode: 'mobile',
  },
};

export default config;
