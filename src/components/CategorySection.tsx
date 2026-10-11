import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Clock, ChevronRight } from "lucide-react";
import ScrollReveal from "@/components/ScrollReveal";

import newsTakeoff from "@/assets/news-takeoff.jpg";
import newsAirport from "@/assets/news-airport.jpg";

interface CategorySectionProps {
  title: string;
  slugs: string[];
  linkTo: string;
  colorClass?: string;
  delay?: number;
}

const CategorySection = ({ title, slugs, linkTo, colorClass = "bg-[#20a6eb]", delay = 0 }: CategorySectionProps) => {
  const { data: articles, isLoading } = useQuery({
    queryKey: ["category-section", title, slugs],
    queryFn: async () => {
      // First get the category IDs for the given slugs
      const { data: categories } = await supabase
        .from("categories")
        .select("id")
        .in("slug", slugs);
        
      if (!categories || categories.length === 0) return [];
      
      const categoryIds = categories.map(c => c.id);

      // Then fetch the latest 4 articles for those categories
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(name, slug)")
        .eq("is_published", true)
        .in("category_id", categoryIds)
        .order("published_at", { ascending: false })
        .limit(4);
        
      if (error) throw error;
      return data;
    },
  });

  const featured = articles?.[0];
  const sideArticles = articles?.slice(1) || [];

  if (!isLoading && (!articles || articles.length === 0)) {
    return null; // Don't render section if no articles exist
  }

  return (
    <section className="container py-12">
      <ScrollReveal delay={delay}>
        <div className="flex items-center justify-between mb-8 border-b border-border pb-4">
          <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground flex items-center gap-3">
            <span className={`w-2 h-8 rounded-full ${colorClass}`} />
            {title}
          </h2>
          <Link to={linkTo} className="flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </ScrollReveal>

      {isLoading ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 aspect-[4/3] bg-muted rounded-2xl animate-pulse" />
          <div className="lg:col-span-5 flex flex-col gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-4">
                <div className="w-32 h-24 bg-muted rounded-xl animate-pulse shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-muted rounded w-1/4 animate-pulse" />
                  <div className="h-5 bg-muted rounded w-full animate-pulse" />
                  <div className="h-5 bg-muted rounded w-2/3 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Featured Article (Left Side) */}
          {featured && (
            <ScrollReveal delay={delay + 0.1} className="lg:col-span-7 group">
              <Link to={`/article/${featured.slug}`} className="block relative bg-card rounded-2xl border border-border border-t-2 border-t-[#20a6eb] overflow-hidden hover:border-[#20a6eb]/50 hover:shadow-lg hover:shadow-[#20a6eb]/10 transition-all duration-300">
                <div className="aspect-[4/3] lg:aspect-[16/10] overflow-hidden">
                  <img
                    src={featured.image_url || newsTakeoff}
                    alt={featured.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  {featured.categories && (
                    <span className={`inline-block px-3 py-1 text-white text-xs font-bold rounded-md mb-3 ${colorClass}`}>
                      {(featured.categories as any).name}
                    </span>
                  )}
                  <h3 className="text-2xl md:text-3xl font-heading font-extrabold leading-tight mb-3 text-white group-hover:text-[#20a6eb] transition-colors">
                    {featured.title}
                  </h3>
                  <div className="flex items-center gap-3 text-white/70 text-sm">
                    <Clock className="w-4 h-4" />
                    <span>{featured.published_at ? format(new Date(featured.published_at), "d MMM yyyy") : ""}</span>
                    <span className="w-1 h-1 rounded-full bg-white/40" />
                    <span>{featured.author_name || "Travel Radar"}</span>
                  </div>
                </div>
              </Link>
            </ScrollReveal>
          )}

          {/* Sidebar Articles (Right Side) */}
          <div className="lg:col-span-5 flex flex-col gap-5 justify-between">
            {sideArticles.map((article, i) => (
              <ScrollReveal key={article.id} delay={delay + 0.15 + (i * 0.05)} className="group flex-1">
                <Link to={`/article/${article.slug}`} className="flex items-center gap-4 p-3 pr-4 rounded-xl bg-card border border-border border-l-2 border-l-[#20a6eb] hover:border-[#20a6eb]/50 hover:shadow-md hover:shadow-[#20a6eb]/5 transition-all h-full">
                  <div className="w-28 h-28 sm:w-36 sm:h-28 shrink-0 overflow-hidden rounded-lg">
                    <img
                      src={article.image_url || newsAirport}
                      alt={article.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="flex flex-col justify-center py-1">
                    {article.categories && (
                      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#20a6eb] mb-1.5">
                        {(article.categories as any).name}
                      </span>
                    )}
                    <h4 className="font-heading font-bold text-foreground leading-snug text-sm sm:text-base group-hover:text-[#20a6eb] transition-colors line-clamp-3">
                      {article.title}
                    </h4>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default CategorySection;
