'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createAuth0Client, type Auth0Client, type User as Auth0SdkUser } from '@auth0/auth0-spa-js';
import {
  DEFAULT_AUTH0_CLIENT_ID,
  DEFAULT_AUTH0_DOMAIN,
  deriveSsoOwnerKey,
  deriveUserInitials,
  getSubdomainSessionOptInKey,
  resolveAuth0RuntimeConfig,
  sanitizeHttpsAvatarUrl,
  sanitizeSsoReturnTo,
  shouldRestoreSubdomainSession,
  type Auth0RuntimeConfig,
  type VzAuthUser,
} from '@/lib/auth0Config';
import type { PortalService } from '@/lib/types';

interface Auth0BridgeValue {
  user: VzAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  config: Auth0RuntimeConfig;
  isIframePreview: boolean;
  login: () => Promise<void>;
  signup: () => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const Auth0BridgeContext = createContext<Auth0BridgeValue | null>(null);

function mapSdkUser(raw: Auth0SdkUser | undefined, portal: PortalService): VzAuthUser | null {
  if (!raw?.sub) return null;
  const email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : undefined;
  const displayName =
    (typeof raw.name === 'string' && raw.name.trim()) ||
    (typeof raw.nickname === 'string' && raw.nickname.trim()) ||
    email ||
    'Pengguna vz.gay';

  return {
    sub: raw.sub,
    name: displayName,
    nickname: typeof raw.nickname === 'string' ? raw.nickname : undefined,
    email,
    email_verified: Boolean(raw.email_verified),
    picture: sanitizeHttpsAvatarUrl(raw.picture),
    avatarInitials: deriveUserInitials(displayName),
    ownerKey: deriveSsoOwnerKey(raw.sub, portal),
  };
}

function readSubdomainOptIn(portal: PortalService): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(getSubdomainSessionOptInKey(portal));
  } catch {
    return null;
  }
}

function writeSubdomainOptIn(portal: PortalService, active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getSubdomainSessionOptInKey(portal);
    if (active) {
      window.localStorage.setItem(key, '1');
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage restrictions
  }
}

function getInitialConfig(portal: PortalService): Auth0RuntimeConfig {
  const serviceDomain = portal === 'health' ? 'health.vz.gay' : 'fit.vz.gay';
  return {
    portal,
    serviceDomain,
    appName: portal === 'health' ? 'VZ Health' : 'VZ Fit',
    domain: (process.env.NEXT_PUBLIC_AUTH0_DOMAIN || DEFAULT_AUTH0_DOMAIN).trim(),
    clientId: (process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID || DEFAULT_AUTH0_CLIENT_ID).trim(),
    audience: (process.env.NEXT_PUBLIC_AUTH0_AUDIENCE || '').trim(),
    redirectUri: `https://${serviceDomain}`,
    logoutReturnTo: `https://${serviceDomain}`,
    isPreviewHost: false,
  };
}

interface Auth0VzProviderProps {
  portal: PortalService;
  children: ReactNode;
}

