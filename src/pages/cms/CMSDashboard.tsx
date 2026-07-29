import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Plus, Edit, Trash2, LayoutDashboard } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const CMSDashboard = () => {
  const { user, isContentManager, isAuthor } = useAuth();
  const queryClient = useQueryClient();
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [newTopic, setNewTopic] = useState({ title: '', description: '', category_id: '', deadline_hours: 48 });
  const [showTopicDialog, setShowTopicDialog] = useState(false);

  // Queries
  const { data: articles, isLoading: articlesLoading } = useQuery({
    queryKey: ["cms-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(name), topics(deadline_hours, claimed_at), profiles!articles_author_id_fkey(missed_deadlines_count)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: isAuthor,
  });

  const { data: topics, isLoading: topicsLoading } = useQuery({
    queryKey: ["cms-topics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("*, categories(name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: isAuthor,
  });

  // Reclaim expired topics implicitly
  useEffect(() => {
    if (isAuthor) {
      supabase.rpc('reclaim_expired_topics').then(({ data, error }) => {
        if (!error && data && data > 0) {
          queryClient.invalidateQueries({ queryKey: ["cms-topics"] });
          queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
          toast.warning(`${data} expired topics were reclaimed.`);
        }
      });
    }
  }, [isAuthor]);

  // Mutations
  const createTopicMutation = useMutation({
    mutationFn: async (topic: any) => {
      const { error } = await supabase.from("topics").insert({
        title: topic.title,
        description: topic.description,
        category_id: topic.category_id || null,
        deadline_hours: topic.deadline_hours,
        created_by: user?.id,
        status: "available"
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms-topics"] });
      toast.success("Topic created successfully");
      setShowTopicDialog(false);
      setNewTopic({ title: '', description: '', category_id: '', deadline_hours: 48 });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const claimTopicMutation = useMutation({
    mutationFn: async (topic: any) => {
      // 1. Claim topic
      const { error: topicError } = await supabase
        .from("topics")
        .update({ status: "claimed", claimed_by: user?.id, claimed_at: new Date().toISOString() })
        .eq("id", topic.id);
      if (topicError) throw topicError;

      // 2. Create draft article
      const { data: article, error: articleError } = await supabase
        .from("articles")
        .insert({
          title: topic.title,
          slug: topic.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now(),
          category_id: topic.category_id,
          topic_id: topic.id,
          author_id: user?.id,
          author_name: user?.user_metadata?.full_name || user?.email,
          status: "draft",
          is_published: false
        })
        .select()
        .single();
        
      if (articleError) throw articleError;
      return article;
    },
    onSuccess: (article) => {
      queryClient.invalidateQueries({ queryKey: ["cms-topics"] });
      queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
      toast.success("Topic claimed! You can now start drafting.");
      setEditingArticle(article);
      setShowEditor(true);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
      toast.success("Article deleted");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("articles")
        .update({
          status,
          is_published: status === "published",
          published_at: status === "published" ? new Date().toISOString() : null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
      toast.success("Article status updated");
    },
    onError: (err: any) => toast.error(err.message),
  });

  if (!isAuthor) {
    return (
      <div className="min-h-screen relative flex flex-col">
        <FirebaseBackground />
        <Navbar />
        <main className="flex-1 container py-20 text-center">
          <h1 className="font-heading font-extrabold text-3xl text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground">You need Author or Content Manager privileges to access the CMS.</p>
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
          queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
        }}
      />
    );
  }

  // Derived lists
  const availableTopics = topics?.filter(t => t.status === 'available') || [];
  const myDrafts = articles?.filter(a => a.author_id === user?.id && (a.status === 'draft' || a.status === 'rejected')) || [];
  const pendingReview = articles?.filter(a => a.status === 'pending') || [];
  const publishedArticles = articles?.filter(a => a.status === 'published') || [];

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />
      <main className="flex-1 container py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <LayoutDashboard className="w-6 h-6 text-primary" />
            <h1 className="font-heading font-extrabold text-2xl text-foreground">CMS Dashboard</h1>
          </div>
          <div className="flex gap-3">
            {isContentManager && (
              <Dialog open={showTopicDialog} onOpenChange={setShowTopicDialog}>
                <DialogTrigger asChild>
                  <button className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity">
                    <Plus className="w-4 h-4" /> New Topic
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add to Topic Pool</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="text-sm font-medium">Title</label>
                      <input type="text" value={newTopic.title} onChange={e => setNewTopic({...newTopic, title: e.target.value})} className="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Description</label>
                      <textarea value={newTopic.description} onChange={e => setNewTopic({...newTopic, description: e.target.value})} className="w-full mt-1 p-2 border rounded" rows={3} />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Deadline (Hours)</label>
                      <input type="number" value={newTopic.deadline_hours} onChange={e => setNewTopic({...newTopic, deadline_hours: parseInt(e.target.value)})} className="w-full mt-1 p-2 border rounded" />
                    </div>
                    <button onClick={() => createTopicMutation.mutate(newTopic)} disabled={createTopicMutation.isPending} className="w-full py-2 bg-primary text-primary-foreground font-semibold rounded">
                      {createTopicMutation.isPending ? "Creating..." : "Create Topic"}
                    </button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            <button
              onClick={() => {
                setEditingArticle(null);
                setShowEditor(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" /> New Article
            </button>
          </div>
        </div>

        <Tabs defaultValue="topics" className="w-full">
          <TabsList className="mb-8 p-1 bg-muted rounded-xl inline-flex h-auto w-full md:w-auto">
            <TabsTrigger value="topics" className="px-6 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">Topic Pool ({availableTopics.length})</TabsTrigger>
            <TabsTrigger value="drafts" className="px-6 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">My Drafts ({myDrafts.length})</TabsTrigger>
            {isContentManager && (
              <TabsTrigger value="pending" className="px-6 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">Pending Review ({pendingReview.length})</TabsTrigger>
            )}
            <TabsTrigger value="published" className="px-6 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">Published ({publishedArticles.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="topics">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topicsLoading ? (
                <p>Loading topics...</p>
              ) : availableTopics.length === 0 ? (
                <div className="col-span-full p-8 text-center bg-card rounded-2xl border border-border">
                  <p className="text-muted-foreground">No available topics right now.</p>
                </div>
              ) : (
                availableTopics.map(topic => (
                  <div key={topic.id} className="bg-card rounded-2xl border border-border p-6 flex flex-col">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <h3 className="font-heading font-bold text-lg">{topic.title}</h3>
                      <span className="shrink-0 text-xs font-semibold px-2 py-1 bg-primary/10 text-primary rounded-md">
                        {topic.categories?.name || 'Uncategorized'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4 flex-1">{topic.description}</p>
                    <div className="flex justify-between items-center mb-4 text-xs font-medium text-muted-foreground">
                      <span>Deadline: {topic.deadline_hours}h</span>
                    </div>
                    <button
                      onClick={() => claimTopicMutation.mutate(topic)}
                      className="w-full py-2.5 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-semibold rounded-xl transition-colors"
                    >
                      Claim Topic & Write
                    </button>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="drafts">
             <ArticleTable 
               articles={myDrafts} 
               loading={articlesLoading} 
               onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
               onDelete={(id: string) => deleteMutation.mutate(id)}
               onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
               isContentManager={isContentManager}
             />
          </TabsContent>

          {isContentManager && (
            <TabsContent value="pending">
              <ArticleTable 
               articles={pendingReview} 
               loading={articlesLoading} 
               onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
               onDelete={(id: string) => deleteMutation.mutate(id)}
               onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
               isContentManager={isContentManager}
             />
            </TabsContent>
          )}

          <TabsContent value="published">
            <ArticleTable 
               articles={publishedArticles} 
               loading={articlesLoading} 
               onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
               onDelete={(id: string) => deleteMutation.mutate(id)}
               onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
               isContentManager={isContentManager}
             />
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

const ArticleTable = ({ articles, loading, onEdit, onDelete, onStatusChange, isContentManager }: any) => {
  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden">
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
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : articles.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No articles found.</td></tr>
            ) : (
              articles.map((article: any) => (
                <tr key={article.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="p-4">
                    <p className="font-medium text-foreground">{article.title}</p>
                    <div className="text-xs text-muted-foreground mt-0.5 space-x-2">
                       <span>{article.author_name || "—"}</span>
                       {article.topics?.claimed_at && article.topics?.deadline_hours && article.status === 'draft' && (
                         <span className="text-orange-500 bg-orange-100 px-1.5 rounded">
                           Due in {Math.max(0, Math.round(article.topics.deadline_hours - (Date.now() - new Date(article.topics.claimed_at).getTime()) / (1000 * 60 * 60)))}h
                         </span>
                       )}
                       {isContentManager && article.profiles?.missed_deadlines_count > 0 && (
                         <span className="text-red-500 bg-red-100 px-1.5 rounded" title="Missed deadlines">
                           {article.profiles.missed_deadlines_count} Strikes
                         </span>
                       )}
                    </div>
                  </td>
                  <td className="p-4 hidden md:table-cell text-muted-foreground">
                    {article.categories?.name || "—"}
                  </td>
                  <td className="p-4 hidden sm:table-cell">
                    <StatusBadge status={article.status} />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      {article.status === 'draft' && (
                         <button onClick={() => onStatusChange(article.id, 'pending')} className="px-3 py-1.5 text-xs font-semibold bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200">Submit Review</button>
                      )}
                      {article.status === 'pending' && isContentManager && (
                         <>
                           <button onClick={() => onStatusChange(article.id, 'published')} className="px-3 py-1.5 text-xs font-semibold bg-green-100 text-green-700 rounded-lg hover:bg-green-200">Approve</button>
                           <button onClick={() => onStatusChange(article.id, 'rejected')} className="px-3 py-1.5 text-xs font-semibold bg-red-100 text-red-700 rounded-lg hover:bg-red-200">Reject</button>
                         </>
                      )}
                      {article.status === 'published' && isContentManager && (
                        <button onClick={() => onStatusChange(article.id, 'draft')} className="px-3 py-1.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200">Unpublish</button>
                      )}

                      <button onClick={() => onEdit(article)} className="p-2 text-muted-foreground hover:text-primary rounded-lg hover:bg-accent ml-2">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => { if(confirm("Delete article?")) onDelete(article.id); }} className="p-2 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10">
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
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  switch (status) {
    case 'published': return <span className="inline-flex px-2.5 py-1 text-xs font-bold rounded-md bg-green-100 text-green-700">Published</span>;
    case 'pending': return <span className="inline-flex px-2.5 py-1 text-xs font-bold rounded-md bg-blue-100 text-blue-700">Pending</span>;
    case 'rejected': return <span className="inline-flex px-2.5 py-1 text-xs font-bold rounded-md bg-red-100 text-red-700">Rejected</span>;
    default: return <span className="inline-flex px-2.5 py-1 text-xs font-bold rounded-md bg-amber-100 text-amber-700">Draft</span>;
  }
}

export default CMSDashboard;
