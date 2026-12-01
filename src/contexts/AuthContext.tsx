import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "../lib/supabase";
import type { User } from "@supabase/supabase-js";

/* =========================================================
   TIPOS
========================================================= */

export type UserRole = "admin" | "editor" | "promoter";

export interface AuthProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  phone: string | null;
  active: boolean;
}

export type Permission =
  | "leads:view"
  | "leads:view:own"
  | "leads:edit"
  | "leads:delete"
  | "clients:view"
  | "clients:view:own"
  | "clients:edit"
  | "clients:delete"
  | "processes:view"
  | "processes:view:own"
  | "processes:edit"
  | "commissions:view"
  | "commissions:view:own"
  | "commissions:edit"
  | "analytics:view"
  | "analytics:view:own"
  | "cases:view"
  | "cases:edit"
  | "studies:view"
  | "studies:edit"
  | "banks:view"
  | "banks:edit"
  | "settings:view"
  | "settings:edit"
  | "users:manage";

interface AuthContextType {
  user: User | null;
  profile: AuthProfile | null;
  loading: boolean;
  error: string | null;
  hasRole: (roles: UserRole[]) => boolean;
  can: (action: Permission) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    metadata?: { full_name?: string; role?: UserRole }
  ) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

/* =========================================================
   PERMISSÕES POR ROLE
========================================================= */

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    "leads:view",
    "leads:edit",
    "leads:delete",
    "clients:view",
    "clients:edit",
    "clients:delete",
    "processes:view",
    "processes:edit",
    "commissions:view",
    "commissions:edit",
    "analytics:view",
    "cases:view",
    "cases:edit",
    "studies:view",
    "studies:edit",
    "banks:view",
    "banks:edit",
    "settings:view",
    "settings:edit",
    "users:manage",
  ],

  promoter: [
    "leads:view",
    "leads:view:own",
    "leads:edit",
    "clients:view",
    "clients:view:own",
    "clients:edit",
    "processes:view",
    "processes:view:own",
    "processes:edit",
    "commissions:view",
    "commissions:view:own",
    "analytics:view",
    "analytics:view:own",
    "cases:view",
    "studies:view",
    "banks:view",
  ],

  editor: [
    "analytics:view",
    "cases:view",
    "cases:edit",
    "studies:view",
    "studies:edit",
    "leads:view",
    "banks:view",
  ],
};

/* =========================================================
   CONSTANTES
========================================================= */

const VALID_ROLES: UserRole[] = ["admin", "editor", "promoter"];

function isValidRole(role: unknown): role is UserRole {
  return typeof role === "string" && VALID_ROLES.includes(role as UserRole);
}

/* =========================================================
   FETCH PROFILE
========================================================= */

async function fetchProfile(userId: string): Promise<AuthProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, phone, active")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("[Auth] Erro ao buscar perfil:", error);
    return null;
  }

  if (!data) {
    console.warn("[Auth] Perfil não encontrado para user:", userId);
    return null;
  }

  if (!data.active) {
    console.warn("[Auth] Perfil inactivo:", userId);
    return null;
  }

  if (!isValidRole(data.role)) {
    console.error("[Auth] Role inválido:", data.role);
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role,
    phone: data.phone,
    active: data.active,
  };
}

/* =========================================================
   CONTEXT
========================================================= */

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/* =========================================================
   PROVIDER
========================================================= */

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  // id do utilizador cujo perfil já foi carregado (evita redirecionar antes de o perfil chegar)
  const [profileFor, setProfileFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /* -------------------------------------------------------
     SESSÃO
  ------------------------------------------------------- */

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!mounted) return;
      if (error) console.error("[Auth] Erro ao obter sessão:", error);
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /* -------------------------------------------------------
     PERFIL
  ------------------------------------------------------- */

  useEffect(() => {
    let mounted = true;

    if (!user) {
      setProfile(null);
      return;
    }

    const uid = user.id;
    fetchProfile(uid)
      .then((p) => {
        if (mounted) setProfile(p);
      })
      .finally(() => {
        if (mounted) setProfileFor(uid);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const p = await fetchProfile(user.id);
    setProfile(p);
  }, [user]);

  /* -------------------------------------------------------
     VERIFICAÇÕES
  ------------------------------------------------------- */

  const hasRole = useCallback(
    (roles: UserRole[]) => {
      if (!profile) return false;
      return roles.includes(profile.role);
    },
    [profile]
  );

  const can = useCallback(
    (action: Permission) => {
      if (!profile) return false;
      return ROLE_PERMISSIONS[profile.role].includes(action);
    },
    [profile]
  );

  /* -------------------------------------------------------
     AÇÕES
  ------------------------------------------------------- */

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);

    const { data, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (signInError) {
      setError(signInError.message);
      throw signInError;
    }

    // Valida que existe profile activo com role válido
    const p = await fetchProfile(data.user.id);

    if (!p) {
      await supabase.auth.signOut();
      const msg =
        "A sua conta não tem acesso configurado. Contacte o administrador.";
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      metadata?: { full_name?: string; role?: UserRole }
    ) => {
      setError(null);

      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          // O role é definido pela base de dados (promoter inactivo) e só um
          // admin o pode alterar. Não enviar role a partir do cliente.
          data: {
            full_name: metadata?.full_name ?? null,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        throw signUpError;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setError(error.message);
      throw error;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/login`,
    });
    if (error) {
      setError(error.message);
      throw error;
    }
  }, []);

  /* -------------------------------------------------------
     VALOR
  ------------------------------------------------------- */

  const loading = authLoading || (!!user && profileFor !== user.id);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      profile,
      loading,
      error,
      hasRole,
      can,
      signIn,
      signUp,
      signOut,
      resetPassword,
      refreshProfile,
    }),
    [
      user,
      profile,
      loading,
      error,
      hasRole,
      can,
      signIn,
      signUp,
      signOut,
      resetPassword,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* =========================================================
   HOOK
========================================================= */

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de <AuthProvider>.");
  }
  return context;
}

export function usePermission(action: Permission) {
  const { can } = useAuth();
  return can(action);
}