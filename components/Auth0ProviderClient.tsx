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
import {
  buildVzAuthorizeUrl,
  buildVzLogoutUrl,
  DEFAULT_MYACCOUNT_URL,
  DEFAULT_VZ_ACCOUNTS_DOMAIN,
  DEFAULT_VZ_ACCOUNTS_ISSUER,
  DEFAULT_VZ_OIDC_CLIENT_ID,
  derivePkceChallengeS256,
  generateOidcRandomToken,
  generatePkceVerifier,
  getPkceStateStorageKey,
  getSubdomainSessionOptInKey,
  resolveVzOidcRuntimeConfig,
  sanitizeSsoReturnTo,
  VZ_CLIENT_HEADER_VALUE,
  type TokenVerificationMethod,
  type VzAuthUser,
  type VzOidcRuntimeConfig,
} from '@/lib/vzAccountsAuth';
import type { PortalService } from '@/lib/types';

export interface ServerSessionVerificationState {
  verified: boolean;
  verificationMethod: TokenVerificationMethod | null;
  checkedAt: number | null;
  expiresAt: number | null;
}

interface PendingPkceTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  redirectUri: string;
  returnTo: string;
  createdAt: number;
}

interface VzAccountBridgeValue {
  user: VzAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  config: VzOidcRuntimeConfig;
  isIframePreview: boolean;
  sessionSecurity: ServerSessionVerificationState;
  login: () => Promise<void>;
  signup: () => Promise<void>;
  logout: (options?: { localSubdomainOnly?: boolean }) => Promise<void>;
  verifyServerSession: () => Promise<boolean>;
  getAccessToken: () => Promise<string | null>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const VzAccountBridgeContext = createContext<VzAccountBridgeValue | null>(null);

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

function readPendingPkce(portal: PortalService): PendingPkceTransaction | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(getPkceStateStorageKey(portal));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingPkceTransaction>;
    if (
      typeof parsed.state === 'string' &&
      typeof parsed.codeVerifier === 'string' &&
      typeof parsed.redirectUri === 'string' &&
      typeof parsed.createdAt === 'number' &&
      Date.now() - parsed.createdAt < 15 * 60 * 1000
    ) {
      return {
        state: parsed.state,
        nonce: typeof parsed.nonce === 'string' ? parsed.nonce : '',
        codeVerifier: parsed.codeVerifier,
        redirectUri: parsed.redirectUri,
        returnTo: typeof parsed.returnTo === 'string' ? parsed.returnTo : '/',
        createdAt: parsed.createdAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writePendingPkce(portal: PortalService, tx: PendingPkceTransaction | null): void {
  if (typeof window === 'undefined') return;
  try {
    const key = getPkceStateStorageKey(portal);
    if (tx) {
      window.sessionStorage.setItem(key, JSON.stringify(tx));
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore storage restrictions
  }
}

function getInitialConfig(portal: PortalService): VzOidcRuntimeConfig {
  const serviceDomain = portal === 'health' ? 'health.vz.gay' : 'fit.vz.gay';
  const issuer = (process.env.NEXT_PUBLIC_VZ_ACCOUNTS_ISSUER || DEFAULT_VZ_ACCOUNTS_ISSUER).trim();
  return {
    portal,
    serviceDomain,
    appName: portal === 'health' ? 'VZ Health' : 'VZ Fit',
    issuer,
    domain: DEFAULT_VZ_ACCOUNTS_DOMAIN,
    clientId: (process.env.NEXT_PUBLIC_VZ_OIDC_CLIENT_ID || DEFAULT_VZ_OIDC_CLIENT_ID).trim(),
    myAccountUrl: (process.env.NEXT_PUBLIC_MYACCOUNT_URL || DEFAULT_MYACCOUNT_URL).trim(),
    redirectUri: `https://${serviceDomain}/auth/callback`,
    logoutReturnTo: `https://${serviceDomain}`,
    isPreviewHost: false,
  };
}

const INITIAL_SECURITY_STATE: ServerSessionVerificationState = {
  verified: false,
  verificationMethod: null,
  checkedAt: null,
  expiresAt: null,
};

interface Auth0VzProviderProps {
  portal: PortalService;
  children: ReactNode;
}

/**
 * Native Akun VZ (accounts.vz.gay) OIDC Authorization Code + PKCE (S256) Provider.
 * Access tokens and ID tokens remain strictly in volatile JS memory (never written to localStorage).
 */
export function Auth0VzProvider({ portal, children }: Auth0VzProviderProps) {
  const [config, setConfig] = useState<VzOidcRuntimeConfig>(() => getInitialConfig(portal));
  const [isIframePreview, setIsIframePreview] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<VzAuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sessionSecurity, setSessionSecurity] =
    useState<ServerSessionVerificationState>(INITIAL_SECURITY_STATE);

  // Tokens remain strictly in volatile JS memory (never localStorage/sessionStorage)
  const memoryTokenRef = useRef<{
    accessToken: string;
    idToken: string | null;
    expiresAt: number;
  } | null>(null);

  const verifyTokenAgainstServer = useCallback(async (token: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/session', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Requested-With': VZ_CLIENT_HEADER_VALUE,
        },
        cache: 'no-store',
      });
      if (!res.ok) {
        setSessionSecurity(INITIAL_SECURITY_STATE);
        return false;
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        verificationMethod?: TokenVerificationMethod;
        expiresAt?: number;
      };
      if (data.authenticated) {
        setSessionSecurity({
          verified: true,
          verificationMethod: data.verificationMethod ?? 'jwks_es256',
          checkedAt: Date.now(),
          expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : null,
        });
        return true;
      }
      setSessionSecurity(INITIAL_SECURITY_STATE);
      return false;
    } catch {
      setSessionSecurity(INITIAL_SECURITY_STATE);
      return false;
    }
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

    const runtimeCfg = resolveVzOidcRuntimeConfig(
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
    const code = params.get('code');
    const state = params.get('state');
    const hasCallbackCode = Boolean(code && state);

    if (hasCallbackError) {
      const errCode = params.get('error') || 'auth_error';
      const errDesc = params.get('error_description') || '';
      const cleanUrl = sanitizeSsoReturnTo(
        `${window.location.pathname}${window.location.search}`,
        window.location.origin
      );
      window.history.replaceState({}, document.title, cleanUrl);
      writePendingPkce(portal, null);
      queueMicrotask(() => {
        if (!active) return;
        setAuthError(errDesc ? `${errCode}: ${errDesc}` : errCode);
        setUser(null);
        setSessionSecurity(INITIAL_SECURITY_STATE);
        setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    if (!hasCallbackCode) {
      // Strict 2-subdomain isolation and memory-only token policy:
      // never perform silent cross-subdomain login on mount.
      return () => {
        active = false;
      };
    }

    const pending = readPendingPkce(portal);
    writePendingPkce(portal, null);

    if (!pending || pending.state !== state) {
      const cleanUrl = sanitizeSsoReturnTo('/', window.location.origin);
      window.history.replaceState({}, document.title, cleanUrl);
      queueMicrotask(() => {
        if (!active) return;
        setAuthError('Status autentikasi Akun VZ tidak valid atau sudah kedaluwarsa. Silakan masuk ulang.');
        setUser(null);
        setSessionSecurity(INITIAL_SECURITY_STATE);
        setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    queueMicrotask(() => {
      if (active) setIsLoading(true);
    });

    (async () => {
      try {
        const res = await fetch('/api/auth/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': VZ_CLIENT_HEADER_VALUE,
          },
          body: JSON.stringify({
            code,
            codeVerifier: pending.codeVerifier,
            redirectUri: pending.redirectUri,
            clientId: runtimeCfg.clientId,
            portal,
          }),
          cache: 'no-store',
        });

        const payload = (await res.json()) as {
          ok?: boolean;
          error?: string;
          accessToken?: string;
          idToken?: string | null;
          expiresIn?: number;
          user?: VzAuthUser;
        };

        if (!active) return;

        if (!res.ok || !payload.ok || !payload.accessToken || !payload.user) {
          memoryTokenRef.current = null;
          writeSubdomainOptIn(portal, false);
          setUser(null);
          setSessionSecurity(INITIAL_SECURITY_STATE);
          setAuthError(payload.error || 'Gagal menyelesaikan autentikasi Akun VZ.');
          return;
        }

        const expiresMs =
          Date.now() + Math.max(60, Number(payload.expiresIn || 3600)) * 1000;

        memoryTokenRef.current = {
          accessToken: payload.accessToken,
          idToken: payload.idToken ?? null,
          expiresAt: expiresMs,
        };

        writeSubdomainOptIn(portal, true);
        setUser(payload.user);
        setAuthError(null);

        const safeReturnTo = sanitizeSsoReturnTo(pending.returnTo, window.location.origin);
        window.history.replaceState({}, document.title, safeReturnTo);

        await verifyTokenAgainstServer(payload.accessToken);
      } catch (err) {
        if (!active) return;
        memoryTokenRef.current = null;
        writeSubdomainOptIn(portal, false);
        setUser(null);
        setSessionSecurity(INITIAL_SECURITY_STATE);
        setAuthError(
          err instanceof Error ? err.message : 'Gagal menyelesaikan autentikasi Akun VZ.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [portal, verifyTokenAgainstServer]);

  const startAuthFlow = useCallback(
    async (mode: 'login' | 'signup') => {
      if (typeof window === 'undefined') return;
      setAuthError(null);
      setIsLoading(true);

      try {
        const codeVerifier = generatePkceVerifier(48);
        const codeChallenge = await derivePkceChallengeS256(codeVerifier);
        const state = generateOidcRandomToken(24);
        const nonce = generateOidcRandomToken(24);
        const safeReturnTo = sanitizeSsoReturnTo(
          `${window.location.pathname}${window.location.search}`,
          window.location.origin
        );

        writePendingPkce(portal, {
          state,
          nonce,
          codeVerifier,
          redirectUri: config.redirectUri,
          returnTo: safeReturnTo,
          createdAt: Date.now(),
        });
        writeSubdomainOptIn(portal, true);

        const authorizeUrl = buildVzAuthorizeUrl({
          issuer: config.issuer,
          clientId: config.clientId,
          redirectUri: config.redirectUri,
          state,
          nonce,
          codeChallenge,
          scope: 'openid profile email',
          screenHint: mode === 'signup' ? 'signup' : 'login',
        });

        window.location.assign(authorizeUrl);
      } catch (err) {
        writePendingPkce(portal, null);
        writeSubdomainOptIn(portal, false);
        setIsLoading(false);
        setAuthError(
          err instanceof Error ? err.message : 'Gagal membuka halaman masuk Akun VZ.'
        );
      }
    },
    [config.clientId, config.issuer, config.redirectUri, portal]
  );

  const login = useCallback(() => startAuthFlow('login'), [startAuthFlow]);
  const signup = useCallback(() => startAuthFlow('signup'), [startAuthFlow]);

  const logout = useCallback(
    async (options?: { localSubdomainOnly?: boolean }) => {
      const existingToken = memoryTokenRef.current?.accessToken ?? null;
      const existingIdToken = memoryTokenRef.current?.idToken ?? null;
      memoryTokenRef.current = null;
      writePendingPkce(portal, null);
      writeSubdomainOptIn(portal, false);
      setUser(null);
      setAuthError(null);
      setSessionSecurity(INITIAL_SECURITY_STATE);

      if (typeof window === 'undefined') return;

      if (existingToken) {
        try {
          await fetch('/api/auth/session', {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${existingToken}`,
              'X-Requested-With': VZ_CLIENT_HEADER_VALUE,
            },
          });
        } catch {
          // ignore network errors during logout purge
        }
      }

      if (options?.localSubdomainOnly || isIframePreview) {
        return;
      }

      const logoutUrl = buildVzLogoutUrl({
        issuer: config.issuer,
        clientId: config.clientId,
        postLogoutRedirectUri: config.logoutReturnTo,
        idTokenHint: existingIdToken,
      });
      window.location.assign(logoutUrl);
    },
    [config.clientId, config.issuer, config.logoutReturnTo, isIframePreview, portal]
  );

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!user) return null;
    const cached = memoryTokenRef.current;
    if (cached && cached.expiresAt > Date.now() + 10_000) {
      return cached.accessToken;
    }
    return null;
  }, [user]);

  const verifyServerSession = useCallback(async (): Promise<boolean> => {
    const token = await getAccessToken();
    if (!token) {
      setSessionSecurity(INITIAL_SECURITY_STATE);
      return false;
    }
    return verifyTokenAgainstServer(token);
  }, [getAccessToken, verifyTokenAgainstServer]);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers);
      headers.set('X-Requested-With', VZ_CLIENT_HEADER_VALUE);
      const token = await getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(input, { ...init, headers });
    },
    [getAccessToken]
  );

  const value = useMemo<VzAccountBridgeValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      authError,
      config,
      isIframePreview,
      sessionSecurity,
      login,
      signup,
      logout,
      verifyServerSession,
      getAccessToken,
      authFetch,
    }),
    [
      user,
      isLoading,
      authError,
      config,
      isIframePreview,
      sessionSecurity,
      login,
      signup,
      logout,
      verifyServerSession,
      getAccessToken,
      authFetch,
    ]
  );

  return <VzAccountBridgeContext.Provider value={value}>{children}</VzAccountBridgeContext.Provider>;
}

export function useAuth0Vz(): VzAccountBridgeValue {
  const ctx = useContext(VzAccountBridgeContext);
  if (!ctx) {
    throw new Error('useAuth0Vz must be used within Auth0VzProvider');
  }
  return ctx;
}

export const VzAccountProvider = Auth0VzProvider;
export const useVzAccount = useAuth0Vz;
