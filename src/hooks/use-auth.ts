import {
  useAuth as realUseAuth,
  useUser as realUseUser,
} from "@usehercules/auth/react";

const MOCK_AUTH_FLAG = import.meta.env.VITE_DEV_MOCK_AUTH === "true";
const MOCK_DISABLED_KEY = "__dev_mock_auth_disabled";

function isMockActive(): boolean {
  if (!MOCK_AUTH_FLAG) return false;
  if (typeof sessionStorage === "undefined") return true;
  return sessionStorage.getItem(MOCK_DISABLED_KEY) !== "true";
}

function buildMockProfile() {
  const sub = import.meta.env.VITE_DEV_MOCK_SUB;
  const email = import.meta.env.VITE_DEV_MOCK_EMAIL;
  const name = import.meta.env.VITE_DEV_MOCK_NAME;
  if (!sub || !email) {
    throw new Error(
      "VITE_DEV_MOCK_AUTH is enabled but VITE_DEV_MOCK_SUB / VITE_DEV_MOCK_EMAIL are missing in .env",
    );
  }
  return { sub, name: name ?? email, email, picture: null };
}

const mockUser = MOCK_AUTH_FLAG
  ? {
      profile: buildMockProfile(),
      access_token: "dev-mock-token",
      expired: false,
    }
  : null;

async function disableMockAndReload() {
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(MOCK_DISABLED_KEY, "true");
  }
  if (typeof window !== "undefined") {
    window.location.reload();
  }
}

export function useAuth() {
  const real = realUseAuth();
  if (!isMockActive() || !mockUser) return real;
  return {
    ...real,
    isAuthenticated: true,
    isLoading: false,
    error: undefined,
    user: mockUser as unknown as typeof real.user,
    removeUser: disableMockAndReload,
    signinRedirect: async () => {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(MOCK_DISABLED_KEY);
      }
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    },
    signoutRedirect: disableMockAndReload,
  };
}

export function useUser() {
  const real = realUseUser();
  if (!isMockActive() || !mockUser) return real;
  // `useUser` from @usehercules/auth flattens profile fields onto the return
  // object (id/name/email/avatar) — not nested under `user`. Match that shape.
  return {
    ...real,
    id: mockUser.profile.sub,
    name: mockUser.profile.name,
    email: mockUser.profile.email,
    avatar: mockUser.profile.picture ?? undefined,
    isAuthenticated: true,
    isLoading: false,
    error: undefined,
  };
}
