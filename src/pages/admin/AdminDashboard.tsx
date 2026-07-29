import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Users, Shield, Activity, BarChart, ShieldAlert } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { RolesManager } from "./RolesManager";
import { AnalyticsDashboard } from "./AnalyticsDashboard";

const AdminDashboard = () => {
  const { isAdmin, isRegionalEditor } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"requests" | "users" | "roles" | "analytics">("requests");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [requestsPage, setRequestsPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  // Queries
  const { data: users, isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_all_users');
      if (error) throw error;
      return data || [];
    },
    enabled: isAdmin,
  });

  const { data: roleRequests, isLoading: requestsLoading, error: requestsError } = useQuery({
    queryKey: ["admin-role-requests"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_pending_role_requests');
      if (error) throw error;
      return data || [];
    },
    enabled: isAdmin || isRegionalEditor,
  });

  // Removed inline analytics fetch

  const assignRoleMutation = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string, newRole: string }) => {
      const { error } = await supabase.rpc('assign_user_role', {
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
      const { error } = await supabase.rpc('resolve_role_request', {
        request_id: requestId,
        resolution
      });
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-role-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(`Request ${variables.resolution}`);
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (!isAdmin && !isRegionalEditor) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <FirebaseBackground />
        <Navbar />
        <main className="flex-1 container py-20 text-center">
          <ShieldAlert className="w-16 h-16 text-destructive mx-auto mb-4" />
          <ShieldAlert className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h1 className="font-heading font-extrabold text-3xl text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground">This portal is restricted to IT Administrators and Regional Editors.</p>
        </main>
        <Footer />
      </div>
    );
  }

  const handleTabChange = (tab: "requests" | "users" | "roles" | "analytics") => {
    setActiveTab(tab);
    setRequestsPage(1);
    setUsersPage(1);
  };

  const paginatedRequests = roleRequests?.slice((requestsPage - 1) * ITEMS_PER_PAGE, requestsPage * ITEMS_PER_PAGE) || [];
  const totalRequestsPages = Math.ceil((roleRequests?.length || 0) / ITEMS_PER_PAGE);

  const paginatedUsers = users?.slice((usersPage - 1) * ITEMS_PER_PAGE, usersPage * ITEMS_PER_PAGE) || [];
  const totalUsersPages = Math.ceil((users?.length || 0) / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen relative flex flex-col bg-background selection:bg-primary/20">
      <FirebaseBackground />
      <Navbar />
      
      <div className="flex-1 container py-8 flex flex-col md:flex-row gap-8 relative z-10">
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0 flex flex-col gap-2">
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/20">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-heading font-extrabold text-xl text-foreground">Management Portal</h1>
          </div>

          <button
            onClick={() => handleTabChange("requests")}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${
              activeTab === "requests" 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground hover:scale-[1.01]"
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            Access Requests
          </button>
          
          {isAdmin && (
            <>
              <button
                onClick={() => handleTabChange("users")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${
                  activeTab === "users" 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground hover:scale-[1.01]"
                }`}
              >
                <Users className="w-5 h-5" />
                User Directory
              </button>

              <button
                onClick={() => handleTabChange("roles")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${
                  activeTab === "roles" 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground hover:scale-[1.01]"
                }`}
              >
                <Shield className="w-5 h-5" />
                Roles & Permissions
              </button>
              
              <button
                onClick={() => handleTabChange("analytics")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${
                  activeTab === "analytics" 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground hover:scale-[1.01]"
                }`}
              >
                <BarChart className="w-5 h-5" />
                Web Analytics
              </button>
            </>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          
          {/* Role Requests Section */}
          {activeTab === "requests" && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <ShieldAlert className="w-5 h-5 text-primary" />
                </div>
                <h2 className="font-heading font-bold text-2xl text-foreground">Pending CMS Access Requests</h2>
              </div>
              <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl overflow-hidden transition-all duration-300 hover:shadow-primary/5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">User</th>
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Email</th>
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Requested Role</th>
                        <th className="text-right p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requestsLoading ? (
                        <tr><td colSpan={4} className="p-12 text-center text-muted-foreground animate-pulse">Loading requests...</td></tr>
                      ) : requestsError ? (
                        <tr>
                          <td colSpan={4} className="p-16 text-center text-destructive">
                            <ShieldAlert className="w-12 h-12 mb-4 mx-auto opacity-50" />
                            <p className="font-medium text-lg">Error loading requests</p>
                            <p className="text-sm opacity-80">{requestsError.message}</p>
                          </td>
                        </tr>
                      ) : (!roleRequests || roleRequests.length === 0) ? (
                        <tr>
                          <td colSpan={4} className="p-16 text-center">
                            <div className="flex flex-col items-center justify-center text-muted-foreground">
                              <ShieldAlert className="w-12 h-12 mb-4 opacity-20" />
                              <p className="font-medium text-lg">No pending requests.</p>
                              <p className="text-sm opacity-70">You're all caught up!</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedRequests.map((r: any) => (
                          <tr key={r.id} className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors group">
                            <td className="p-5 font-medium text-foreground">{r.display_name || 'Unknown'}</td>
                            <td className="p-5 text-muted-foreground">{r.email}</td>
                            <td className="p-5">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary capitalize border border-primary/20">
                                {r.requested_role.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="p-5 text-right space-x-3">
                              <button
                                onClick={() => resolveRequestMutation.mutate({ requestId: r.id, resolution: 'approved' })}
                                disabled={resolveRequestMutation.isPending}
                                className="px-4 py-2 bg-green-500/10 text-green-600 font-semibold rounded-lg hover:bg-green-500 hover:text-white transition-all duration-300 shadow-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => resolveRequestMutation.mutate({ requestId: r.id, resolution: 'rejected' })}
                                disabled={resolveRequestMutation.isPending}
                                className="px-4 py-2 bg-destructive/10 text-destructive font-semibold rounded-lg hover:bg-destructive hover:text-white transition-all duration-300 shadow-sm"
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                
                {totalRequestsPages > 1 && (
                  <div className="p-4 border-t border-border/50 bg-muted/10">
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
                          <span className="text-sm font-medium text-muted-foreground px-4">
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

          {/* Analytics Section */}
          {activeTab === "analytics" && isAdmin && (
            <AnalyticsDashboard />
          )}

          {/* User Management Section */}
          {activeTab === "users" && isAdmin && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10">
                  <Users className="w-5 h-5 text-indigo-500" />
                </div>
                <h2 className="font-heading font-bold text-2xl text-foreground">User Directory & Role Overrides</h2>
              </div>
              <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl overflow-hidden transition-all duration-300 hover:shadow-primary/5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">User</th>
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Email</th>
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Joined</th>
                        <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs">Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading ? (
                        <tr><td colSpan={4} className="p-12 text-center text-muted-foreground animate-pulse">Loading users...</td></tr>
                      ) : usersError ? (
                        <tr>
                          <td colSpan={4} className="p-16 text-center text-destructive">
                            <Users className="w-12 h-12 mb-4 mx-auto opacity-50" />
                            <p className="font-medium text-lg">Error loading users</p>
                            <p className="text-sm opacity-80">{usersError.message}</p>
                          </td>
                        </tr>
                      ) : (!users || users.length === 0) ? (
                        <tr>
                          <td colSpan={4} className="p-16 text-center">
                            <div className="flex flex-col items-center justify-center text-muted-foreground">
                              <Users className="w-12 h-12 mb-4 opacity-20" />
                              <p className="font-medium text-lg">No users found.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedUsers.map((u: any) => (
                          <tr key={u.id} className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors">
                            <td className="p-5 font-medium text-foreground">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 flex items-center justify-center font-bold text-primary border border-primary/20">
                                  {(u.display_name || u.email || 'A').charAt(0).toUpperCase()}
                                </div>
                                {u.display_name || 'Anonymous'}
                              </div>
                            </td>
                            <td className="p-5 text-muted-foreground">{u.email}</td>
                            <td className="p-5 text-muted-foreground font-medium">{new Date(u.created_at).toLocaleDateString()}</td>
                            <td className="p-5">
                              <select
                                value={u.role || 'user'}
                                onChange={(e) => assignRoleMutation.mutate({ userId: u.id, newRole: e.target.value })}
                                disabled={assignRoleMutation.isPending}
                                className="bg-background/50 border border-border/50 rounded-lg px-3 py-2 text-sm font-semibold focus:ring-2 focus:ring-primary/50 outline-none transition-shadow cursor-pointer hover:bg-accent/50"
                              >
                                <option value="user">User</option>
                                <option value="author">Author</option>
                                <option value="content_manager">Content Manager</option>
                                <option value="regional_editor">Regional Editor</option>
                                <option value="admin">Admin</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {totalUsersPages > 1 && (
                  <div className="p-4 border-t border-border/50 bg-muted/10">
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
                          <span className="text-sm font-medium text-muted-foreground px-4">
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

          {/* Roles & Permissions Section */}
          {activeTab === "roles" && isAdmin && (
            <RolesManager />
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