export function Auth0VzProvider({ portal, children }: Auth0VzProviderProps) {
  const [config, setConfig] = useState<Auth0RuntimeConfig>(() => getInitialConfig(portal));
  const [isIframePreview, setIsIframePreview] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<VzAuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const clientRef = useRef<Auth0Client | null>(null);
  // Access tokens remain strictly in volatile JS memory (never written to localStorage/URLs)
  const memoryTokenRef = useRef<{ token: string; expiresAt: number } | null>(null);

  const getOrCreateClient = useCallback(async (runtimeCfg: Auth0RuntimeConfig) => {
    if (clientRef.current) return clientRef.current;
    const client = await createAuth0Client({
      domain: runtimeCfg.domain,
      clientId: runtimeCfg.clientId,
      cacheLocation: 'memory',
      useRefreshTokens: false,
      authorizationParams: {
        redirect_uri: runtimeCfg.redirectUri,
        scope: 'openid profile email',
        ...(runtimeCfg.audience ? { audience: runtimeCfg.audience } : {}),
      },
    });
    clientRef.current = client;
    return client;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;

    let framed = false;
    try {
      framed = window.self !== window.top;
    } catch {
      framed = true;
    }

    const runtimeCfg = resolveAuth0RuntimeConfig(
      portal,
      window.location.origin,
      window.location.hostname,
      framed
    );

    queueMicrotask(() => {
      if (!active) return;
      setConfig(runtimeCfg);
      setIsIframePreview(framed);
      setAuthError(null);
    });

    const params = new URLSearchParams(window.location.search);
    const hasCallbackError = params.has('error');
    const hasCallbackCode = params.has('code') && params.has('state');

    if (hasCallbackError) {
      const errCode = params.get('error') || 'auth_error';
      const errDesc = params.get('error_description') || '';
      const cleanUrl = sanitizeSsoReturnTo(
        `${window.location.pathname}${window.location.search}`,
        window.location.origin
      );
      window.history.replaceState({}, document.title, cleanUrl);
      queueMicrotask(() => {
        if (!active) return;
        setAuthError(errDesc ? `${errCode}: ${errDesc}` : errCode);
        setUser(null);
        setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const optInFlag = readSubdomainOptIn(portal);
    const shouldRestore = shouldRestoreSubdomainSession({
      hasOAuthCallbackParams: hasCallbackCode,
      subdomainOptInFlag: optInFlag,
    });

    // Strict 2-subdomain isolation: if this subdomain has never explicitly opted in
    // and is not returning from an Auth0 callback, stay signed out without silent SSO!
    if (!shouldRestore) {
      memoryTokenRef.current = null;
      queueMicrotask(() => {
        if (!active) return;
        setUser(null);
        setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    // 6-second timeout guard matching VZ RTC so preview origins never hang
    const timeoutId = window.setTimeout(() => {
      if (!active) return;
      setIsLoading(false);
    }, 6000);

    queueMicrotask(() => {
      if (active) setIsLoading(true);
    });

    (async () => {
      try {
        const client = await getOrCreateClient(runtimeCfg);

        if (hasCallbackCode) {
          const callbackResult = await client.handleRedirectCallback();
          const safeReturnTo = sanitizeSsoReturnTo(
            callbackResult?.appState?.returnTo ?? `${window.location.pathname}${window.location.search}`,
            window.location.origin
          );
          window.history.replaceState({}, document.title, safeReturnTo);
          writeSubdomainOptIn(portal, true);
        } else {
          // Only restore session for THIS subdomain if already explicitly opted in
          try {
            await client.checkSession();
          } catch {
            // Session expired or third-party cookies blocked — keep clean signed-out state
            writeSubdomainOptIn(portal, false);
          }
        }

        const authed = await client.isAuthenticated();
        if (!active) return;
        if (authed) {
          const rawUser = await client.getUser();
          const mapped = mapSdkUser(rawUser, portal);
          if (active) {
            setUser(mapped);
            if (!mapped) writeSubdomainOptIn(portal, false);
          }
        } else {
          memoryTokenRef.current = null;
          setUser(null);
          writeSubdomainOptIn(portal, false);
        }
      } catch (err) {
        if (!active) return;
        memoryTokenRef.current = null;
        setUser(null);
        if (hasCallbackCode) {
          setAuthError(
            err instanceof Error ? err.message : 'Gagal menyelesaikan proses login Auth0.'
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [portal, getOrCreateClient]);

  const startAuthFlow = useCallback(
    async (mode: 'login' | 'signup') => {
      if (typeof window === 'undefined') return;
      setAuthError(null);
      setIsLoading(true);

      const safeReturnTo = sanitizeSsoReturnTo(
        `${window.location.pathname}${window.location.search}`,
        window.location.origin
      );
      const authorizationParams = {
        redirect_uri: config.redirectUri,
        scope: 'openid profile email',
        ...(mode === 'signup' ? { screen_hint: 'signup' as const } : {}),
        ...(config.audience ? { audience: config.audience } : {}),
      };

      try {
        const client = await getOrCreateClient(config);
        writeSubdomainOptIn(portal, true);

        if (isIframePreview) {
          // Inside AI Studio / cross-origin iframe preview, redirect inside iframe is blocked by Auth0 X-Frame-Options
          await client.loginWithPopup({ authorizationParams });
          const authed = await client.isAuthenticated();
          if (authed) {
            const rawUser = await client.getUser();
            setUser(mapSdkUser(rawUser, portal));
          } else {
            writeSubdomainOptIn(portal, false);
            setUser(null);
          }
          setIsLoading(false);
          return;
        }

        await client.loginWithRedirect({
          appState: { returnTo: safeReturnTo },
          authorizationParams,
        });
      } catch (err) {
        writeSubdomainOptIn(portal, false);
        setIsLoading(false);
        const msg = err instanceof Error ? err.message : 'Gagal membuka halaman login Auth0.';
        setAuthError(msg);
      }
    },
    [config, getOrCreateClient, isIframePreview, portal]
  );

  const login = useCallback(() => startAuthFlow('login'), [startAuthFlow]);
  const signup = useCallback(() => startAuthFlow('signup'), [startAuthFlow]);

  const logout = useCallback(async () => {
    memoryTokenRef.current = null;
    writeSubdomainOptIn(portal, false);
    setUser(null);
    setAuthError(null);

    if (typeof window === 'undefined') return;
    try {
      const client = await getOrCreateClient(config);
      // Isolated subdomain logout: when inside iframe preview, avoid full-frame redirect trap
      if (isIframePreview) {
        await client.logout({ openUrl: false });
        return;
      }
      await client.logout({
        logoutParams: {
          returnTo: config.logoutReturnTo,
        },
      });
    } catch {
      // Local subdomain state already cleared
    }
  }, [config, getOrCreateClient, isIframePreview, portal]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!user) return null;
    const cached = memoryTokenRef.current;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.token;
    }
    try {
      const client = await getOrCreateClient(config);
      const token = await client.getTokenSilently({
        authorizationParams: {
          scope: 'openid profile email',
          ...(config.audience ? { audience: config.audience } : {}),
        },
      });
      if (token) {
        memoryTokenRef.current = {
          token,
          expiresAt: Date.now() + 2 * 60 * 1000,
        };
        return token;
      }
      return null;
    } catch {
      memoryTokenRef.current = null;
      return null;
    }
  }, [config, getOrCreateClient, user]);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers);
      const token = await getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(input, { ...init, headers });
    },
    [getAccessToken]
  );

  const value = useMemo<Auth0BridgeValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      authError,
      config,
      isIframePreview,
      login,
      signup,
      logout,
      getAccessToken,
      authFetch,
    }),
    [
      user,
      isLoading,
      authError,
      config,
      isIframePreview,
      login,
      signup,
      logout,
      getAccessToken,
      authFetch,
    ]
  );

  return <Auth0BridgeContext.Provider value={value}>{children}</Auth0BridgeContext.Provider>;
}

export function useAuth0Vz(): Auth0BridgeValue {
  const ctx = useContext(Auth0BridgeContext);
  if (!ctx) {
    throw new Error('useAuth0Vz must be used within Auth0VzProvider');
  }
  return ctx;
}
