import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.elcrossato.cpccomptedepenses',
  appName: 'CPC Compte de Dépenses',
  webDir: 'dist',
  bundledWebRuntime: false,

  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com'],
    },
  },
};

export default config;
