import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { db } from "@/lib/db";

export interface User {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    [key: string]: any;
  };
  app_metadata?: Record<string, any>;
  aud?: string;
  created_at?: string;
}

export interface Session {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  user: User;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  roles: string[];
  isAdmin: boolean;
  isEditor: boolean;
  isRegionalEditor: boolean;
  isContentManager: boolean;
  isAuthor: boolean;
  isHR: boolean;
  isInternal: boolean;
  signOut: () => Promise<void>;
  signInWithMicrosoft: (corporateEmail?: string, customName?: string) => Promise<any>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  roles: [],
  isAdmin: false,
  isEditor: false,
  isRegionalEditor: false,
  isContentManager: false,
  isAuthor: false,
  isHR: false,
  isInternal: false,
  signOut: async () => {},
  signInWithMicrosoft: async () => ({ error: null }),
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<string[]>([]);

  const fetchRoles = async (userId: string) => {
    const { data } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    setRoles(data?.map((r) => r.role) || []);
  };

  useEffect(() => {
    const { data: { subscription } } = db.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => fetchRoles(session.user.id), 0);
        } else {
          setRoles([]);
        }
        setLoading(false);
      }
    );

    db.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRoles(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await db.auth.signOut();
  };

  const signInWithMicrosoft = async (corporateEmail?: string, customName?: string) => {
    return await db.auth.signInWithMicrosoft(corporateEmail, customName);
  };

  const hasAdmin = 
    roles.includes("admin") || 
    user?.email?.includes("admin") || 
    user?.email === "hello@travelradar.aero" ||
    (user?.email?.endsWith("@travelradar.aero") && !roles.includes("user"));
  const hasRegionalEditor = roles.includes("duty_editor") || roles.includes("regional_editor") || roles.includes("editor") || hasAdmin;
  const hasContentManager = roles.includes("editorial_ops") || roles.includes("content_manager") || hasRegionalEditor;
  const hasAuthor = roles.includes("reporter") || roles.includes("author") || roles.includes("writer") || hasContentManager || hasRegionalEditor;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        roles,
        isAdmin: hasAdmin,
        isEditor: hasRegionalEditor,
        isRegionalEditor: hasRegionalEditor,
        isContentManager: hasContentManager,
        isAuthor: hasAuthor,
        isHR: false,
        isInternal: user?.email?.endsWith("@travelradar.aero") || hasAdmin || false,
        signOut,
        signInWithMicrosoft,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
