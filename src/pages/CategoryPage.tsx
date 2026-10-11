import { useParams, Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Clock, ArrowLeft } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 9;

const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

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
            <div className="w-20 h-1 bg-[#20a6eb] rounded-full mt-4" />
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb]/40 overflow-hidden">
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
                  className="group flex flex-col bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] overflow-hidden hover:shadow-lg hover:shadow-[#20a6eb]/10 hover:border-[#20a6eb]/50 transition-all duration-300"
                >
                  {article.image_url && (
                    <div className="aspect-[4/3] overflow-hidden relative">
                      <img
                        src={article.image_url}
                        alt={article.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {category && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#20a6eb] text-white text-xs font-bold rounded-md shadow-sm">
                          {category.name}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-heading font-bold text-foreground leading-snug mb-3 group-hover:text-[#20a6eb] transition-colors">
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
          <div className="text-center py-20 bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb]">
            <h2 className="font-heading font-bold text-xl text-foreground mb-2">No articles yet</h2>
            <p className="text-muted-foreground">Check back soon for the latest news in this category.</p>
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-12">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) {
                        setSearchParams({ page: (page - 1).toString() });
                        window.scrollTo(0, 0);
                      }
                    }}
                    href={page > 1 ? `?page=${page - 1}` : "#"}
                    className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
                
                {[...Array(totalPages)].map((_, idx) => {
                  const pageNum = idx + 1;
                  // Show current, first, last, and pages adjacent to current
                  if (
                    pageNum === 1 || 
                    pageNum === totalPages || 
                    (pageNum >= page - 1 && pageNum <= page + 1)
                  ) {
                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink 
                          onClick={(e) => {
                            e.preventDefault();
                            setSearchParams({ page: pageNum.toString() });
                            window.scrollTo(0, 0);
                          }}
                          href={`?page=${pageNum}`}
                          isActive={page === pageNum}
                          className="cursor-pointer"
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  }
                  // Ellipsis
                  if (pageNum === page - 2 || pageNum === page + 2) {
                    return (
                      <PaginationItem key={pageNum}>
                        <span className="px-2 text-muted-foreground">...</span>
                      </PaginationItem>
                    );
                  }
                  return null;
                })}

                <PaginationItem>
                  <PaginationNext 
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) {
                        setSearchParams({ page: (page + 1).toString() });
                        window.scrollTo(0, 0);
                      }
                    }}
                    href={page < totalPages ? `?page=${page + 1}` : "#"}
                    className={page === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default CategoryPage;
