import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { toast } from "sonner";
import { ShieldCheck, Plus, Trash2, KeyRound } from "lucide-react";

const ROLE_DISPLAY_NAMES: Record<string, string> = {
  admin: "Admin",
  reporter: "Reporter",
  author: "Reporter",
  editorial_ops: "Editorial Ops",
  content_manager: "Editorial Ops",
  duty_editor: "Duty Editor",
  regional_editor: "Duty Editor",
};

const formatRoleLabel = (name: string) =>
  ROLE_DISPLAY_NAMES[name?.toLowerCase()] || name.replace(/_/g, " ");

export const RolesManager = () => {
  const queryClient = useQueryClient();
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  const { data: roles, isLoading: rolesLoading } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const { data, error } = await db.from('roles').select('*').order('name');
      if (error) throw error;
      return (data || []).filter((r: any) => r.name?.toLowerCase() !== 'hr');
    }
  });

  const { data: permissions, isLoading: permissionsLoading } = useQuery({
    queryKey: ["admin-permissions"],
    queryFn: async () => {
      const { data, error } = await db.from('permissions').select('*').order('resource');
      if (error) throw error;
      return (data || []).filter((p: any) => p.resource?.toLowerCase() !== 'hr');
    }
  });

  const { data: rolePermissions } = useQuery({
    queryKey: ["admin-role-permissions"],
    queryFn: async () => {
      const { data, error } = await db.from('role_permissions').select('*');
      if (error) throw error;
      return data || [];
    }
  });

  const createRole = useMutation({
    mutationFn: async () => {
      if (!newRoleName.trim()) throw new Error("Role name is required");
      const { error } = await db.from('roles').insert([{
        name: newRoleName.trim().toLowerCase(),
        description: newRoleDesc.trim()
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      setNewRoleName("");
      setNewRoleDesc("");
      toast.success("Role created successfully");
    },
    onError: (err: any) => toast.error(err.message)
  });

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('roles').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      toast.success("Role deleted");
    },
    onError: (err: any) => toast.error(err.message)
  });

  const togglePermission = useMutation({
    mutationFn: async ({ roleId, permissionId, hasPermission }: { roleId: string, permissionId: string, hasPermission: boolean }) => {
      if (hasPermission) {
        // Remove permission
        const { error } = await db.from('role_permissions')
          .delete()
          .match({ role_id: roleId, permission_id: permissionId });
        if (error) throw error;
      } else {
        // Add permission
        const { error } = await db.from('role_permissions')
          .insert([{ role_id: roleId, permission_id: permissionId }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-role-permissions"] });
    },
    onError: (err: any) => toast.error("Failed to update permission: " + err.message)
  });

  if (rolesLoading || permissionsLoading) {
    return <div className="p-12 text-center text-muted-foreground animate-pulse">Loading roles...</div>;
  }

  return (
    <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-6 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-emerald-500/10">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
        </div>
        <h2 className="font-heading font-bold text-2xl text-foreground">Roles & Permissions Matrix</h2>
      </div>

      {/* Add Role Form */}
      <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] shadow-xl p-6 mb-8 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="text-sm font-semibold text-muted-foreground mb-1 block">New Role Name</label>
          <input 
            type="text" 
            placeholder="e.g. guest_editor"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            className="w-full bg-background/50 border border-border/50 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/50 outline-none"
          />
        </div>
        <div className="flex-[2] w-full">
          <label className="text-sm font-semibold text-muted-foreground mb-1 block">Description</label>
          <input 
            type="text" 
            placeholder="Brief description of this role"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
            className="w-full bg-background/50 border border-border/50 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/50 outline-none"
          />
        </div>
        <button 
          onClick={() => createRole.mutate()}
          disabled={createRole.isPending}
          className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity w-full md:w-auto justify-center"
        >
          <Plus className="w-4 h-4" /> Add Role
        </button>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] shadow-xl overflow-hidden transition-all duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left p-5 font-heading font-semibold text-muted-foreground uppercase tracking-wider text-xs sticky left-0 bg-card/95 z-10">Permissions</th>
                {roles?.map(role => (
                  <th key={role.id} className="text-center p-5 font-heading font-semibold text-foreground uppercase tracking-wider text-xs border-l border-border/30 min-w-[140px]">
                    <div className="flex flex-col items-center gap-2">
                      <span className="capitalize">{formatRoleLabel(role.name)}</span>
                      {role.name !== 'admin' && (
                        <button 
                          onClick={() => {
                            if (confirm('Delete this role?')) deleteRole.mutate(role.id);
                          }}
                          className="text-destructive hover:bg-destructive/10 p-1 rounded transition-colors"
                          title="Delete Role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissions?.map(perm => (
                <tr key={perm.id} className="border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors">
                  <td className="p-5 font-medium text-foreground sticky left-0 bg-card/95 z-10">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-primary/70" />
                      {perm.action}:{perm.resource}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 font-normal">{perm.description}</div>
                  </td>
                  {roles?.map(role => {
                    const hasPermission = rolePermissions?.some(rp => rp.role_id === role.id && rp.permission_id === perm.id) || false;
                    const isAdmin = role.name === 'admin';
                    
                    return (
                      <td key={`${role.id}-${perm.id}`} className="p-5 text-center border-l border-border/30">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer"
                            checked={hasPermission}
                            disabled={isAdmin || togglePermission.isPending}
                            onChange={() => togglePermission.mutate({ roleId: role.id, permissionId: perm.id, hasPermission })}
                          />
                          <div className={`w-11 h-6 rounded-full peer peer-focus:ring-4 peer-focus:ring-primary/20 transition-all ${isAdmin ? 'bg-primary/50 opacity-50 cursor-not-allowed' : 'bg-muted peer-checked:bg-primary'} peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all`}></div>
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
