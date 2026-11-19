import { useState, useEffect } from "react";
import { 
  Mail, 
  ShieldCheck, 
  Key, 
  Send, 
  Save, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Server, 
  Sliders, 
  Building2,
  FileCheck2,
  Lock,
  ExternalLink,
  Globe
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/db";
import { sendTestEmail } from "@/services/notifications";

export const AdminSettings = () => {
  const [activeSubTab, setActiveSubTab] = useState<"smtp" | "sso" | "wordpress" | "general">("smtp");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testingWp, setTestingWp] = useState(false);
  const [wpStatus, setWpStatus] = useState<any>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showWpPassword, setShowWpPassword] = useState(false);
  const [testEmailRecipient, setTestEmailRecipient] = useState("hello@travelradar.aero");

  // Form State
  const [settings, setSettings] = useState({
    // SMTP (Office 365)
    smtp_host: "smtp.office365.com",
    smtp_port: "587",
    smtp_security: "STARTTLS",
    smtp_user: "hello@travelradar.aero",
    smtp_pass: "L#109420826126uh",
    smtp_from_name: "RadarDesk Editorial Desk",
    smtp_notify_approved: true,
    smtp_notify_rejected: true,
    smtp_notify_comments: true,

    // Microsoft 365 SSO
    sso_microsoft_enabled: true,
    sso_microsoft_tenant_id: "common",
    sso_microsoft_client_id: "travelradar-radardesk-msal-app",
    sso_microsoft_client_secret: "••••••••••••••••",
    sso_microsoft_allowed_domains: "travelradar.aero, radardesk.travelradar.aero",
    sso_microsoft_default_role: "author",

    // WordPress Integration
    wp_url: "https://travelradar.aero",
    wp_username: "radardesk_sync",
    wp_email: "radardesk@travelradar.aero",
    wp_password: "ctKTn1$B2ktx)11qwrQdTL$e",
    wp_auto_sync: true,

    // General / Workflow
    portal_name: "RadarDesk Editorial Portal",
    support_email: "hello@travelradar.aero",
    require_editor_approval: true,
    inline_comments_enabled: true,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      // 1. Try fetching from database RPC
      const { data } = await db.rpc("get_system_settings");
      if (data?.map) {
        setSettings(prev => ({
          ...prev,
          smtp_host: data.map.smtp_host || prev.smtp_host,
          smtp_port: data.map.smtp_port || prev.smtp_port,
          smtp_security: data.map.smtp_security || prev.smtp_security,
          smtp_user: data.map.smtp_user || prev.smtp_user,
          smtp_pass: data.map.smtp_pass || prev.smtp_pass,
          smtp_from_name: data.map.smtp_from_name || prev.smtp_from_name,
          smtp_notify_approved: data.map.smtp_notify_approved === "true" || data.map.smtp_notify_approved === true,
          smtp_notify_rejected: data.map.smtp_notify_rejected === "true" || data.map.smtp_notify_rejected === true,
          smtp_notify_comments: data.map.smtp_notify_comments === "true" || data.map.smtp_notify_comments === true,

          sso_microsoft_enabled: data.map.sso_microsoft_enabled !== "false",
          sso_microsoft_tenant_id: data.map.sso_microsoft_tenant_id || prev.sso_microsoft_tenant_id,
          sso_microsoft_client_id: data.map.sso_microsoft_client_id || prev.sso_microsoft_client_id,
          sso_microsoft_allowed_domains: data.map.sso_microsoft_allowed_domains || prev.sso_microsoft_allowed_domains,
          sso_microsoft_default_role: data.map.sso_microsoft_default_role || prev.sso_microsoft_default_role,

          wp_url: data.map.wp_url || prev.wp_url,
          wp_username: data.map.wp_username || prev.wp_username,
          wp_email: data.map.wp_email || prev.wp_email,
          wp_password: data.map.wp_password || prev.wp_password,
          wp_auto_sync: data.map.wp_auto_sync !== undefined ? (data.map.wp_auto_sync === "true" || data.map.wp_auto_sync === true) : prev.wp_auto_sync,

          portal_name: data.map.portal_name || prev.portal_name,
          support_email: data.map.support_email || prev.support_email,
          require_editor_approval: data.map.require_editor_approval !== "false",
          inline_comments_enabled: data.map.inline_comments_enabled !== "false",
        }));
      }

      // Also try backend endpoint if available
      try {
        const res = await fetch("/api/admin/settings");
        if (res.ok) {
          const apiData = await res.json();
          if (apiData.settings) {
            setSettings(prev => ({
              ...prev,
              ...apiData.settings,
              smtp_notify_approved: apiData.settings.smtp_notify_approved === "true" || apiData.settings.smtp_notify_approved === true,
              smtp_notify_rejected: apiData.settings.smtp_notify_rejected === "true" || apiData.settings.smtp_notify_rejected === true,
              smtp_notify_comments: apiData.settings.smtp_notify_comments === "true" || apiData.settings.smtp_notify_comments === true,
              sso_microsoft_enabled: apiData.settings.sso_microsoft_enabled !== "false",
              wp_auto_sync: apiData.settings.wp_auto_sync !== undefined ? (apiData.settings.wp_auto_sync === "true" || apiData.settings.wp_auto_sync === true) : prev.wp_auto_sync,
              require_editor_approval: apiData.settings.require_editor_approval !== "false",
              inline_comments_enabled: apiData.settings.inline_comments_enabled !== "false",
            }));
          }
        }
      } catch (e) {
        // Fallback to local DB settings
      }

      // Check live WordPress connection status
      try {
        const status = await db.wordpress.getStatus();
        if (status) setWpStatus(status);
      } catch {
        // Ignore
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        smtp_host: settings.smtp_host,
        smtp_port: settings.smtp_port,
        smtp_security: settings.smtp_security,
        smtp_user: settings.smtp_user,
        smtp_pass: settings.smtp_pass,
        smtp_from_name: settings.smtp_from_name,
        smtp_notify_approved: String(settings.smtp_notify_approved),
        smtp_notify_rejected: String(settings.smtp_notify_rejected),
        smtp_notify_comments: String(settings.smtp_notify_comments),

        sso_microsoft_enabled: String(settings.sso_microsoft_enabled),
        sso_microsoft_tenant_id: settings.sso_microsoft_tenant_id,
        sso_microsoft_client_id: settings.sso_microsoft_client_id,
        sso_microsoft_allowed_domains: settings.sso_microsoft_allowed_domains,
        sso_microsoft_default_role: settings.sso_microsoft_default_role,

        wp_url: settings.wp_url,
        wp_username: settings.wp_username,
        wp_email: settings.wp_email,
        wp_password: settings.wp_password,
        wp_auto_sync: String(settings.wp_auto_sync),

        portal_name: settings.portal_name,
        support_email: settings.support_email,
        require_editor_approval: String(settings.require_editor_approval),
        inline_comments_enabled: String(settings.inline_comments_enabled),
      };

      // 1. Update DB RPC
      await db.rpc("update_system_settings", payload);

      // 2. Sync to Backend API if running
      try {
        await fetch("/api/admin/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } catch (err) {
        // Backend optional
      }

      toast.success("Settings saved successfully!");
    } catch (err: any) {
      toast.error("Failed to save settings: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!testEmailRecipient || !testEmailRecipient.includes("@")) {
      toast.error("Please enter a valid recipient email address for testing.");
      return;
    }

    setTestingSmtp(true);
    try {
      const result = await sendTestEmail(testEmailRecipient);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (err: any) {
      toast.error("Test failed: " + err.message);
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleTestWordPress = async () => {
    setTestingWp(true);
    try {
      const result = await db.wordpress.testConnection({
        url: settings.wp_url,
        username: settings.wp_username,
        password: settings.wp_password
      });
      setWpStatus(result);
      if (result.success && result.connected) {
        toast.success(`Connected to WordPress! Site: "${result.siteName || 'Travel Radar'}" (Admin verified)`);
      } else {
        toast.error(`WordPress Connection Failed: ${result.error || 'Check service account credentials'}`);
      }
    } catch (err: any) {
      toast.error("WordPress test error: " + err.message);
    } finally {
      setTestingWp(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-muted-foreground flex items-center justify-center gap-3">
        <RefreshCw className="w-5 h-5 animate-spin text-[#20a6eb]" />
        <span>Loading system configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#20a6eb]/10 text-[#20a6eb]">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              System Settings & Integrations
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure Office 365 SMTP relay, Microsoft Entra SSO authentication, and editorial policies.
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white font-bold rounded-xl shadow-md shadow-[#20a6eb]/25 transition-all text-xs disabled:opacity-50"
        >
          {saving ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Saving Changes...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Settings</span>
            </>
          )}
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveSubTab("smtp")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeSubTab === "smtp"
              ? "bg-[#20a6eb] text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>Email & SMTP (Office 365)</span>
        </button>

        <button
          onClick={() => setActiveSubTab("sso")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeSubTab === "sso"
              ? "bg-[#20a6eb] text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Microsoft 365 SSO</span>
        </button>

        <button
          onClick={() => setActiveSubTab("wordpress")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeSubTab === "wordpress"
              ? "bg-[#20a6eb] text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>WordPress Integration</span>
        </button>

        <button
          onClick={() => setActiveSubTab("general")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
            activeSubTab === "general"
              ? "bg-[#20a6eb] text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Editorial Policies</span>
        </button>
      </div>

      {/* TAB 1: SMTP & Email Notifications */}
      {activeSubTab === "smtp" && (
        <div className="space-y-6">
          {/* Status Box */}
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  Office 365 SMTP Relay Configured
                </h4>
                <p className="text-xs text-muted-foreground">
                  Outbound editorial emails route via <code className="font-mono text-emerald-600 dark:text-emerald-400">smtp.office365.com:587 (TLS)</code>
                </p>
              </div>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              Active Connection
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SMTP Server Details */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Server className="w-4 h-4 text-[#20a6eb]" />
                SMTP Server Connection
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    SMTP Host
                  </label>
                  <input
                    type="text"
                    value={settings.smtp_host}
                    onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="smtp.office365.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      value={settings.smtp_port}
                      onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                      placeholder="587"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">
                      Encryption Protocol
                    </label>
                    <select
                      value={settings.smtp_security}
                      onChange={(e) => setSettings({ ...settings, smtp_security: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    >
                      <option value="STARTTLS">STARTTLS / TLS (Port 587)</option>
                      <option value="SSL">SSL (Port 465)</option>
                      <option value="NONE">Plain / None (Port 25)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Sender Display Name
                  </label>
                  <input
                    type="text"
                    value={settings.smtp_from_name}
                    onChange={(e) => setSettings({ ...settings, smtp_from_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="RadarDesk Editorial Desk"
                  />
                </div>
              </div>
            </div>

            {/* Authentication Credentials */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#20a6eb]" />
                Office 365 Account Credentials
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Username / Email Address
                  </label>
                  <input
                    type="email"
                    value={settings.smtp_user}
                    onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="hello@travelradar.aero"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Password / App Secret
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={settings.smtp_pass}
                      onChange={(e) => setSettings({ ...settings, smtp_pass: e.target.value })}
                      className="w-full pl-3.5 pr-10 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                      placeholder="••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Configured with Office 365 TLS authenticated mailbox.
                  </p>
                </div>

                {/* Workflow Triggers */}
                <div className="pt-2 border-t border-border space-y-2">
                  <span className="text-xs font-bold text-foreground block">Automated Email Triggers</span>
                  
                  <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                    <input
                      type="checkbox"
                      checked={settings.smtp_notify_approved}
                      onChange={(e) => setSettings({ ...settings, smtp_notify_approved: e.target.checked })}
                      className="rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                    />
                    <span>Email author when draft is approved & published live</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                    <input
                      type="checkbox"
                      checked={settings.smtp_notify_rejected}
                      onChange={(e) => setSettings({ ...settings, smtp_notify_rejected: e.target.checked })}
                      className="rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                    />
                    <span>Email author when revisions/changes are requested</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                    <input
                      type="checkbox"
                      checked={settings.smtp_notify_comments}
                      onChange={(e) => setSettings({ ...settings, smtp_notify_comments: e.target.checked })}
                      className="rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                    />
                    <span>Notify author when editor leaves an inline comment</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Test SMTP Email Dispatch */}
          <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Send className="w-4 h-4 text-[#20a6eb]" />
              Test SMTP Delivery
            </h3>
            <p className="text-xs text-muted-foreground">
              Send a test verification message to any inbox to verify connection with Microsoft Office 365.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <input
                type="email"
                value={testEmailRecipient}
                onChange={(e) => setTestEmailRecipient(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                placeholder="test-recipient@travelradar.aero"
              />
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={testingSmtp}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-muted hover:bg-muted/80 text-foreground font-bold rounded-xl border border-border text-xs transition-all disabled:opacity-50"
              >
                {testingSmtp ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending Test...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 text-[#20a6eb]" />
                    <span>Send Test Email</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Microsoft 365 SSO */}
      {activeSubTab === "sso" && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white p-1.5 flex items-center justify-center shadow-sm">
                <svg className="w-full h-full" viewBox="0 0 23 23">
                  <rect x="1" y="1" width="10" height="10" fill="#f25022"/>
                  <rect x="12" y="1" width="10" height="10" fill="#7fba00"/>
                  <rect x="1" y="12" width="10" height="10" fill="#00a4ef"/>
                  <rect x="12" y="12" width="10" height="10" fill="#ffb900"/>
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  Microsoft Entra ID / Office 365 Single Sign-On
                </h4>
                <p className="text-xs text-muted-foreground">
                  Allows writers, editors, and admins to log into RadarDesk using their company Microsoft accounts.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.sso_microsoft_enabled}
                onChange={(e) => setSettings({ ...settings, sso_microsoft_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#20a6eb]"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Key className="w-4 h-4 text-[#20a6eb]" />
                Azure / Entra Application Configuration
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Azure Tenant ID
                  </label>
                  <input
                    type="text"
                    value={settings.sso_microsoft_tenant_id}
                    onChange={(e) => setSettings({ ...settings, sso_microsoft_tenant_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="common or tenant-id-guid"
                  />
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Use <code className="font-mono">common</code> or <code className="font-mono">organizations</code> for multi-tenant, or specific tenant GUID.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Application (Client) ID
                  </label>
                  <input
                    type="text"
                    value={settings.sso_microsoft_client_id}
                    onChange={(e) => setSettings({ ...settings, sso_microsoft_client_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="travelradar-radardesk-msal-app"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Allowed Corporate Email Domains
                  </label>
                  <input
                    type="text"
                    value={settings.sso_microsoft_allowed_domains}
                    onChange={(e) => setSettings({ ...settings, sso_microsoft_allowed_domains: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="travelradar.aero, radardesk.travelradar.aero"
                  />
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Accounts ending in these domains will be automatically provisioned with editorial access.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#20a6eb]" />
                User Provisioning & Roles
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Default Assigned Role on First SSO Login
                  </label>
                  <select
                    value={settings.sso_microsoft_default_role}
                    onChange={(e) => setSettings({ ...settings, sso_microsoft_default_role: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-[#20a6eb]/30 capitalize"
                  >
                    <option value="author">Staff Writer / Author</option>
                    <option value="regional_editor">Regional Editor</option>
                    <option value="content_manager">Content Manager</option>
                    <option value="user">Standard User (Pending Approval)</option>
                  </select>
                </div>

                <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
                  <span className="text-xs font-bold text-foreground block">
                    Redirect URI for Azure App Registration:
                  </span>
                  <code className="text-[11px] font-mono text-[#20a6eb] break-all block bg-background p-2 rounded-lg border border-border">
                    {typeof window !== "undefined" ? `${window.location.origin}/auth` : "https://radardesk.travelradar.aero/auth"}
                  </code>
                  <p className="text-[11px] text-muted-foreground">
                    Copy this URI to your Azure Portal &rarr; App Registrations &rarr; Authentication &rarr; Web Redirect URIs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Editorial Policies & General */}
      {activeSubTab === "general" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#20a6eb]" />
                Portal Branding
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Portal Title
                  </label>
                  <input
                    type="text"
                    value={settings.portal_name}
                    onChange={(e) => setSettings({ ...settings, portal_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Editorial Support Email
                  </label>
                  <input
                    type="email"
                    value={settings.support_email}
                    onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                  />
                </div>
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#20a6eb]" />
                Editorial Review Workflow
              </h3>

              <div className="space-y-4">
                <label className="flex items-start gap-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.require_editor_approval}
                    onChange={(e) => setSettings({ ...settings, require_editor_approval: e.target.checked })}
                    className="mt-0.5 rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                  />
                  <div>
                    <span className="font-bold text-foreground block">
                      Enforce Editorial Review
                    </span>
                    <span className="text-muted-foreground">
                      Articles must be approved by an Editor or Admin before publishing live on travelradar.aero.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.inline_comments_enabled}
                    onChange={(e) => setSettings({ ...settings, inline_comments_enabled: e.target.checked })}
                    className="mt-0.5 rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                  />
                  <div>
                    <span className="font-bold text-foreground block">
                      Google Docs-Style Inline Comments
                    </span>
                    <span className="text-muted-foreground">
                      Enable floating highlighted comments for granular copy-editing across drafts.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WordPress Integration */}
      {activeSubTab === "wordpress" && (
        <div className="space-y-6">
          {/* Status Box */}
          <div className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
            wpStatus?.connected
              ? "bg-emerald-500/10 border-emerald-500/20"
              : wpStatus && !wpStatus.connected
              ? "bg-rose-500/10 border-rose-500/20"
              : "bg-[#20a6eb]/10 border-[#20a6eb]/20"
          }`}>
            <div className="flex items-center gap-3">
              {wpStatus?.connected ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : wpStatus && !wpStatus.connected ? (
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
              ) : (
                <Globe className="w-5 h-5 text-[#20a6eb] shrink-0" />
              )}
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {wpStatus?.connected
                    ? "WordPress Live Publishing Connected"
                    : wpStatus && !wpStatus.connected
                    ? "WordPress Connection Error"
                    : "WordPress Publishing Service"}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {wpStatus?.connected
                    ? `Live site: ${wpStatus.siteUrl || settings.wp_url} — Connected as ${settings.wp_username} (${wpStatus.siteName || "Travel Radar - Aviation News"}). Admin privileges verified.`
                    : wpStatus && !wpStatus.connected
                    ? `Authentication failed: ${wpStatus.error || "Please verify credentials and server reachability"}`
                    : `Sync approved articles directly to ${settings.wp_url} with Yoast SEO metadata and category taxonomy.`}
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
              wpStatus?.connected
                ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                : wpStatus && !wpStatus.connected
                ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30"
                : "bg-[#20a6eb]/20 text-[#20a6eb] border-[#20a6eb]/30"
            }`}>
              {wpStatus?.connected ? "Active & Verified" : wpStatus && !wpStatus.connected ? "Connection Failed" : "Configured"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* WordPress Service Account */}
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Server className="w-4 h-4 text-[#20a6eb]" />
                WordPress Service Account Credentials
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    WordPress Production URL
                  </label>
                  <input
                    type="url"
                    value={settings.wp_url}
                    onChange={(e) => setSettings({ ...settings, wp_url: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="https://travelradar.aero"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Service Account Username
                  </label>
                  <input
                    type="text"
                    value={settings.wp_username}
                    onChange={(e) => setSettings({ ...settings, wp_username: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="radardesk_sync"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Service Account Email
                  </label>
                  <input
                    type="email"
                    value={settings.wp_email}
                    onChange={(e) => setSettings({ ...settings, wp_email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
                    placeholder="radardesk@travelradar.aero"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Application / Service Password
                  </label>
                  <div className="relative">
                    <input
                      type={showWpPassword ? "text" : "password"}
                      value={settings.wp_password}
                      onChange={(e) => setSettings({ ...settings, wp_password: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-muted/60 border border-border rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-[#20a6eb]/30 pr-10"
                      placeholder="••••••••••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWpPassword(!showWpPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showWpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-muted/40 rounded-xl border border-border text-[11px] text-muted-foreground space-y-1">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#20a6eb]" />
                    Reliable XML-RPC Protocol
                  </div>
                  <p>
                    RadarDesk connects directly to <code className="font-mono text-xs">{settings.wp_url}/xmlrpc.php</code>. Unlike REST API endpoints that can be blocked or stripped by web server authorization rules, XML-RPC provides guaranteed delivery for automated publishing.
                  </p>
                </div>
              </div>
            </div>

            {/* Publishing & Automation Rules */}
            <div className="space-y-6">
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#20a6eb]" />
                  Publishing & Automation Rules
                </h3>

                <div className="space-y-4">
                  <label className="flex items-start gap-3 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.wp_auto_sync}
                      onChange={(e) => setSettings({ ...settings, wp_auto_sync: e.target.checked })}
                      className="mt-0.5 rounded border-border text-[#20a6eb] focus:ring-[#20a6eb]"
                    />
                    <div>
                      <span className="font-bold text-foreground block">
                        Auto-Sync on Live Publish
                      </span>
                      <span className="text-muted-foreground">
                        When an authorized Editor or Admin approves and publishes an article, immediately push it live to WordPress, creating or updating the post on travelradar.aero.
                      </span>
                    </div>
                  </label>

                  <div className="pt-2 border-t border-border space-y-2">
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-muted-foreground">Yoast SEO Sync</span>
                      <span className="font-semibold text-foreground">Enabled (Title, Meta Description, Focus Keyword)</span>
                    </div>
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-muted-foreground">Category Taxonomy</span>
                      <span className="font-semibold text-foreground">Automatic Mapping</span>
                    </div>
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-muted-foreground">Author Attribution</span>
                      <span className="font-semibold text-foreground">Retained in Custom Fields</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Test Connection Button */}
              <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-[#20a6eb]" />
                  Test WordPress Connection
                </h3>
                <p className="text-xs text-muted-foreground">
                  Verify that the RadarDesk server can authenticate with travelradar.aero and confirm that the service account has administrative publishing capabilities.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleTestWordPress}
                    disabled={testingWp}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white font-bold rounded-xl text-xs transition-all disabled:opacity-50 shadow-sm"
                  >
                    {testingWp ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying with travelradar.aero...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Test WordPress Connection</span>
                      </>
                    )}
                  </button>

                  <a
                    href={settings.wp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-muted hover:bg-muted/80 text-foreground font-semibold rounded-xl border border-border text-xs transition-all"
                  >
                    <span>Open Travel Radar</span>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

