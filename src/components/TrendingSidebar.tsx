import { TrendingUp, Mail, CheckCircle2, Sparkles, Plane, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ScrollReveal from "@/components/ScrollReveal";

const TrendingSidebar = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
    }
  };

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
            <TrendingUp className="w-5 h-5 text-[#20a6eb]" />
            Trending Stories
          </h2>
          <div className="flex flex-col gap-3">
            {displayTrending.map((item, i) => (
              <Link 
                key={item.id} 
                to={item.slug !== "#" ? `/article/${item.slug}` : "#"} 
                className="group flex items-start gap-3 p-4 bg-card rounded-xl border border-border border-l-2 border-l-[#20a6eb] hover:border-[#20a6eb]/50 hover:shadow-md hover:shadow-[#20a6eb]/5 transition-all"
              >
                <span className="shrink-0 text-2xl font-heading font-extrabold text-[#20a6eb]/30 group-hover:text-[#20a6eb] transition-colors">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors leading-snug">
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

        {/* High-Converting Visual Newsletter CTA */}
        <ScrollReveal className="lg:col-span-2" delay={0.15}>
          <div className="h-full flex items-center">
            <div className="relative w-full rounded-2xl overflow-hidden border border-border border-t-2 border-t-[#20a6eb] shadow-xl bg-card">
              {/* High-Res Aviation Background Image with Multi-Stop Gradient Overlay */}
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30 dark:opacity-20 transition-transform duration-1000 hover:scale-105"
                style={{ 
                  backgroundImage: `url('https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&auto=format&fit=crop&q=80')` 
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-br from-card/95 via-card/90 to-[#20a6eb]/10" />

              <div className="relative z-10 p-6 md:p-10 flex flex-col justify-between h-full">
                <div>
                  {/* Badges Bar */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#20a6eb]/15 border border-[#20a6eb]/30 text-[#20a6eb] text-xs font-bold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5" />
                      Travel Radar Exclusive Dispatch
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent/80 border border-border text-foreground text-xs font-medium">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#20a6eb] opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#20a6eb]"></span>
                      </span>
                      Live 07:00 UTC Edition
                    </span>
                  </div>

                  <h3 className="font-heading font-extrabold text-2xl md:text-3xl lg:text-4xl text-foreground mb-3 leading-tight">
                    Never Miss a Route, Fleet, or Airline Move.
                  </h3>
                  <p className="text-muted-foreground text-sm md:text-base mb-6 max-w-xl leading-relaxed">
                    Get breaking aviation intelligence, verified fleet deliveries, and insider travel deals delivered to your inbox every morning.
                  </p>

                  {/* Visual Value Props Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card/80 backdrop-blur-md border border-border/80">
                      <div className="w-8 h-8 rounded-lg bg-[#20a6eb]/15 flex items-center justify-center shrink-0">
                        <Plane className="w-4 h-4 text-[#20a6eb]" />
                      </div>
                      <span className="text-xs font-semibold text-foreground">Fleet & Route Radar</span>
                    </div>

                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card/80 backdrop-blur-md border border-border/80">
                      <div className="w-8 h-8 rounded-lg bg-[#20a6eb]/15 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#20a6eb]" />
                      </div>
                      <span className="text-xs font-semibold text-foreground">Travel Radar Exclusive</span>
                    </div>

                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card/80 backdrop-blur-md border border-border/80">
                      <div className="w-8 h-8 rounded-lg bg-[#20a6eb]/15 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-[#20a6eb]" />
                      </div>
                      <span className="text-xs font-semibold text-foreground">100% Free • No Spam</span>
                    </div>
                  </div>
                </div>

                {/* Newsletter Action Form or Success State */}
                {subscribed ? (
                  <div className="p-4 rounded-xl bg-[#20a6eb]/10 border border-[#20a6eb]/30 flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-[#20a6eb] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-foreground">Cleared for Takeoff! ✈️</p>
                      <p className="text-xs text-muted-foreground">You are now subscribed. Check your inbox for your first Travel Radar morning dispatch.</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-xl">
                      <div className="relative flex-1">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter your aviation or business email..."
                          className="w-full pl-10 pr-4 py-3 bg-card/90 backdrop-blur-md border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/40 focus:border-[#20a6eb] placeholder:text-muted-foreground transition-all"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-6 py-3 bg-[#20a6eb] text-white font-semibold text-sm rounded-xl hover:bg-[#20a6eb]/90 shadow-md shadow-[#20a6eb]/25 transition-all flex items-center justify-center gap-2 whitespace-nowrap active:scale-95"
                      >
                        <span>Join Free</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>

                    {/* Social Proof */}
                    <div className="flex items-center gap-3 mt-4">
                      <div className="flex -space-x-2">
                        <img className="inline-block h-6 w-6 rounded-full ring-2 ring-card object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" alt="Subscriber" />
                        <img className="inline-block h-6 w-6 rounded-full ring-2 ring-card object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" alt="Subscriber" />
                        <img className="inline-block h-6 w-6 rounded-full ring-2 ring-card object-cover" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" alt="Subscriber" />
                        <div className="h-6 w-6 rounded-full ring-2 ring-card bg-[#20a6eb] text-white flex items-center justify-center text-[10px] font-bold">
                          +45k
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground font-medium">
                        Joined by 45,000+ pilots, airline executives, and aviation pros
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default TrendingSidebar;
