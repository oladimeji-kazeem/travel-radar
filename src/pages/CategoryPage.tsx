import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Clock, ArrowLeft } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";

const ITEMS_PER_PAGE = 9;

const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState(1);

  const { data: category } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("slug", slug!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  const { data: articlesData, isLoading } = useQuery({
    queryKey: ["category-articles", category?.id, page],
    queryFn: async () => {
      const from = (page - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      const { data, count, error } = await supabase
        .from("articles")
        .select("*", { count: "exact" })
        .eq("category_id", category!.id)
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return { articles: data, count };
    },
    enabled: !!category?.id,
  });

  const articles = articlesData?.articles;
  const totalPages = Math.ceil((articlesData?.count || 0) / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen relative">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <ScrollReveal>
          <div className="mb-10">
            <h1 className="font-heading font-extrabold text-3xl md:text-4xl text-foreground mb-2">
              {category?.name || "Category"}
            </h1>
            {category?.description && (
              <p className="text-muted-foreground text-lg">{category.description}</p>
            )}
            <div className="w-20 h-1 bg-primary rounded-full mt-4" />
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-2xl border border-border overflow-hidden">
                <div className="aspect-[4/3] bg-muted animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-muted rounded animate-pulse w-1/3" />
                  <div className="h-5 bg-muted rounded animate-pulse" />
                  <div className="h-4 bg-muted rounded animate-pulse w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : articles && articles.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article, i) => (
              <ScrollReveal key={article.id} delay={i * 0.1}>
                <Link
                  to={`/article/${article.slug}`}
                  className="group flex flex-col bg-card rounded-2xl border border-border overflow-hidden hover:shadow-lg hover:border-primary/20 transition-all duration-300"
                >
                  {article.image_url && (
                    <div className="aspect-[4/3] overflow-hidden">
                      <img
                        src={article.image_url}
                        alt={article.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-heading font-bold text-foreground leading-snug mb-3 group-hover:text-primary transition-colors">
                      {article.title}
                    </h3>
                    {article.excerpt && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{article.excerpt}</p>
                    )}
                    <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium">{article.author_name || "Travel Radar"}</span>
                      {article.published_at && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                          <Clock className="w-3 h-3" />
                          <span>{format(new Date(article.published_at), "d MMM yyyy")}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-card rounded-2xl border border-border">
            <h2 className="font-heading font-bold text-xl text-foreground mb-2">No articles yet</h2>
            <p className="text-muted-foreground">Check back soon for the latest news in this category.</p>
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-12 flex justify-center items-center gap-4">
            <button
              onClick={() => {
                setPage(p => Math.max(1, p - 1));
                window.scrollTo(0, 0);
              }}
              disabled={page === 1}
              className="px-4 py-2 bg-muted text-foreground text-sm font-semibold rounded-lg hover:bg-muted/80 disabled:opacity-50 transition-colors"
            >
              Previous
            </button>
            <span className="text-sm font-medium text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => {
                setPage(p => Math.min(totalPages, p + 1));
                window.scrollTo(0, 0);
              }}
              disabled={page === totalPages}
              className="px-4 py-2 bg-muted text-foreground text-sm font-semibold rounded-lg hover:bg-muted/80 disabled:opacity-50 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default CategoryPage;
