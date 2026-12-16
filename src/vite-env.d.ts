/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADSENSE_CLIENT_ID?: string;
  readonly VITE_ADS_ENABLED?: string;
  readonly VITE_H5_ADS_ENABLED?: string;
  readonly VITE_BASE_PATH?: string;
  readonly VITE_GA_ID?: string;
}

declare const __NOCHARGE_BUILD_ID__: string;
