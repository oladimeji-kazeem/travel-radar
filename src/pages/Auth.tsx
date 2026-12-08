import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/db";
import { toast } from "sonner";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import logo from "@/assets/logo.png";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck, Mail, KeyRound, Loader2, ArrowLeft, ArrowRight, AlertCircle } from "lucide-react";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Microsoft SSO states
  const [ssoModalOpen, setSsoModalOpen] = useState(false);
  const [ssoStep, setSsoStep] = useState<"email" | "code">("email");
  const [ssoEmail, setSsoEmail] = useState("");
  const [ssoCode, setSsoCode] = useState("");
  const [ssoSendingCode, setSsoSendingCode] = useState(false);
  const [ssoVerifying, setSsoVerifying] = useState(false);
  const [ssoError, setSsoError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const from = location.state?.from?.pathname === "/" ? "/cms" : (location.state?.from?.pathname || "/cms");

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  // Handle incoming OAuth 2.0 authorization code from Microsoft
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (code) {
      const exchangeCode = async () => {
        setLoading(true);
        try {
          const redirectUri = window.location.origin + "/auth";
          const { error } = await (db.auth as any).exchangeMicrosoftCode(code, redirectUri);
          if (error) throw error;
          toast.success("Authenticated via Microsoft Entra ID!");
          navigate(from, { replace: true });
        } catch (err: any) {
          toast.error("Microsoft SSO Error: " + err.message);
        } finally {
          setLoading(false);
        }
      };
      exchangeCode();
    }
  }, [location.search, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
        navigate(from, { replace: true });
      } else {
        const { error } = await db.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        toast.success("Account created successfully!");
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInitiateSSO = async () => {
    setLoading(true);
    setSsoError("");
    try {
      const config = await (db.auth as any).getSsoConfig();
      if (config?.hasAzureConfig && config?.clientId) {
        // Real Microsoft Entra ID OAuth 2.0 redirect
        const state = Math.random().toString(36).substring(2, 15);
        sessionStorage.setItem("ms_oauth_state", state);
        const redirectUri = encodeURIComponent(window.location.origin + "/auth");
        const tenant = config.tenantId || "common";
        const authUrl = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize?client_id=${config.clientId}&response_type=code&redirect_uri=${redirectUri}&response_mode=query&scope=openid%20profile%20email%20User.Read&state=${state}&prompt=select_account`;
        window.location.href = authUrl;
        return;
      }

      // If Azure AD is not yet configured, use secure Office 365 OTP Mailbox Verification
      setSsoStep("email");
      setSsoCode("");
      setSsoModalOpen(true);
    } catch (err: any) {
      toast.error("Could not initialize SSO: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendSsoCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanEmail = ssoEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setSsoError("Please enter a valid corporate email address.");
      return;
    }

    const isAllowed = cleanEmail.endsWith("@travelradar.aero") || cleanEmail.endsWith("@radardesk.travelradar.aero") || cleanEmail === "hello@travelradar.aero" || cleanEmail === "admin@travelradar.aero" || cleanEmail === "radardesk@travelradar.aero";
    if (!isAllowed) {
      setSsoError("Access restricted: Microsoft 365 SSO requires an authorized @travelradar.aero corporate account.");
      return;
    }

    setSsoSendingCode(true);
    setSsoError("");
    try {
      const res = await (db.auth as any).sendSsoOtp(cleanEmail);
      if (!res.success) throw new Error(res.error || "Failed to dispatch verification code");
      toast.success(`Verification code dispatched to ${cleanEmail}. Please check your Office 365 inbox.`);
      setSsoStep("code");
    } catch (err: any) {
      setSsoError(err.message || "Failed to send code via Office 365 SMTP");
    } finally {
      setSsoSendingCode(false);
    }
  };

  const handleVerifySsoCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = ssoCode.trim();
    if (cleanCode.length !== 6) {
      setSsoError("Please enter the complete 6-digit verification code.");
      return;
    }

    setSsoVerifying(true);
    setSsoError("");
    try {
      const { data, error } = await (db.auth as any).verifySsoOtp(ssoEmail, cleanCode);
      if (error) throw error;
      if (!data?.user) throw new Error("Verification failed");

      toast.success(`Microsoft 365 Verified! Welcome back, ${data.user.email}`);
      setSsoModalOpen(false);
      navigate(from, { replace: true });
    } catch (err: any) {
      setSsoError(err.message || "Invalid or expired verification code");
    } finally {
      setSsoVerifying(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-16 flex-1 flex items-center justify-center">
        <div className="w-full max-w-md bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] p-8 shadow-lg">
          <div className="flex flex-col items-center mb-6">
            <img src={logo} alt="RadarDesk" className="w-12 h-12 mb-4" />
            <h1 className="font-heading font-extrabold text-2xl text-foreground">
              {isLogin ? "RadarDesk Editorial Portal" : "Create Writer Account"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1 text-center">
              {isLogin ? "Sign in to access your Writer's Portal & CMS" : "Register for an editorial contributor account"}
            </p>
          </div>

          {/* Microsoft 365 SSO Primary Action */}
          <div className="mb-6 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleInitiateSSO}
              className="w-full py-3 px-4 bg-muted/80 hover:bg-muted text-foreground font-bold rounded-xl border border-border hover:border-[#20a6eb]/40 shadow-sm transition-all flex items-center justify-center gap-3 group relative overflow-hidden"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 23 23">
                <rect x="1" y="1" width="10" height="10" fill="#f25022"/>
                <rect x="12" y="1" width="10" height="10" fill="#7fba00"/>
                <rect x="1" y="12" width="10" height="10" fill="#00a4ef"/>
                <rect x="12" y="12" width="10" height="10" fill="#ffb900"/>
              </svg>
              <span className="text-xs sm:text-sm">Sign in with Microsoft 365</span>
              <span className="ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#00a4ef]/10 text-[#00a4ef] border border-[#00a4ef]/20 hidden sm:inline-block">
                SSO
              </span>
            </button>
            <p className="text-[11px] text-center text-muted-foreground">
              Secured single sign-on for <span className="font-semibold text-foreground">@travelradar.aero</span> corporate accounts
            </p>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-border"></div>
              <span className="flex-shrink mx-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Or sign in with email
              </span>
              <div className="flex-grow border-t border-border"></div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                  placeholder="John Doe"
                  required
                />
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-muted border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#20a6eb] text-white font-semibold rounded-xl hover:bg-[#20a6eb]/90 shadow-md shadow-[#20a6eb]/25 transition-all disabled:opacity-50"
            >
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Join Travel Radar"}
            </button>
            {isLogin && (
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@travelradar.aero");
                  setPassword("password123");
                }}
                className="w-full py-2 bg-muted/60 text-muted-foreground hover:text-foreground text-xs font-medium rounded-lg border border-border transition-colors"
              >
                Fill Demo Admin Credentials (admin@travelradar.aero)
              </button>
            )}
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-primary hover:underline"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </main>

      {/* Microsoft 365 Secure Verification Modal */}
      <Dialog open={ssoModalOpen} onOpenChange={setSsoModalOpen}>
        <DialogContent className="max-w-md p-6 bg-card border border-border rounded-2xl shadow-2xl">
          <DialogHeader className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-muted p-2 flex items-center justify-center mx-auto border border-border">
              <svg className="w-full h-full" viewBox="0 0 23 23">
                <rect x="1" y="1" width="10" height="10" fill="#f25022"/>
                <rect x="12" y="1" width="10" height="10" fill="#7fba00"/>
                <rect x="1" y="12" width="10" height="10" fill="#00a4ef"/>
                <rect x="12" y="12" width="10" height="10" fill="#ffb900"/>
              </svg>
            </div>
            <DialogTitle className="font-heading font-extrabold text-xl text-center text-foreground">
              {ssoStep === "email" ? "Microsoft 365 Identity Verification" : "Enter Verification Code"}
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-muted-foreground">
              {ssoStep === "email"
                ? "Enter your Travel Radar corporate email. A secure 6-digit one-time code will be dispatched to your Microsoft 365 mailbox."
                : `We've sent a 6-digit security code to ${ssoEmail}. Enter it below to verify your corporate identity.`}
            </DialogDescription>
          </DialogHeader>

          {ssoError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{ssoError}</span>
            </div>
          )}

          {ssoStep === "email" ? (
            <form onSubmit={handleSendSsoCode} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Corporate Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={ssoEmail}
                    onChange={(e) => {
                      setSsoEmail(e.target.value);
                      setSsoError("");
                    }}
                    placeholder="firstname.lastname@travelradar.aero"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    autoFocus
                    required
                  />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1.5">
                  Restricted to registered <strong className="text-foreground">@travelradar.aero</strong> staff mailboxes.
                </p>
              </div>

              <button
                type="submit"
                disabled={ssoSendingCode || !ssoEmail.includes("@")}
                className="w-full py-2.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white font-bold rounded-xl text-xs shadow-md shadow-[#20a6eb]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {ssoSendingCode ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Dispatching Security Code...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Protected by Office 365 Mailbox Verification</span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifySsoCode} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1 text-center">
                  6-Digit One-Time Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={ssoCode}
                    onChange={(e) => {
                      setSsoCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setSsoError("");
                    }}
                    placeholder="• • • • • •"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-center text-lg font-mono font-bold tracking-[0.4em] outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    autoFocus
                    required
                  />
                </div>
                <p className="text-[11px] text-center text-muted-foreground mt-1.5">
                  Code expires in 10 minutes. Check junk/spam if not in inbox.
                </p>
              </div>

              <button
                type="submit"
                disabled={ssoVerifying || ssoCode.length !== 6}
                className="w-full py-2.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white font-bold rounded-xl text-xs shadow-md shadow-[#20a6eb]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {ssoVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Identity...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify & Sign In</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 border-t border-border text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSsoStep("email");
                    setSsoCode("");
                    setSsoError("");
                  }}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-semibold"
                >
                  <ArrowLeft className="w-3 h-3" /> Change Email
                </button>
                <button
                  type="button"
                  onClick={handleSendSsoCode}
                  disabled={ssoSendingCode}
                  className="text-[#20a6eb] hover:underline font-semibold"
                >
                  {ssoSendingCode ? "Resending..." : "Resend Code"}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Auth;
