import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { db } from "@/lib/db";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { HelmetProvider } from "react-helmet-async";
import Auth from "./pages/Auth.tsx";
import AdminDashboard from "./pages/admin/AdminDashboard.tsx";
import CMSDashboard from "./pages/cms/CMSDashboard.tsx";
import CMSAccessRequest from "./pages/cms/CMSAccessRequest.tsx";
import Profile from "./pages/Profile.tsx";
import HRDashboard from "./pages/hr/HRDashboard.tsx";
import Unauthorized from "./pages/Unauthorized.tsx";
import { InternalRoute } from "./components/InternalRoute.tsx";

const AuthRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/auth" state={{ from: location }} replace />;
  return children;
};

const queryClient = new QueryClient();

const AnalyticsTracker = () => {
  const location = useLocation();

  useEffect(() => {
    const trackView = async () => {
      try {
        let country = "Unknown";
        try {
          const res = await fetch("https://ipapi.co/json/");
          const data = await res.json();
          if (data.country_name) country = data.country_name;
        } catch (e) {
          // Fallback if adblocker or rate limit blocks the IP API
          country = "Unknown";
        }

        // Generate or get session ID
        let sessionId = sessionStorage.getItem('analytics_session_id');
        if (!sessionId) {
          sessionId = crypto.randomUUID();
          sessionStorage.setItem('analytics_session_id', sessionId);
        }

        await db.from('analytics_events').insert([{
          event_type: 'page_view',
          page_path: location.pathname,
          country: country,
          user_agent: navigator.userAgent,
          session_id: sessionId
        }]);
      } catch (e) {
        console.error("Analytics tracking failed", e);
      }
    };
    
    // Slight delay to avoid double firing on strict mode
    const timeout = setTimeout(trackView, 500);
    return () => clearTimeout(timeout);
  }, [location.pathname]);

  return null;
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AnalyticsTracker />
            <Routes>
              {/* Root redirects directly to CMS / Writer's Portal */}
              <Route path="/" element={<Navigate to="/cms" replace />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/cms" element={<AuthRoute><CMSDashboard /></AuthRoute>} />
              <Route path="/cms-request" element={<AuthRoute><CMSAccessRequest /></AuthRoute>} />
              <Route path="/profile" element={<AuthRoute><Profile /></AuthRoute>} />
              <Route path="/admin" element={<InternalRoute><AdminDashboard /></InternalRoute>} />
              <Route path="/hr" element={<InternalRoute><HRDashboard /></InternalRoute>} />
              <Route path="/unauthorized" element={<Unauthorized />} />

              {/* Stripped public routes - permanently redirect to internal CMS to avoid SEO collision */}
              <Route path="/article/*" element={<Navigate to="/cms" replace />} />
              <Route path="/category/*" element={<Navigate to="/cms" replace />} />
              <Route path="/search" element={<Navigate to="/cms" replace />} />
              <Route path="/careers" element={<Navigate to="/cms" replace />} />

              {/* Catch-all redirects to CMS */}
              <Route path="*" element={<Navigate to="/cms" replace />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
