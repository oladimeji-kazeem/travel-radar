import { Clock, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import heroImage from "@/assets/hero-aviation.jpg";
import ScrollReveal from "@/components/ScrollReveal";

const HeroSection = () => {
  const { data: latestArticles } = useQuery({
    queryKey: ["latest-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(name, slug)")
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .limit(4);
      if (error) throw error;
      return data;
    },
  });

  const hero = latestArticles?.[0];
  const breaking = latestArticles?.slice(1) || [];

  return (
    <section className="relative overflow-hidden">
      <div className="container py-8">
        {/* Live News ticker */}
        <ScrollReveal>
          <div className="flex items-center gap-3 mb-6 px-4 py-2.5 bg-accent/60 rounded-xl border border-border">
            <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#20a6eb] text-white text-xs font-bold rounded-md uppercase tracking-wide shadow-sm shadow-[#20a6eb]/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              Live News
            </span>
            <p className="text-sm text-foreground font-medium truncate">
              {hero?.title || "Stay tuned for the latest aviation news"}
            </p>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 ml-auto" />
          </div>
        </ScrollReveal>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Main Hero */}
          <ScrollReveal className="lg:col-span-3">
            <Link
              to={hero ? `/article/${hero.slug}` : "#"}
              className="relative group block rounded-2xl overflow-hidden aspect-[16/10] border border-border border-t-2 border-t-[#20a6eb] shadow-md hover:border-[#20a6eb]/50 transition-all duration-300"
            >
              <img
                src={hero?.image_url || heroImage}
                alt={hero?.title || "Aviation news"}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                width={1920}
                height={1080}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-block px-3 py-1 bg-[#20a6eb] text-white text-xs font-bold rounded-md">
                    Travel Radar Exclusive
                  </span>
                  {hero?.categories && (
                    <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md text-white text-xs font-semibold rounded-md">
                      {(hero.categories as any).name}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-heading font-extrabold leading-tight mb-3 text-white">
                  {hero?.title || "Breaking Aviation News & Travel Insights"}
                </h1>
                <div className="flex items-center gap-3 text-white/70 text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{hero?.published_at ? formatDistanceToNow(new Date(hero.published_at), { addSuffix: true }) : "Just now"}</span>
                  <span className="w-1 h-1 rounded-full bg-white/40" />
                  <span>{hero?.author_name || "Travel Radar"}</span>
                </div>
              </div>
            </Link>
          </ScrollReveal>

          {/* Breaking sidebar */}
          <ScrollReveal className="lg:col-span-2" delay={0.15}>
            <div className="flex flex-col gap-4 h-full">
              <h2 className="font-heading font-bold text-lg text-foreground flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#20a6eb] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#20a6eb]"></span>
                </span>
                Live News Headlines
              </h2>
              <div className="flex flex-col gap-3 flex-1">
                {breaking.length > 0 ? breaking.map((item, i) => (
                  <Link
                    key={item.id}
                    to={`/article/${item.slug}`}
                    className="group flex items-start gap-3 p-4 bg-card rounded-xl border border-border border-l-2 border-l-[#20a6eb] hover:border-[#20a6eb]/50 hover:shadow-md hover:shadow-[#20a6eb]/5 transition-all"
                  >
                    <span className="shrink-0 w-8 h-8 flex items-center justify-center bg-[#20a6eb]/10 text-[#20a6eb] font-heading font-bold text-sm rounded-lg">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors leading-snug">
                        {item.title}
                      </p>
                      <span className="text-xs text-muted-foreground mt-1 block">
                        {item.published_at ? formatDistanceToNow(new Date(item.published_at), { addSuffix: true }) : ""}
                      </span>
                    </div>
                  </Link>
                )) : (
                  [1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start gap-3 p-4 bg-card rounded-xl border border-border border-l-2 border-l-[#20a6eb]/40">
                      <span className="shrink-0 w-8 h-8 flex items-center justify-center bg-[#20a6eb]/10 text-[#20a6eb] font-heading font-bold text-sm rounded-lg">{i}</span>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                        <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
