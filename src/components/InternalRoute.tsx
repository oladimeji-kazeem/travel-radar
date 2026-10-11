import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export const InternalRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading, isInternal } = useAuth();

  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!isInternal) {
    return <Navigate to="/unauthorized" />;
  }

  return children;
};
