import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Organization, OrganizationType, Profile } from "@/lib/types";
import { isDemoMode } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/utils";
import { uuid } from "@/lib/ids";
import { DEMO_IDS } from "@/data/seed";

export interface AuthUser {
  id: string;
  email: string;
}

export interface OnboardingInput {
  full_name: string;
  organization_name: string;
  organization_type: OrganizationType;
  avatar_url?: string | null;
}

interface AuthValue {
  user: AuthUser | null;
  profile: Profile | null;
  organization: Organization | null;
  loading: boolean;
  isDemo: boolean;
  needsOnboarding: boolean;
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  completeOnboarding: (input: OnboardingInput) => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, "full_name" | "avatar_url">>) => Promise<void>;
  updateOrganization: (
    patch: Partial<Pick<Organization, "name" | "organization_type" | "logo_url">>
  ) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

// ---------------------------------------------------------------------------
// Demo auth (localStorage). Clearly local — no network, no real backend.
// ---------------------------------------------------------------------------

const AUTH_KEY = "haziri.auth.v1";

interface DemoAccount {
  id: string;
  email: string;
  password_hash: string;
  profile: Profile;
  organization: Organization | null;
}

interface DemoAuthDB {
  accounts: DemoAccount[];
  session_id: string | null;
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function defaultDemoDB(): DemoAuthDB {
  const createdAt = new Date().toISOString();
  const demoAccount: DemoAccount = {
    id: DEMO_IDS.userId,
    email: "demo@haziri.app",
    // SHA-256 of "haziri123"
    password_hash:
      "2ba54f20ffeb7639ac41a2aad54f9fc37822b675127de78e1b86ff173f3644a2",
    profile: {
      id: DEMO_IDS.userId,
      full_name: "Ayesha Khan",
      avatar_url: null,
      created_at: createdAt,
    },
    organization: {
      id: DEMO_IDS.orgId,
      name: "EventHub Pakistan",
      slug: "eventhub-pakistan",
      organization_type: "Community",
      logo_url: null,
      owner_id: DEMO_IDS.userId,
      created_at: createdAt,
    },
  };
  return { accounts: [demoAccount], session_id: null };
}

function loadDemoDB(): DemoAuthDB {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoAuthDB;
      if (parsed && Array.isArray(parsed.accounts)) {
        // make sure the built-in demo account always exists
        if (!parsed.accounts.some((a) => a.id === DEMO_IDS.userId)) {
          parsed.accounts.unshift(defaultDemoDB().accounts[0]);
        }
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  const db = defaultDemoDB();
  localStorage.setItem(AUTH_KEY, JSON.stringify(db));
  return db;
}

function saveDemoDB(db: DemoAuthDB) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(db));
}

