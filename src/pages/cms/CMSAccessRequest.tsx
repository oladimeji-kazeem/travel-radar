import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import FirebaseBackground from "@/components/FirebaseBackground";
import { CheckCircle, Clock } from "lucide-react";

const CMSAccessRequest = () => {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [requestedRole, setRequestedRole] = useState<string>("author");

  const { data: requestStatus, isLoading: statusLoading } = useQuery({
    queryKey: ["role-request", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("role_requests")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const requestMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("role_requests").insert({
        user_id: user?.id,
        requested_role: requestedRole
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Access request submitted successfully.");
      queryClient.invalidateQueries({ queryKey: ["role-request", user?.id] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit request.");
    }
  });

  if (loading || statusLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen relative bg-background">
      <FirebaseBackground />
      <Navbar />
      <div className="container py-20 flex justify-center">
        <div className="w-full max-w-md bg-card border border-border border-t-2 border-t-[#20a6eb] p-8 rounded-2xl shadow-xl">
          <h1 className="font-heading font-extrabold text-2xl mb-2 text-center text-foreground">
            CMS Access Needed
          </h1>
          
          {requestStatus?.status === 'pending' ? (
            <div className="text-center py-6">
              <Clock className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">Your request for <strong>{requestStatus.requested_role}</strong> access is currently pending approval.</p>
              <p className="text-sm text-muted-foreground">A Regional Editor will review it shortly.</p>
            </div>
          ) : requestStatus?.status === 'approved' ? (
             <div className="text-center py-6">
               <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
               <p className="text-foreground font-semibold mb-2">Your request was approved!</p>
               <p className="text-sm text-muted-foreground mb-4">Please refresh the page or sign in again to access the CMS.</p>
               <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-lg">Refresh</button>
             </div>
          ) : (
            <div className="mt-6">
              <p className="text-muted-foreground text-center text-sm mb-6">
                Your account ({user?.email}) is internal, but you don't have the appropriate CMS roles yet. Request access below:
              </p>
              
              <div className="space-y-4 mb-6">
                <label className="block text-sm font-medium text-foreground">Requested Role</label>
                <select
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="author">Author</option>
                  <option value="content_manager">Content Manager</option>
                  <option value="regional_editor">Regional Editor</option>
                </select>
              </div>

              <button
                onClick={() => requestMutation.mutate()}
                disabled={requestMutation.isPending}
                className="w-full py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {requestMutation.isPending ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CMSAccessRequest;
