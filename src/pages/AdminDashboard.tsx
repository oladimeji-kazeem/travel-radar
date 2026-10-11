import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Eye, EyeOff, LogOut, LayoutDashboard } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleEditor from "@/components/admin/ArticleEditor";

const AdminDashboard = () => {
  const { user, isContentManager, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [showEditor, setShowEditor] = useState(false);

  const { data: articles, isLoading } = useQuery({
    queryKey: ["admin-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: isContentManager,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
      toast.success("Article deleted");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, is_published }: { id: string; is_published: boolean }) => {
      const { error } = await supabase
        .from("articles")
        .update({
          is_published,
          published_at: is_published ? new Date().toISOString() : null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
      toast.success("Article updated");
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (!isContentManager) {
    return (
      <div className="min-h-screen relative">
        <FirebaseBackground />
        <Navbar />
        <main className="container py-20 text-center">
          <h1 className="font-heading font-extrabold text-3xl text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground">You need content manager or admin privileges to access this page.</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (showEditor) {
    return (
      <ArticleEditor
        article={editingArticle}
        onClose={() => {
          setShowEditor(false);
          setEditingArticle(null);
          queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen relative">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <LayoutDashboard className="w-6 h-6 text-primary" />
            <h1 className="font-heading font-extrabold text-2xl text-foreground">CMS Dashboard</h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setEditingArticle(null);
                setShowEditor(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" /> New Article
            </button>
            <button
              onClick={async () => { await signOut(); navigate("/"); }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-muted text-muted-foreground text-sm font-semibold rounded-xl hover:bg-muted/80 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Articles", value: articles?.length || 0 },
            { label: "Published", value: articles?.filter((a) => a.is_published).length || 0 },
            { label: "Drafts", value: articles?.filter((a) => !a.is_published).length || 0 },
            { label: "Categories", value: new Set(articles?.map((a) => a.category_id)).size },
          ].map((stat) => (
            <div key={stat.label} className="bg-card rounded-xl border border-border border-t-2 border-t-[#20a6eb] p-5">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-heading font-extrabold text-foreground mt-1">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Articles table */}
        <div className="bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-4 font-heading font-semibold text-foreground">Title</th>
                  <th className="text-left p-4 font-heading font-semibold text-foreground hidden md:table-cell">Category</th>
                  <th className="text-left p-4 font-heading font-semibold text-foreground hidden sm:table-cell">Status</th>
                  <th className="text-right p-4 font-heading font-semibold text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
                ) : articles?.length === 0 ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No articles yet. Create your first one!</td></tr>
                ) : (
                  articles?.map((article) => (
                    <tr key={article.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <p className="font-medium text-foreground">{article.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{article.author_name || "—"}</p>
                      </td>
                      <td className="p-4 hidden md:table-cell text-muted-foreground">
                        {(article.categories as any)?.name || "—"}
                      </td>
                      <td className="p-4 hidden sm:table-cell">
                        <span className={`inline-flex px-2.5 py-1 text-xs font-bold rounded-md ${article.is_published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                          {article.is_published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => togglePublishMutation.mutate({ id: article.id, is_published: !article.is_published })}
                            className="p-2 text-muted-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors"
                            title={article.is_published ? "Unpublish" : "Publish"}
                          >
                            {article.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => { setEditingArticle(article); setShowEditor(true); }}
                            className="p-2 text-muted-foreground hover:text-primary rounded-lg hover:bg-accent transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm("Delete this article?")) deleteMutation.mutate(article.id);
                            }}
                            className="p-2 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
