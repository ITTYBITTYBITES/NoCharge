import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  resolveInitialConsentState,
  writeStoredConsent,
} from '../integrations/consent';
import { syncAnalyticsConsent } from '../integrations/analytics';

export interface ConsentContextValue {
  mounted: boolean;
  analyticsAccepted: boolean;
  bannerVisible: boolean;
  acceptAnalytics: () => void;
  declineAnalytics: () => void;
  toggleAnalytics: () => void;
}

const defaultConsentContext: ConsentContextValue = {
  mounted: false,
  analyticsAccepted: false,
  bannerVisible: false,
  acceptAnalytics: () => {},
  declineAnalytics: () => {},
  toggleAnalytics: () => {},
};

const ConsentContext = createContext<ConsentContextValue>(defaultConsentContext);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [analyticsAccepted, setAnalyticsAccepted] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    const initial = resolveInitialConsentState(Date.now());
    syncAnalyticsConsent(initial.accepted);
    startTransition(() => {
      setAnalyticsAccepted(initial.accepted);
      setBannerVisible(initial.showBanner);
      setMounted(true);
    });
  }, []);

  const acceptAnalytics = useCallback(() => {
    writeStoredConsent('accepted', Date.now());
    syncAnalyticsConsent(true);
    setAnalyticsAccepted(true);
    setBannerVisible(false);
  }, []);

  const declineAnalytics = useCallback(() => {
    writeStoredConsent('declined', Date.now());
    syncAnalyticsConsent(false);
    setAnalyticsAccepted(false);
    setBannerVisible(false);
  }, []);

  const toggleAnalytics = useCallback(() => {
    const next = !analyticsAccepted;
    writeStoredConsent(next ? 'accepted' : 'declined', Date.now());
    syncAnalyticsConsent(next);
    setAnalyticsAccepted(next);
    setBannerVisible(false);
  }, [analyticsAccepted]);

  const value = useMemo<ConsentContextValue>(
    () => ({
      mounted,
      analyticsAccepted,
      bannerVisible,
      acceptAnalytics,
      declineAnalytics,
      toggleAnalytics,
    }),
    [mounted, analyticsAccepted, bannerVisible, acceptAnalytics, declineAnalytics, toggleAnalytics],
  );

  return (
    <ConsentContext.Provider value={value}>
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent(): ConsentContextValue {
  return useContext(ConsentContext);
}
