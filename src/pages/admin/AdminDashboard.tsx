import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { 
  Users, 
  Shield, 
  Activity, 
  BarChart, 
  ShieldAlert, 
  Search, 
  Filter, 
  UserPlus, 
  Check, 
  X, 
  Calendar,
  Mail,
  FileText,
  Code2,
  Radio,
  DollarSign,
  Settings as SettingsIcon
} from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { RolesManager } from "./RolesManager";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { SEOAnalytics } from "@/components/admin/SEOAnalytics";
import { ContentAnalytics } from "@/components/admin/ContentAnalytics";
import { TechnicalSEO } from "@/components/admin/TechnicalSEO";
import { CompetitorIntelligence } from "@/components/admin/CompetitorIntelligence";
import { ConversionAnalytics } from "@/components/admin/ConversionAnalytics";

const ITEMS_PER_PAGE = 15;

const AdminDashboard = () => {
  const { user: currentUser, isAdmin, isRegionalEditor } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<
    "requests" | "users" | "roles" | "analytics" | "seo" | "content" | "technical-seo" | "competitors" | "conversions" | "settings"
  >("requests");
  
  // User Directory Filters
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [usersPage, setUsersPage] = useState(1);

  // Access Requests Filters
  const [requestsPage, setRequestsPage] = useState(1);

  // Add User Dialog State
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffRole, setNewStaffRole] = useState("author");
  const [addingStaff, setAddingStaff] = useState(false);

  // Queries
  const { data: users = [], isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await db.rpc('get_all_users');
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: isAdmin,
  });

  const { data: roleRequests = [], isLoading: requestsLoading, error: requestsError } = useQuery({
    queryKey: ["admin-role-requests"],
    queryFn: async () => {
      const { data, error } = await db.rpc('get_pending_role_requests');
      if (error) throw error;
      return (data || []) as any[];
    },
    enabled: isAdmin || isRegionalEditor,
  });

  // Mutations
  const assignRoleMutation = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string, newRole: string }) => {
      const { error } = await db.rpc('assign_user_role', {
        target_user_id: userId,
        new_role: newRole
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("User role updated successfully");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const resolveRequestMutation = useMutation({
    mutationFn: async ({ requestId, resolution }: { requestId: string, resolution: string }) => {
      const { error } = await db.rpc('resolve_role_request', {
        request_id: requestId,
        resolution
      });
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-role-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(`Access request ${variables.resolution}`);
    },
    onError: (err: any) => toast.error(err.message),
  });

  // Add New Staff Handler
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setAddingStaff(true);
    try {
      const newUserId = `usr-${Date.now().toString(36)}`;
      // Insert profile
      await db.from("profiles").insert({
        id: `prof-${Date.now().toString(36)}`,
        user_id: newUserId,
        display_name: newStaffName.trim(),
        email: newStaffEmail.trim(),
        avatar_url: null,
        missed_deadlines_count: 0,
        created_at: new Date().toISOString()
      });
      // Assign role
      await db.rpc("assign_user_role", {
        target_user_id: newUserId,
        new_role: newStaffRole
      });

      toast.success(`Staff member ${newStaffName} created with role ${newStaffRole}`);
      setAddStaffOpen(false);
      setNewStaffName("");
      setNewStaffEmail("");
      setNewStaffRole("author");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err: any) {
      toast.error("Failed to add staff: " + err.message);
    } finally {
      setAddingStaff(false);
    }
  };

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u: any) => {
      const matchesSearch = 
        (u.display_name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
        (u.email || "").toLowerCase().includes(userSearch.toLowerCase());
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, userSearch, roleFilter]);

  const paginatedUsers = useMemo(() => {
    const start = (usersPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, usersPage]);

  const totalUsersPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);

  // Paginated Requests
  const paginatedRequests = useMemo(() => {
    const start = (requestsPage - 1) * ITEMS_PER_PAGE;
    return roleRequests.slice(start, start + ITEMS_PER_PAGE);
  }, [roleRequests, requestsPage]);

  const totalRequestsPages = Math.ceil(roleRequests.length / ITEMS_PER_PAGE);

  if (!isAdmin && !isRegionalEditor) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <FirebaseBackground />
        <Navbar />
        <main className="flex-1 container py-20 text-center">
          <ShieldAlert className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h1 className="font-heading font-extrabold text-3xl text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground">This portal is restricted to IT Administrators and Regional Editors.</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex flex-col bg-background selection:bg-primary/20">
      <FirebaseBackground />
      <Navbar />
      
      <div className="flex-1 container py-8 flex flex-col md:flex-row gap-8 relative z-10">
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-2">
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#20a6eb] to-blue-600 flex items-center justify-center shadow-lg shadow-[#20a6eb]/25">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-heading font-extrabold text-lg text-foreground leading-tight">RadarDesk</h1>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Administration</p>
            </div>
          </div>

          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground px-3 pt-2 pb-1">
            Operations & Team
          </div>

          <button
            onClick={() => setActiveTab("requests")}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "requests" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4" />
              Access Requests
            </span>
            {roleRequests.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === "requests" ? "bg-white text-[#20a6eb]" : "bg-[#20a6eb] text-white"
              }`}>
                {roleRequests.length}
              </span>
            )}
          </button>
          
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "users" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <Users className="w-4 h-4" />
            User Directory ({users.length})
          </button>

          <button
            onClick={() => setActiveTab("roles")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "roles" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <Shield className="w-4 h-4" />
            Roles & Permissions
          </button>
          
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground px-3 pt-4 pb-1">
            Intelligence & Growth
          </div>

          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "analytics" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <BarChart className="w-4 h-4" />
            Web Analytics
          </button>

          <button
            onClick={() => setActiveTab("seo")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "seo" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <Search className="w-4 h-4" />
            SEO Analytics
          </button>

          <button
            onClick={() => setActiveTab("content")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "content" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <FileText className="w-4 h-4" />
            Content Analytics
          </button>

          <button
            onClick={() => setActiveTab("technical-seo")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "technical-seo" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <Code2 className="w-4 h-4" />
            Technical SEO
          </button>

          <button
            onClick={() => setActiveTab("competitors")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "competitors" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <Radio className="w-4 h-4" />
            Competitor Intelligence
          </button>

          <button
            onClick={() => setActiveTab("conversions")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "conversions" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Conversion Analytics
          </button>

          <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground px-3 pt-4 pb-1">
            System
          </div>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all font-medium text-xs ${
              activeTab === "settings" 
                ? "bg-[#20a6eb] text-white shadow-md shadow-[#20a6eb]/25 font-bold" 
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
            System & SMTP Settings
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          
          {/* Access Requests Tab */}
          {activeTab === "requests" && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-[#20a6eb]/10 text-[#20a6eb]">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-heading font-extrabold text-2xl text-foreground">
                      Pending CMS Access Requests
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Review, verify, and approve role applications from prospective writers and staff.
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold text-muted-foreground bg-muted/60 px-3 py-1.5 rounded-lg border border-border">
                  {roleRequests.length} Pending
                </span>
              </div>

              <div className="bg-card/70 backdrop-blur-xl rounded-2xl border border-border border-t-2 border-t-[#20a6eb] shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                        <th className="text-left p-4">Applicant</th>
                        <th className="text-left p-4 hidden md:table-cell">Contact Email</th>
                        <th className="text-left p-4">Requested Role</th>
                        <th className="text-left p-4 hidden lg:table-cell">Application Reason</th>
                        <th className="text-right p-4">Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {requestsLoading ? (
                        <tr><td colSpan={5} className="p-12 text-center text-muted-foreground">Loading access requests...</td></tr>
                      ) : requestsError ? (
                        <tr><td colSpan={5} className="p-12 text-center text-destructive">Error loading requests: {requestsError.message}</td></tr>
                      ) : paginatedRequests.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-16 text-center text-muted-foreground space-y-2">
                            <ShieldAlert className="w-10 h-10 mx-auto opacity-30 text-emerald-500" />
                            <p className="font-bold text-sm text-foreground">No Pending Access Requests</p>
                            <p className="text-xs">All writer and editor requests have been addressed.</p>
                          </td>
                        </tr>
                      ) : (
                        paginatedRequests.map((r: any) => (
                          <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                            <td className="p-4">
                              <span className="font-bold text-foreground block">{r.display_name || "Applicant"}</span>
                              <span className="text-[11px] text-muted-foreground md:hidden">{r.email}</span>
                            </td>
                            <td className="p-4 hidden md:table-cell text-muted-foreground font-mono">
                              {r.email}
                            </td>
                            <td className="p-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#20a6eb]/15 text-[#20a6eb] border border-[#20a6eb]/30 capitalize">
                                {r.requested_role.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="p-4 hidden lg:table-cell max-w-[280px]">
                              <p className="text-muted-foreground truncate" title={r.reason || "Staff access requested"}>
                                {r.reason || "Staff access requested"}
                              </p>
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button
                                onClick={() => resolveRequestMutation.mutate({ requestId: r.id, resolution: 'approved' })}
                                disabled={resolveRequestMutation.isPending}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg shadow-sm transition-all"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => resolveRequestMutation.mutate({ requestId: r.id, resolution: 'rejected' })}
                                disabled={resolveRequestMutation.isPending}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white font-bold rounded-lg transition-all"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {totalRequestsPages > 1 && (
                  <div className="p-4 border-t border-border bg-muted/20">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={(e) => { e.preventDefault(); if (requestsPage > 1) setRequestsPage(p => p - 1); }}
                            href="#"
                            className={requestsPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                        <PaginationItem>
                          <span className="text-xs font-semibold text-muted-foreground px-4">
                            Page {requestsPage} of {totalRequestsPages}
                          </span>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext 
                            onClick={(e) => { e.preventDefault(); if (requestsPage < totalRequestsPages) setRequestsPage(p => p + 1); }}
                            href="#"
                            className={requestsPage === totalRequestsPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* User Directory Tab */}
          {activeTab === "users" && isAdmin && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-heading font-extrabold text-2xl text-foreground">
                      Staff Directory & Access Control
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Manage registered editors, writers, and administrative roles directly from the database.
                    </p>
                  </div>
                </div>

                {/* Add Staff Dialog */}
                <Dialog open={addStaffOpen} onOpenChange={setAddStaffOpen}>
                  <DialogTrigger asChild>
                    <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-xl shadow-sm shadow-[#20a6eb]/25 transition-all">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Staff Member</span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md bg-card border-border">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                        <UserPlus className="w-4 h-4 text-[#20a6eb]" />
                        Register New Staff Member
                      </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleAddStaff} className="space-y-4 py-2 text-xs">
                      <div>
                        <label className="font-bold text-muted-foreground uppercase block mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={newStaffName}
                          onChange={(e) => setNewStaffName(e.target.value)}
                          placeholder="e.g. Captain Jonathan Vance"
                          className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-muted-foreground uppercase block mb-1">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={newStaffEmail}
                          onChange={(e) => setNewStaffEmail(e.target.value)}
                          placeholder="jonathan.vance@travelradar.aero"
                          className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-muted-foreground uppercase block mb-1">System Role *</label>
                        <select
                          value={newStaffRole}
                          onChange={(e) => setNewStaffRole(e.target.value)}
                          className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl outline-none font-semibold text-foreground"
                        >
                          <option value="author">Staff Writer / Author</option>
                          <option value="editor">Editor</option>
                          <option value="regional_editor">Regional Editor</option>
                          <option value="content_manager">Content Manager</option>
                          <option value="admin">Administrator</option>
                          <option value="hr">HR & Recruiting</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                        <button
                          type="button"
                          onClick={() => setAddStaffOpen(false)}
                          className="px-3.5 py-1.5 text-muted-foreground hover:text-foreground font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={addingStaff}
                          className="px-4 py-1.5 bg-[#20a6eb] text-white font-bold rounded-lg hover:bg-[#20a6eb]/90 disabled:opacity-50 transition-all"
                        >
                          {addingStaff ? "Creating..." : "Create Staff Profile"}
                        </button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => { setUserSearch(e.target.value); setUsersPage(1); }}
                    placeholder="Search by name or email..."
                    className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30 text-foreground"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                  <select
                    value={roleFilter}
                    onChange={(e) => { setRoleFilter(e.target.value); setUsersPage(1); }}
                    className="px-3 py-2 bg-card border border-border rounded-xl text-xs outline-none font-semibold text-foreground cursor-pointer"
                  >
                    <option value="all">All Roles ({users.length})</option>
                    <option value="admin">Administrators</option>
                    <option value="content_manager">Content Managers</option>
                    <option value="regional_editor">Regional Editors</option>
                    <option value="author">Staff Writers</option>
                    <option value="hr">HR Managers</option>
                    <option value="user">Standard Users</option>
                  </select>
                </div>
              </div>

              {/* User Directory Table */}
              <div className="bg-card/70 backdrop-blur-xl rounded-2xl border border-border border-t-2 border-t-[#20a6eb] shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                        <th className="text-left p-4">Member Name</th>
                        <th className="text-left p-4">Work Email</th>
                        <th className="text-left p-4 hidden md:table-cell">Member Since</th>
                        <th className="text-left p-4">Role Assignment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {usersLoading ? (
                        <tr><td colSpan={4} className="p-12 text-center text-muted-foreground">Loading directory...</td></tr>
                      ) : usersError ? (
                        <tr><td colSpan={4} className="p-12 text-center text-destructive">Error: {usersError.message}</td></tr>
                      ) : paginatedUsers.length === 0 ? (
                        <tr><td colSpan={4} className="p-12 text-center text-muted-foreground">No staff members matching your filter.</td></tr>
                      ) : (
                        paginatedUsers.map((u: any) => (
                          <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                            <td className="p-4 font-medium text-foreground">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-[#20a6eb]/15 text-[#20a6eb] flex items-center justify-center font-bold text-xs uppercase border border-[#20a6eb]/30">
                                  {(u.display_name || u.email || 'U').charAt(0)}
                                </div>
                                <span className="font-bold">{u.display_name || 'Staff Member'}</span>
                              </div>
                            </td>
                            <td className="p-4 text-muted-foreground font-mono">
                              {u.email}
                            </td>
                            <td className="p-4 text-muted-foreground hidden md:table-cell">
                              {new Date(u.created_at).toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <select
                                value={u.role || 'user'}
                                onChange={(e) => assignRoleMutation.mutate({ userId: u.id, newRole: e.target.value })}
                                disabled={assignRoleMutation.isPending}
                                className="bg-muted/50 border border-border rounded-lg px-2.5 py-1.5 text-xs font-bold text-foreground outline-none focus:ring-1 focus:ring-[#20a6eb] cursor-pointer"
                              >
                                <option value="user">User</option>
                                <option value="author">Staff Writer</option>
                                <option value="content_manager">Content Manager</option>
                                <option value="regional_editor">Regional Editor</option>
                                <option value="admin">Administrator</option>
                                <option value="hr">HR & Recruiting</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {totalUsersPages > 1 && (
                  <div className="p-4 border-t border-border bg-muted/20">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={(e) => { e.preventDefault(); if (usersPage > 1) setUsersPage(p => p - 1); }}
                            href="#"
                            className={usersPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                        <PaginationItem>
                          <span className="text-xs font-semibold text-muted-foreground px-4">
                            Page {usersPage} of {totalUsersPages}
                          </span>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext 
                            onClick={(e) => { e.preventDefault(); if (usersPage < totalUsersPages) setUsersPage(p => p + 1); }}
                            href="#"
                            className={usersPage === totalUsersPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Web Analytics Tab */}
          {activeTab === "analytics" && (
            <AnalyticsDashboard />
          )}

          {/* SEO Analytics Tab */}
          {activeTab === "seo" && (
            <SEOAnalytics />
          )}

          {/* Content Analytics Tab */}
          {activeTab === "content" && (
            <ContentAnalytics />
          )}

          {/* Technical SEO Tab */}
          {activeTab === "technical-seo" && (
            <TechnicalSEO />
          )}

          {/* Competitor Intelligence Tab */}
          {activeTab === "competitors" && (
            <CompetitorIntelligence />
          )}

          {/* Conversion Analytics Tab */}
          {activeTab === "conversions" && (
            <ConversionAnalytics />
          )}

          {/* Roles & Permissions Tab */}
          {activeTab === "roles" && (
            <RolesManager />
          )}

          {/* System & SMTP Settings Tab */}
          {activeTab === "settings" && (
            <AdminSettings />
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
