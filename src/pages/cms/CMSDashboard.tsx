import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash2,
  LayoutDashboard,
  Eye,
  BookOpen,
  Clock,
  AlertTriangle,
  Users,
  TrendingUp,
  FileText,
  MessageSquare
} from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { RadarDeskHandbook } from "@/components/admin/RadarDeskHandbook";
import { sendArticleStatusNotification } from "@/services/notifications";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  ResponsiveContainer,
  Cell
} from "recharts";

const ITEMS_PER_PAGE = 20;

const CMSDashboard = () => {
  const { user, isAdmin, isContentManager, isRegionalEditor, isAuthor, roles } = useAuth();
  const queryClient = useQueryClient();
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [newTopic, setNewTopic] = useState({ title: '', description: '', category_id: '', deadline_hours: 48 });
  const [showTopicDialog, setShowTopicDialog] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || "drafts");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const urlTab = searchParams.get("tab");
    if (urlTab && urlTab !== activeTab) {
      setActiveTab(urlTab);
      setPage(1);
    } else if (!urlTab && activeTab === "analytics") {
      setActiveTab("drafts");
      setPage(1);
    }
  }, [searchParams]);

  // Determine user role badge label
  const getRoleLabel = () => {
    if (roles.includes("admin")) return "Administrator";
    if (roles.includes("duty_editor") || roles.includes("regional_editor")) return "Duty Editor";
    if (roles.includes("editorial_ops") || roles.includes("content_manager")) return "Editorial Ops";
    if (roles.includes("editor")) return "Duty Editor";
    if (roles.includes("reporter") || roles.includes("author") || roles.includes("writer")) return "Reporter";
    return "Staff";
  };

  // Queries for Articles/Topics table
  const { data: articlesData, isLoading: articlesLoading } = useQuery({
    queryKey: ["cms-articles", activeTab, page],
    queryFn: async () => {
      if (activeTab === "topics" || activeTab === "handbook" || activeTab === "analytics") return { data: [], count: 0 };

      const from = (page - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;

      let query = db
        .from("articles")
        .select("*, categories(name), topics(deadline_hours, claimed_at), profiles!articles_author_id_fkey(missed_deadlines_count)", { count: "exact" })
        .order("created_at", { ascending: false });

      if (activeTab === "drafts") {
        query = query.eq("author_id", user?.id).in("status", ["draft", "rejected"]);
      } else if (activeTab === "pending") {
        if (!isContentManager && !isRegionalEditor) {
          query = query.eq("author_id", user?.id).eq("status", "pending");
        } else {
          query = query.eq("status", "pending");
        }
      } else if (activeTab === "published") {
        if (!isContentManager && !isRegionalEditor) {
          query = query.eq("author_id", user?.id).eq("status", "published");
        } else {
          query = query.eq("status", "published");
        }
      }

      const { data, count, error } = await query.range(from, to);
      if (error) throw error;
      return { data: data || [], count: count || 0 };
    },
    enabled: isAuthor && activeTab !== "topics" && activeTab !== "handbook" && activeTab !== "analytics" && !!user?.id,
  });

  const { data: topicsData, isLoading: topicsLoading } = useQuery({
    queryKey: ["cms-topics", page],
    queryFn: async () => {
      const from = (page - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      const { data, count, error } = await db
        .from("topics")
        .select("*, categories(name)", { count: "exact" })
        .eq("status", "available")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return { data: data || [], count: count || 0 };
    },
    enabled: isAuthor && activeTab === "topics",
  });

  // Self-Assessment / Assessment Metrics Query
  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ["cms-dashboard-metrics", user?.id, isContentManager, isRegionalEditor],
    queryFn: async () => {
      if (!user) return null;

      const isManager = isContentManager || isRegionalEditor;

      if (!isManager) {
        // Fetch Author's own metrics
        const { data: articles, error } = await db
          .from("articles")
          .select("views, status, title")
          .eq("author_id", user.id);

        if (error) throw error;

        const { data: profile, error: profileError } = await db
          .from("profiles")
          .select("missed_deadlines_count")
          .eq("user_id", user.id)
          .single();

        const missedDeadlines = profileError ? 0 : (profile?.missed_deadlines_count || 0);

        const totalViews = articles?.reduce((acc, a) => acc + (a.views || 0), 0) || 0;
        const publishedCount = articles?.filter(a => a.status === "published").length || 0;
        const pendingCount = articles?.filter(a => a.status === "pending").length || 0;
        const draftCount = articles?.filter(a => a.status === "draft").length || 0;

        // Chart data: top 5 articles by views
        const chartData = (articles || [])
          .sort((a, b) => (b.views || 0) - (a.views || 0))
          .slice(0, 5)
          .map(a => ({
            name: a.title.length > 15 ? a.title.slice(0, 15) + "..." : a.title,
            Views: a.views || 0
          }));

        return {
          totalViews,
          publishedCount,
          pendingCount,
          draftCount,
          missedDeadlines,
          chartData,
          isManager: false
        };
      } else {
        // Fetch Manager Platform-wide metrics
        const { data: articles, error } = await db
          .from("articles")
          .select("views, status, categories(name)");

        if (error) throw error;

        const totalViews = articles?.reduce((acc, a) => acc + (a.views || 0), 0) || 0;
        const totalArticles = articles?.length || 0;
        const pendingCount = articles?.filter(a => a.status === "pending").length || 0;

        // Get count of registered reporters
        const { count: authorsCount, error: authErr } = await db
          .from("user_roles")
          .select("*", { count: "exact", head: true })
          .in("role", ["reporter", "author"]);

        const totalAuthors = authErr ? 0 : (authorsCount || 0);

        // Chart data: articles per category
        const categoryMap: { [key: string]: number } = {};
        articles?.forEach(a => {
          const catName = a.categories?.name || "Uncategorized";
          categoryMap[catName] = (categoryMap[catName] || 0) + 1;
        });

        const chartData = Object.entries(categoryMap).map(([name, count]) => ({
          name: name.length > 12 ? name.slice(0, 12) + "..." : name,
          Articles: count
        }));

        return {
          totalViews,
          totalArticles,
          pendingCount,
          totalAuthors,
          chartData,
          isManager: true
        };
      }
    },
    enabled: !!user?.id,
  });

  const categoriesQuery = useQuery({
    queryKey: ["editor-categories"],
    queryFn: async () => {
      const { data, error } = await db.from("categories").select("id, name").order("name");
      if (error) throw error;
      return data;
    }
  });

  // Derived data
  const articles = articlesData?.data || [];
  const articlesCount = articlesData?.count || 0;

  const topics = topicsData?.data || [];
  const topicsCount = topicsData?.count || 0;

  const totalPages = Math.ceil((activeTab === "topics" ? topicsCount : articlesCount) / ITEMS_PER_PAGE);

  // Reclaim expired topics implicitly
  useEffect(() => {
    if (isAuthor) {
      db.rpc('reclaim_expired_topics').then(({ data, error }) => {
        if (!error && data && data > 0) {
          queryClient.invalidateQueries({ queryKey: ["cms-topics"] });
          queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
          queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
          toast.warning(`${data} expired topics were reclaimed.`);
        }
      });
    }
  }, [isAuthor]);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    setPage(1);
  };

  // Mutations
  const createTopicMutation = useMutation({
    mutationFn: async (topic: any) => {
      const { error } = await db.from("topics").insert({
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
      queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
      toast.success("Topic created successfully");
      setShowTopicDialog(false);
      setNewTopic({ title: '', description: '', category_id: '', deadline_hours: 48 });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const claimTopicMutation = useMutation({
    mutationFn: async (topic: any) => {
      const { error: topicError } = await db
        .from("topics")
        .update({ status: "claimed", claimed_by: user?.id, claimed_at: new Date().toISOString() })
        .eq("id", topic.id);
      if (topicError) throw topicError;

      const { data: article, error: articleError } = await db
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
      queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
      toast.success("Topic claimed! You can now start drafting.");
      setEditingArticle(article);
      setShowEditor(true);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
      queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
      toast.success("Article deleted");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      const { error } = await db
        .from("articles")
        .update({
          status,
          is_published: status === "published",
          published_at: status === "published" ? new Date().toISOString() : null,
        })
        .eq("id", id);
      if (error) throw error;

      // Trigger Office 365 SMTP email notification on approval or rejection
      const targetArticle = articles?.find(a => a.id === id);
      if (status === "published" || status === "rejected") {
        sendArticleStatusNotification({
          articleId: id,
          status: status as "published" | "rejected",
          rejectionReason: rejectionReason || "Editorial revisions requested before publication.",
          articleTitle: targetArticle?.title || "Article",
          articleSlug: targetArticle?.slug || "",
          authorName: targetArticle?.author_name || "Writer",
          editorName: user?.user_metadata?.full_name || user?.email || "RadarDesk Editorial Desk"
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
      queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
      toast.success("Article status updated");
    },
    onError: (err: any) => toast.error(err.message),
  });


  if (showEditor) {
    return (
      <ArticleEditor
        article={editingArticle}
        onClose={() => {
          setShowEditor(false);
          setEditingArticle(null);
          queryClient.invalidateQueries({ queryKey: ["cms-articles"] });
          queryClient.invalidateQueries({ queryKey: ["cms-dashboard-metrics"] });
        }}
      />
    );
  }

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="mt-8">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={(e) => {
                  e.preventDefault();
                  if (page > 1) setPage(p => p - 1);
                }}
                href="#"
                className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
              />
            </PaginationItem>

            <PaginationItem>
              <span className="text-sm font-medium text-muted-foreground px-4">
                Page {page} of {totalPages}
              </span>
            </PaginationItem>

            <PaginationItem>
              <PaginationNext
                onClick={(e) => {
                  e.preventDefault();
                  if (page < totalPages) setPage(p => p + 1);
                }}
                href="#"
                className={page === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    );
  };

  return (
    <div className="min-h-screen relative flex flex-col">
      <FirebaseBackground />
      <Navbar />
      <main className="flex-1 container py-8">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                {getRoleLabel()}
              </span>
            </div>
            <h1 className="font-heading font-extrabold text-3xl text-foreground flex items-center gap-2">
              <LayoutDashboard className="w-8 h-8 text-primary" />
              Writer's Portal Dashboard
            </h1>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-3">
              {(isContentManager || isRegionalEditor) && (
                <Dialog open={showTopicDialog} onOpenChange={setShowTopicDialog}>
                  <DialogTrigger asChild>
                    <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#20a6eb] text-white text-sm font-semibold rounded-xl hover:bg-[#20a6eb]/90 shadow-sm shadow-[#20a6eb]/25 transition-all">
                      <Plus className="w-4 h-4" /> Topic Suggestion
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add Topic Suggestion to Pool</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Title</label>
                        <input type="text" value={newTopic.title} onChange={e => setNewTopic({ ...newTopic, title: e.target.value })} className="w-full p-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary" placeholder="Topic title" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Description</label>
                        <textarea value={newTopic.description} onChange={e => setNewTopic({ ...newTopic, description: e.target.value })} className="w-full p-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary" rows={3} placeholder="Describe the requirements for this topic" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Category</label>
                          <select
                            value={newTopic.category_id}
                            onChange={e => setNewTopic({ ...newTopic, category_id: e.target.value })}
                            className="w-full p-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary"
                          >
                            <option value="">Select Category</option>
                            {categoriesQuery.data?.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase text-muted-foreground block mb-1">Deadline (Hours)</label>
                          <input type="number" value={newTopic.deadline_hours} onChange={e => setNewTopic({ ...newTopic, deadline_hours: parseInt(e.target.value) || 48 })} className="w-full p-2.5 bg-muted/50 border border-border rounded-xl text-sm outline-none focus:ring-1 focus:ring-primary" />
                        </div>
                      </div>
                      <button onClick={() => createTopicMutation.mutate(newTopic)} disabled={createTopicMutation.isPending} className="w-full py-2.5 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-opacity">
                        {createTopicMutation.isPending ? "Creating..." : "Create Topic"}
                      </button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
              {isAuthor && (
                <button
                  onClick={() => {
                    setEditingArticle(null);
                    setShowEditor(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#20a6eb] text-white text-sm font-bold rounded-xl hover:bg-[#20a6eb]/90 transition-all shadow-md shadow-[#20a6eb]/25"
                >
                  <Plus className="w-4 h-4" /> New Article
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                handleTabChange("handbook");
                if (searchParams.get("tab")) setSearchParams({});
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                activeTab === "handbook"
                  ? "text-[#20a6eb] underline"
                  : "text-[#20a6eb] hover:underline"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>RadarDesk Handbook &amp; AP Style</span>
            </button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(val) => { handleTabChange(val); if (searchParams.get("tab")) setSearchParams({}); }} className="w-full">
          <TabsList className="mb-8 p-1 bg-muted rounded-xl inline-flex h-auto w-full md:w-auto overflow-x-auto">
            <TabsTrigger value="drafts" className="px-5 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">My Drafts</TabsTrigger>
            <TabsTrigger value="pending" className="px-5 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">Pending Review</TabsTrigger>
            <TabsTrigger value="published" className="px-5 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">Published Stories</TabsTrigger>
            <TabsTrigger value="topics" className="px-5 py-2.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm text-[#20a6eb] font-bold">Topic Pool</TabsTrigger>
          </TabsList>

          <TabsContent value="analytics">
            {metricsLoading && (
              <div className="p-8 text-center text-muted-foreground">Loading analytics...</div>
            )}

            {!metricsLoading && !metrics && (
              <div className="p-8 text-center text-red-500 bg-red-500/10 rounded-2xl border border-red-500/20">
                Failed to load analytics data. Please check permissions or try again.
              </div>
            )}

            {/* Dashboard Metrics Assessment Section */}
            {!metricsLoading && metrics && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="lg:col-span-2 grid grid-cols-2 gap-4">
                  {/* Author Dashboard View */}
                  {!metrics.isManager ? (
                    <>
                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                          <Eye className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Your Article Views</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.totalViews.toLocaleString()}</h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                          <BookOpen className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Published Work</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.publishedCount} <span className="text-xs font-normal text-muted-foreground">articles</span></h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Awaiting Review</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.pendingCount}</h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${metrics.missedDeadlines > 0 ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>
                          <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Missed Deadlines</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.missedDeadlines} <span className="text-xs font-normal text-muted-foreground">strikes</span></h4>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Manager Dashboard View */
                    <>
                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                          <Eye className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Platform Total Views</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.totalViews.toLocaleString()}</h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Total Articles</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.totalArticles}</h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Needs Review</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.pendingCount}</h4>
                        </div>
                      </div>

                      <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
                        <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase">Registered Reporters</p>
                          <h4 className="text-2xl font-black mt-1 text-foreground">{metrics.totalAuthors}</h4>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Assessment Bar Chart */}
                <div className="bg-card/50 border border-border border-t-2 border-t-[#20a6eb] rounded-2xl p-5 flex flex-col justify-between hover:shadow-sm transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      {!metrics.isManager ? "Top Article Views" : "Articles by Category"}
                    </h3>
                  </div>
                  <div className="h-32 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.chartData}>
                        <XAxis dataKey="name" stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#888888" fontSize={10} tickLine={false} axisLine={false} />
                        <ChartTooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                          labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                        />
                        <Bar
                          dataKey={!metrics.isManager ? "Views" : "Articles"}
                          radius={[4, 4, 0, 0]}
                        >
                          {(metrics.chartData || []).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={`hsl(var(--primary) / ${1 - (index * 0.15)})`} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="topics">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topicsLoading ? (
                <p>Loading topics...</p>
              ) : topics.length === 0 ? (
                <div className="col-span-full p-8 text-center bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb]">
                  <p className="text-muted-foreground">No available topics right now.</p>
                </div>
              ) : (
                topics.map(topic => (
                  <div key={topic.id} className="bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] p-6 flex flex-col hover:border-[#20a6eb]/50 transition-colors">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <h3 className="font-heading font-bold text-lg leading-tight">{topic.title}</h3>
                      <span className="shrink-0 text-xs font-semibold px-2 py-1 bg-[#20a6eb]/10 text-[#20a6eb] rounded-md">
                        {topic.categories?.name || 'Uncategorized'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4 flex-1">{topic.description}</p>
                    <div className="flex justify-between items-center mb-4 text-xs font-medium text-muted-foreground">
                      <span>Deadline: {topic.deadline_hours}h</span>
                    </div>
                    <button
                      onClick={() => claimTopicMutation.mutate(topic)}
                      className="w-full py-2.5 bg-[#20a6eb]/10 text-[#20a6eb] hover:bg-[#20a6eb] hover:text-white font-semibold rounded-xl transition-all"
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
              articles={articles}
              loading={articlesLoading}
              onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
              onDelete={(id: string) => deleteMutation.mutate(id)}
              onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
              isManager={isContentManager || isRegionalEditor}
            />
          </TabsContent>

          <TabsContent value="pending">
            <ArticleTable
              articles={articles}
              loading={articlesLoading}
              onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
              onDelete={(id: string) => deleteMutation.mutate(id)}
              onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
              isManager={isContentManager || isRegionalEditor}
            />
          </TabsContent>

          <TabsContent value="published">
            <ArticleTable
              articles={articles}
              loading={articlesLoading}
              onEdit={(a: any) => { setEditingArticle(a); setShowEditor(true); }}
              onDelete={(id: string) => deleteMutation.mutate(id)}
              onStatusChange={(id: string, status: string) => updateStatusMutation.mutate({ id, status })}
              isManager={isContentManager || isRegionalEditor}
            />
          </TabsContent>

          <TabsContent value="handbook">
            <RadarDeskHandbook />
          </TabsContent>
        </Tabs>

        {renderPagination()}
      </main>
      <Footer />
    </div>
  );
};

const ArticleTable = ({ articles, loading, onEdit, onDelete, onStatusChange, isManager }: any) => {
  return (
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
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
            ) : articles.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No articles found.</td></tr>
            ) : (
              articles.map((article: any) => (
                <tr key={article.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">{article.title}</p>
                      {article.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-md border border-rose-200/60">
                          <MessageSquare className="w-3 h-3" /> Revisions Needed
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 space-x-2">
                      <span>{article.author_name || "—"}</span>
                      {article.topics?.claimed_at && article.topics?.deadline_hours && article.status === 'draft' && (
                        <span className="text-orange-500 bg-orange-100 px-1.5 rounded">
                          Due in {Math.max(0, Math.round(article.topics.deadline_hours - (Date.now() - new Date(article.topics.claimed_at).getTime()) / (1000 * 60 * 60)))}h
                        </span>
                      )}
                      {isManager && article.profiles?.missed_deadlines_count > 0 && (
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
                      {(article.status === 'draft' || article.status === 'rejected') && (
                        <button onClick={() => onStatusChange(article.id, 'pending')} className="px-3 py-1.5 text-xs font-semibold bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200">Submit Review</button>
                      )}
                      {article.status === 'pending' && isManager && (
                        <>
                          <button onClick={() => onStatusChange(article.id, 'published')} className="px-3 py-1.5 text-xs font-semibold bg-green-100 text-green-700 rounded-lg hover:bg-green-200">Approve</button>
                          <button onClick={() => onStatusChange(article.id, 'rejected')} className="px-3 py-1.5 text-xs font-semibold bg-red-100 text-red-700 rounded-lg hover:bg-red-200">Reject</button>
                        </>
                      )}
                      {article.status === 'published' && isManager && (
                        <button onClick={() => onStatusChange(article.id, 'draft')} className="px-3 py-1.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200">Unpublish</button>
                      )}

                      <button onClick={() => onEdit(article)} className="p-2 text-muted-foreground hover:text-primary rounded-lg hover:bg-accent ml-2">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => { if (confirm("Delete article?")) onDelete(article.id); }} className="p-2 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10">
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
