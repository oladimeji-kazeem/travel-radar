import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { HelmetProvider } from "react-helmet-async";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import ArticlePage from "./pages/ArticlePage.tsx";
import CategoryPage from "./pages/CategoryPage.tsx";
import AdminDashboard from "./pages/admin/AdminDashboard.tsx";
import CMSDashboard from "./pages/cms/CMSDashboard.tsx";
import CMSAccessRequest from "./pages/cms/CMSAccessRequest.tsx";
import SearchPage from "./pages/SearchPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import Unauthorized from "./pages/Unauthorized.tsx";
import { InternalRoute } from "./components/InternalRoute.tsx";

const AuthRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/auth" state={{ from: location }} replace />;
  return children;
};

import Profile from "./pages/Profile.tsx";
import Careers from "./pages/Careers.tsx";
import HRDashboard from "./pages/hr/HRDashboard.tsx";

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

        await supabase.from('analytics_events').insert([{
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
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/article/:slug" element={<ArticlePage />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/profile" element={<InternalRoute><Profile /></InternalRoute>} />
              <Route path="/admin" element={<InternalRoute><AdminDashboard /></InternalRoute>} />
              <Route path="/cms" element={<AuthRoute><CMSDashboard /></AuthRoute>} />
              <Route path="/cms-request" element={<AuthRoute><CMSAccessRequest /></AuthRoute>} />
              <Route path="/hr" element={<InternalRoute><HRDashboard /></InternalRoute>} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
