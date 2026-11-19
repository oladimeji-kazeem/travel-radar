import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { format } from "date-fns";
import { Clock, ArrowLeft, User } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import { ArticleComments } from "@/components/ArticleComments";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";

const ArticlePage = () => {
  const { slug } = useParams<{ slug: string }>();

  const { data: article, isLoading } = useQuery({
    queryKey: ["article", slug],
    queryFn: async () => {
      const { data, error } = await db
        .from("articles")
        .select("*, categories(name, slug)")
        .eq("slug", slug!)
        .eq("is_published", true)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  useEffect(() => {
    if (slug) {
      window.scrollTo(0, 0);
      
      // Increment view count via RPC
      const trackView = async () => {
        try {
          await db.rpc('increment_view_count', { article_slug: slug });
        } catch (error) {
          console.error("Failed to increment view count:", error);
        }
      };
      
      trackView();
    }
  }, [slug]);

  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: isBookmarked, isLoading: bookmarkLoading } = useQuery({
    queryKey: ["bookmark", article?.id],
    queryFn: async () => {
      if (!user || !article?.id) return false;
      const { data, error } = await db
        .from("bookmarks")
        .select("id")
        .eq("user_id", user.id)
        .eq("article_id", article.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!article?.id,
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to bookmark articles.");
      if (isBookmarked) {
        const { error } = await db
          .from("bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("article_id", article!.id);
        if (error) throw error;
        return false;
      } else {
        const { error } = await db
          .from("bookmarks")
          .insert({ user_id: user.id, article_id: article!.id });
        if (error) throw error;
        return true;
      }
    },
    onSuccess: (newValue) => {
      queryClient.invalidateQueries({ queryKey: ["bookmark", article?.id] });
      if (newValue) toast.success("Article saved to bookmarks!");
      else toast.success("Removed from bookmarks");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const { data: relatedArticles } = useQuery({
    queryKey: ["related-articles", article?.category_id, article?.id],
    queryFn: async () => {
      const { data, error } = await db
        .from("articles")
        .select("*, categories(name, slug)")
        .eq("is_published", true)
        .eq("category_id", article!.category_id!)
        .neq("id", article!.id)
        .order("published_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data;
    },
    enabled: !!article?.category_id && !!article?.id,
  });

  return (
    <div className="min-h-screen relative">
      {article && (
        <Helmet>
          <title>{article.seo_title || `${article.title} - Travel Radar`}</title>
          <meta name="description" content={article.seo_description || article.excerpt || ""} />
          {article.seo_keywords && <meta name="keywords" content={article.seo_keywords} />}
          <meta property="og:title" content={article.seo_title || article.title} />
          <meta property="og:description" content={article.seo_description || article.excerpt || ""} />
          {article.image_url && <meta property="og:image" content={article.image_url} />}
        </Helmet>
      )}
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8">
        <div className="max-w-3xl mx-auto">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          {isLoading ? (
            <div className="space-y-4">
              <div className="h-8 bg-muted rounded-lg animate-pulse w-3/4" />
              <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
              <div className="h-64 bg-muted rounded-2xl animate-pulse" />
            </div>
          ) : article ? (
            <ScrollReveal>
              <article>
                {article.categories && (
                  <Link
                    to={`/category/${(article.categories as any).slug}`}
                    className="inline-block px-3 py-1 bg-[#20a6eb] text-white text-xs font-bold rounded-md mb-4 hover:bg-[#20a6eb]/90 transition-colors"
                  >
                    {(article.categories as any).name}
                  </Link>
                )}
                <h1 className="font-heading font-extrabold text-3xl md:text-4xl text-foreground leading-tight mb-4">
                  {article.title}
                </h1>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8 justify-between">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <User className="w-4 h-4" />
                      {article.author_name || "Travel Radar"}
                    </span>
                    {article.published_at && (
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {format(new Date(article.published_at), "d MMM yyyy")}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => toggleBookmarkMutation.mutate()}
                    disabled={toggleBookmarkMutation.isPending || bookmarkLoading}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${
                      isBookmarked
                        ? "bg-[#20a6eb]/10 border-[#20a6eb]/30 text-[#20a6eb] hover:bg-[#20a6eb]/20"
                        : "bg-card border-border text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {isBookmarked ? (
                      <><BookmarkCheck className="w-4 h-4" /> Saved</>
                    ) : (
                      <><Bookmark className="w-4 h-4" /> Save</>
                    )}
                  </button>
                </div>
                {article.image_url && (
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="w-full rounded-2xl mb-8 object-cover max-h-[500px]"
                  />
                )}
                {article.excerpt && (
                  <p className="text-lg text-muted-foreground leading-relaxed mb-6 font-medium italic border-l-4 border-[#20a6eb] pl-4">
                    {article.excerpt}
                  </p>
                )}
                {article.content && /<[a-z][\s\S]*>/i.test(article.content) ? (
                  <div 
                    className="prose prose-lg max-w-none text-foreground leading-relaxed [&_img]:rounded-2xl [&_img]:my-8 [&_img]:w-full [&_img]:shadow-md [&_figure]:my-8 [&_figcaption]:text-xs [&_figcaption]:text-muted-foreground [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:italic [&_blockquote]:border-l-4 [&_blockquote]:border-[#20a6eb] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_blockquote]:my-6 [&_h1]:font-heading [&_h1]:font-bold [&_h1]:text-3xl [&_h1]:mt-10 [&_h1]:mb-4 [&_h2]:font-heading [&_h2]:font-bold [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-4 [&_h3]:font-heading [&_h3]:font-semibold [&_h3]:text-xl [&_h3]:mt-6 [&_h3]:mb-3 [&_h4]:font-heading [&_h4]:font-semibold [&_h4]:text-lg [&_h4]:mt-4 [&_h4]:mb-2 [&_p]:mb-5 [&_p]:text-base [&_p]:md:text-lg [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-6 [&_li]:mb-1.5 [&_a]:text-[#20a6eb] [&_a]:underline hover:[&_a]:opacity-80 [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-2xl [&_iframe]:my-8 [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:my-6 [&_pre]:overflow-x-auto [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm"
                    dangerouslySetInnerHTML={{ __html: article.content }}
                  />
                ) : (
                  <div className="prose prose-lg max-w-none text-foreground leading-relaxed whitespace-pre-wrap">
                    {article.content}
                  </div>
                )}

                <ArticleComments articleId={article.id} />
              </article>
            </ScrollReveal>
          ) : (
            <div className="text-center py-20">
              <h2 className="font-heading font-bold text-2xl text-foreground mb-2">Article not found</h2>
              <p className="text-muted-foreground">The article you're looking for doesn't exist.</p>
            </div>
          )}
        </div>

        {/* Related Articles */}
        {relatedArticles && relatedArticles.length > 0 && (
          <div className="max-w-3xl mx-auto mt-16">
            <ScrollReveal>
              <h2 className="font-heading font-extrabold text-2xl text-foreground flex items-center gap-3 mb-6">
                <span className="w-1.5 h-7 bg-[#20a6eb] rounded-full" />
                Related Articles
              </h2>
            </ScrollReveal>
            <div className="grid sm:grid-cols-3 gap-5">
              {relatedArticles.map((related, i) => (
                <ScrollReveal key={related.id} delay={i * 0.1}>
                  <Link
                    to={`/article/${related.slug}`}
                    className="group flex flex-col bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] overflow-hidden hover:shadow-lg hover:shadow-[#20a6eb]/10 hover:border-[#20a6eb]/50 transition-all duration-300"
                  >
                    {related.image_url && (
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={related.image_url}
                          alt={related.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="font-heading font-bold text-sm text-foreground leading-snug group-hover:text-[#20a6eb] transition-colors line-clamp-2">
                        {related.title}
                      </h3>
                      {related.published_at && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(related.published_at), "d MMM yyyy")}
                        </p>
                      )}
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ArticlePage;
