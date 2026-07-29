import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Clock } from "lucide-react";
import ScrollReveal from "@/components/ScrollReveal";

import newsAirport from "@/assets/news-airport.jpg";
import newsTakeoff from "@/assets/news-takeoff.jpg";
import newsDestination from "@/assets/news-destination.jpg";
import newsCabin from "@/assets/news-cabin.jpg";
import newsTower from "@/assets/news-tower.jpg";

const fallbackImages = [newsTakeoff, newsAirport, newsDestination, newsCabin, newsTower, newsAirport];

const NewsGrid = () => {
  const { data: articles } = useQuery({
    queryKey: ["news-grid-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(name, slug)")
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .range(4, 9);
      if (error) throw error;
      return data;
    },
  });

  return (
    <section className="container py-12">
      <ScrollReveal>
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-heading font-extrabold text-2xl text-foreground flex items-center gap-3">
            <span className="w-1.5 h-7 bg-secondary rounded-full" />
            More of the Latest News
          </h2>
          <Link to="/category/aviation" className="text-sm font-semibold text-primary hover:underline">
            View All →
          </Link>
        </div>
      </ScrollReveal>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {(articles && articles.length > 0 ? articles : []).map((article, i) => (
          <ScrollReveal key={article.id} delay={i * 0.08}>
            <Link
              to={`/article/${article.slug}`}
              className="group flex flex-col bg-card rounded-2xl border border-border overflow-hidden hover:shadow-lg hover:border-primary/20 transition-all duration-300"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={article.image_url || fallbackImages[i % fallbackImages.length]}
                  alt={article.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex flex-col flex-1">
                {article.categories && (
                  <span className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
                    {(article.categories as any).name}
                  </span>
                )}
                <h3 className="font-heading font-bold text-foreground leading-snug mb-3 group-hover:text-primary transition-colors">
                  {article.title}
                </h3>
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
        {/* Show fallback cards if no DB articles */}
        {(!articles || articles.length === 0) &&
          fallbackImages.slice(0, 6).map((img, i) => (
            <ScrollReveal key={i} delay={i * 0.08}>
              <div className="flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden">
                  <img src={img} alt="News" loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-muted rounded animate-pulse w-1/4" />
                  <div className="h-5 bg-muted rounded animate-pulse" />
                  <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
                </div>
              </div>
            </ScrollReveal>
          ))}
      </div>
    </section>
  );
};

export default NewsGrid;
