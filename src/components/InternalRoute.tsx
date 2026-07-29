import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export const InternalRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading, isInternal } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" />;
  }

  if (!isInternal) {
    return <Navigate to="/unauthorized" />;
  }

  return children;
};
