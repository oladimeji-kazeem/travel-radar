import { TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ScrollReveal from "@/components/ScrollReveal";

const TrendingSidebar = () => {
  const { data: trending } = useQuery({
    queryKey: ["trending-articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("id, title, slug, views")
        .eq("is_published", true)
        .order("views", { ascending: false })
        .limit(5);
      
      if (error) throw error;
      return data;
    },
  });

  // Fallback data in case DB is empty or loading
  const displayTrending = trending && trending.length > 0 ? trending : [
    { id: '1', title: "Boeing 737 MAX Returns to European Skies", views: 12400, slug: "#" },
    { id: '2', title: "New Sustainable Aviation Fuel Partnership Announced", views: 8700, slug: "#" },
    { id: '3', title: "Emirates Expands A380 Fleet Routes", views: 7200, slug: "#" },
    { id: '4', title: "Record-Breaking Passenger Numbers at Heathrow", views: 5900, slug: "#" },
    { id: '5', title: "Airbus Unveils Next-Gen Cabin Design Concept", views: 4100, slug: "#" },
  ];

  return (
    <section className="container py-12">
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Trending */}
        <ScrollReveal className="lg:col-span-1">
          <h2 className="font-heading font-extrabold text-xl text-foreground flex items-center gap-3 mb-6">
            <TrendingUp className="w-5 h-5 text-secondary" />
            Trending Stories
          </h2>
          <div className="flex flex-col gap-3">
            {displayTrending.map((item, i) => (
              <Link 
                key={item.id} 
                to={item.slug !== "#" ? `/article/${item.slug}` : "#"} 
                className="group flex items-start gap-3 p-4 bg-card rounded-xl border border-border hover:border-primary/30 transition-all"
              >
                <span className="shrink-0 text-2xl font-heading font-extrabold text-primary/20 group-hover:text-primary/40 transition-colors">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-snug">
                    {item.title}
                  </p>
                  <span className="text-xs text-muted-foreground mt-1 block">
                    {item.views >= 1000 ? (item.views / 1000).toFixed(1) + 'K' : item.views} views
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </ScrollReveal>

        {/* Newsletter CTA */}
        <ScrollReveal className="lg:col-span-2" delay={0.15}>
          <div className="h-full flex items-center">
            <div className="w-full p-8 md:p-12 rounded-2xl bg-gradient-to-br from-primary/10 via-accent to-secondary/10 border border-primary/10">
              <h3 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground mb-3">
                Stay in the Loop ✈️
              </h3>
              <p className="text-muted-foreground mb-6 max-w-lg">
                Get the latest aviation news, travel insights, and exclusive analysis delivered straight to your inbox every morning.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 max-w-md">
                <input type="email" placeholder="your@email.com" className="flex-1 px-4 py-3 bg-card border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground" />
                <button className="px-6 py-3 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap">
                  Subscribe
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default TrendingSidebar;