// ---------------------------------------------------------------------------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Supabase: hydrate profile + organization for a signed-in user --------
  const hydrateSupabase = useCallback(async (authUser: AuthUser) => {
    if (!supabase) return;
    const { data: prof } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();
    const { data: org } = await supabase
      .from("organizations")
      .select("*")
      .eq("owner_id", authUser.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    setProfile(
      prof
        ? (prof as Profile)
        : { id: authUser.id, full_name: "", avatar_url: null, created_at: new Date().toISOString() }
    );
    setOrganization((org as Organization) ?? null);
  }, []);

  // --- init -----------------------------------------------------------------
  useEffect(() => {
    let active = true;
    (async () => {
      if (isDemoMode) {
        const db = loadDemoDB();
        const acc = db.accounts.find((a) => a.id === db.session_id) ?? null;
        if (acc && active) {
          setUser({ id: acc.id, email: acc.email });
          setProfile(acc.profile);
          setOrganization(acc.organization);
        }
        if (active) setLoading(false);
        return;
      }
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (session?.user && active) {
        const au = { id: session.user.id, email: session.user.email ?? "" };
        setUser(au);
        await hydrateSupabase(au);
      }
      if (active) setLoading(false);

      supabase.auth.onAuthStateChange(async (_event, s) => {
        if (s?.user) {
          const au = { id: s.user.id, email: s.user.email ?? "" };
          setUser(au);
          await hydrateSupabase(au);
        } else {
          setUser(null);
          setProfile(null);
          setOrganization(null);
        }
      });
    })();
    return () => {
      active = false;
    };
  }, [hydrateSupabase]);

  // --- actions --------------------------------------------------------------

  const signUp = useCallback(async (email: string, password: string) => {
    const e = email.trim().toLowerCase();
    if (isDemoMode) {
      const db = loadDemoDB();
      if (db.accounts.some((a) => a.email.toLowerCase() === e)) {
        throw new Error("An account with this email already exists.");
      }
      const id = uuid();
      const acc: DemoAccount = {
        id,
        email: e,
        password_hash: await sha256(password),
        profile: { id, full_name: "", avatar_url: null, created_at: new Date().toISOString() },
        organization: null,
      };
      db.accounts.push(acc);
      db.session_id = id;
      saveDemoDB(db);
      setUser({ id, email: e });
      setProfile(acc.profile);
      setOrganization(null);
      return { needsEmailConfirmation: false };
    }
    if (!supabase) throw new Error("Auth is not configured.");
    const { data, error } = await supabase.auth.signUp({
      email: e,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/onboarding`,
      },
    });
    if (error) throw error;
    return { needsEmailConfirmation: !data.session };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const e = email.trim().toLowerCase();
    if (isDemoMode) {
      const db = loadDemoDB();
      const acc = db.accounts.find((a) => a.email.toLowerCase() === e);
      if (!acc) throw new Error("No account found with this email.");
      const hash = await sha256(password);
      if (hash !== acc.password_hash) throw new Error("Incorrect password.");
      db.session_id = acc.id;
      saveDemoDB(db);
      setUser({ id: acc.id, email: acc.email });
      setProfile(acc.profile);
      setOrganization(acc.organization);
      return;
    }
    if (!supabase) throw new Error("Auth is not configured.");
    const { error } = await supabase.auth.signInWithPassword({ email: e, password });
    if (error) throw error;
  }, []);

  const signInDemo = useCallback(async () => {
    const db = loadDemoDB();
    const acc = db.accounts.find((a) => a.id === DEMO_IDS.userId)!;
    db.session_id = acc.id;
    saveDemoDB(db);
    setUser({ id: acc.id, email: acc.email });
    setProfile(acc.profile);
    setOrganization(acc.organization);
  }, []);

  const signOut = useCallback(async () => {
    if (isDemoMode) {
      const db = loadDemoDB();
      db.session_id = null;
      saveDemoDB(db);
    } else if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setOrganization(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (isDemoMode) {
      // No email backend in demo mode; surface a friendly confirmation instead.
      return;
    }
    if (!supabase) throw new Error("Auth is not configured.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/signin`,
    });
    if (error) throw error;
  }, []);

  const completeOnboarding = useCallback(
    async (input: OnboardingInput) => {
      if (!user) throw new Error("Not signed in.");
      if (isDemoMode) {
        const db = loadDemoDB();
        const acc = db.accounts.find((a) => a.id === user.id);
        if (!acc) throw new Error("Account not found.");
        acc.profile = {
          ...acc.profile,
          full_name: input.full_name.trim(),
          avatar_url: input.avatar_url ?? null,
        };
        acc.organization = {
          id: acc.organization?.id ?? uuid(),
          name: input.organization_name.trim(),
          slug: slugify(input.organization_name) || "organization",
          organization_type: input.organization_type,
          logo_url: null,
          owner_id: user.id,
          created_at: acc.organization?.created_at ?? new Date().toISOString(),
        };
        saveDemoDB(db);
        setProfile(acc.profile);
        setOrganization(acc.organization);
        return;
      }
      if (!supabase) throw new Error("Auth is not configured.");
      const { error } = await supabase.rpc("complete_org_setup", {
        p_full_name: input.full_name.trim(),
        p_org_name: input.organization_name.trim(),
        p_org_type: input.organization_type,
      });
      if (error) throw error;
      await hydrateSupabase(user);
    },
    [user, hydrateSupabase]
  );

  const updateProfile = useCallback(
    async (patch: Partial<Pick<Profile, "full_name" | "avatar_url">>) => {
      if (!user) return;
      if (isDemoMode) {
        const db = loadDemoDB();
        const acc = db.accounts.find((a) => a.id === user.id);
        if (acc) {
          acc.profile = { ...acc.profile, ...patch };
          saveDemoDB(db);
          setProfile(acc.profile);
        }
        return;
      }
      if (!supabase) return;
      await supabase.from("profiles").update(patch).eq("id", user.id);
      setProfile((p) => (p ? { ...p, ...patch } : p));
    },
    [user]
  );

  const updateOrganization = useCallback(
    async (
      patch: Partial<Pick<Organization, "name" | "organization_type" | "logo_url">>
    ) => {
      if (!organization) return;
      if (isDemoMode) {
        const db = loadDemoDB();
        const acc = db.accounts.find((a) => a.id === user?.id);
        if (acc && acc.organization) {
          acc.organization = { ...acc.organization, ...patch };
          saveDemoDB(db);
          setOrganization(acc.organization);
        }
        return;
      }
      if (!supabase) return;
      await supabase.from("organizations").update(patch).eq("id", organization.id);
      setOrganization((o) => (o ? { ...o, ...patch } : o));
    },
    [organization, user]
  );

  const needsOnboarding = Boolean(
    user && (!organization || !profile?.full_name)
  );

  const value = useMemo<AuthValue>(
    () => ({
      user,
      profile,
      organization,
      loading,
      isDemo: isDemoMode,
      needsOnboarding,
      signUp,
      signIn,
      signInDemo,
      signOut,
      resetPassword,
      completeOnboarding,
      updateProfile,
      updateOrganization,
    }),
    [
      user,
      profile,
      organization,
      loading,
      needsOnboarding,
      signUp,
      signIn,
      signInDemo,
      signOut,
      resetPassword,
      completeOnboarding,
      updateProfile,
      updateOrganization,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
