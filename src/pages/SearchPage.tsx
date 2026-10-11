import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Search, Clock, ArrowLeft } from "lucide-react";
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

const ITEMS_PER_PAGE = 10;

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [inputValue, setInputValue] = useState(initialQuery);
  const page = parseInt(searchParams.get("page") || "1", 10);

  const query = searchParams.get("q") || "";

  const { data: resultsData, isLoading } = useQuery({
    queryKey: ["search", query, page],
    queryFn: async () => {
      if (!query.trim()) return { data: [], count: 0 };
      const from = (page - 1) * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;
      const searchTerm = `%${query.trim()}%`;
      const { data, count, error } = await supabase
        .from("articles")
        .select("*, categories(name, slug)", { count: "exact" })
        .eq("is_published", true)
        .or(`title.ilike.${searchTerm},excerpt.ilike.${searchTerm},content.ilike.${searchTerm}`)
        .order("published_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return { data, count };
    },
    enabled: !!query.trim(),
  });

  const results = resultsData?.data;
  const totalPages = Math.ceil((resultsData?.count || 0) / ITEMS_PER_PAGE);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setSearchParams({ q: inputValue.trim(), page: "1" });
    }
  };

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  return (
    <div className="min-h-screen relative">
      <FirebaseBackground />
      <Navbar />
      <main className="container py-8 max-w-4xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <ScrollReveal>
          <div className="mb-10">
            <h1 className="font-heading font-extrabold text-3xl md:text-4xl text-foreground mb-6">
              Search Articles
            </h1>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 flex items-center bg-card border border-border rounded-xl px-4 gap-3 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/30 transition-all">
                <Search className="w-5 h-5 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Search for aviation news, airlines, travel..."
                  className="w-full py-3.5 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity shrink-0"
              >
                Search
              </button>
            </form>
          </div>
        </ScrollReveal>

        {query && (
          <ScrollReveal delay={0.1}>
            <p className="text-sm text-muted-foreground mb-6">
              {isLoading
                ? "Searching..."
                : results
                ? `${results.length} result${results.length !== 1 ? "s" : ""} for "${query}"`
                : ""}
            </p>
          </ScrollReveal>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex gap-5 p-5 bg-card rounded-2xl border border-border border-l-2 border-l-[#20a6eb]/40"
              >
                <div className="w-40 h-28 bg-muted rounded-xl animate-pulse shrink-0 hidden sm:block" />
                <div className="flex-1 space-y-3">
                  <div className="h-3 bg-muted rounded animate-pulse w-1/4" />
                  <div className="h-5 bg-muted rounded animate-pulse w-3/4" />
                  <div className="h-4 bg-muted rounded animate-pulse w-full" />
                  <div className="h-3 bg-muted rounded animate-pulse w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : results && results.length > 0 ? (
          <div className="space-y-4">
            {results.map((article, i) => (
              <ScrollReveal key={article.id} delay={i * 0.06}>
                <Link
                  to={`/article/${article.slug}`}
                  className="group flex gap-5 p-5 bg-card rounded-2xl border border-border border-l-2 border-l-[#20a6eb] hover:border-[#20a6eb]/50 hover:shadow-lg hover:shadow-[#20a6eb]/5 transition-all duration-300"
                >
                  {article.image_url && (
                    <div className="w-40 h-28 rounded-xl overflow-hidden shrink-0 hidden sm:block">
                      <img
                        src={article.image_url}
                        alt={article.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="flex flex-col flex-1 min-w-0">
                    {article.categories && (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#20a6eb] mb-1.5">
                        {(article.categories as any).name}
                      </span>
                    )}
                    <h3 className="font-heading font-bold text-foreground leading-snug mb-2 group-hover:text-[#20a6eb] transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                    {article.excerpt && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {article.excerpt}
                      </p>
                    )}
                    <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium">
                        {article.author_name || "Travel Radar"}
                      </span>
                      {article.published_at && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                          <Clock className="w-3 h-3" />
                          <span>
                            {format(
                              new Date(article.published_at),
                              "d MMM yyyy"
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        ) : query ? (
          <ScrollReveal>
            <div className="text-center py-20 bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb]">
              <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h2 className="font-heading font-bold text-xl text-foreground mb-2">
                No results found
              </h2>
              <p className="text-muted-foreground">
                Try different keywords or browse our{" "}
                <Link to="/" className="text-[#20a6eb] hover:underline">
                  latest articles
                </Link>
                .
              </p>
            </div>
          </ScrollReveal>
        ) : (
          <ScrollReveal>
            <div className="text-center py-20 bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb]">
              <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h2 className="font-heading font-bold text-xl text-foreground mb-2">
                Start searching
              </h2>
              <p className="text-muted-foreground">
                Enter a keyword to find articles across all categories.
              </p>
            </div>
          </ScrollReveal>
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
                        setSearchParams({ q: query, page: (page - 1).toString() });
                        window.scrollTo(0, 0);
                      }
                    }}
                    href={page > 1 ? `?q=${query}&page=${page - 1}` : "#"}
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
                            setSearchParams({ q: query, page: pageNum.toString() });
                            window.scrollTo(0, 0);
                          }}
                          href={`?q=${query}&page=${pageNum}`}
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
                        setSearchParams({ q: query, page: (page + 1).toString() });
                        window.scrollTo(0, 0);
                      }
                    }}
                    href={page < totalPages ? `?q=${query}&page=${page + 1}` : "#"}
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

export default SearchPage;
