import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { 
  Building2, 
  TrendingUp, 
  Zap, 
  Target, 
  Layers, 
  ArrowUpRight, 
  Compass, 
  Radio, 
  Clock, 
  ExternalLink,
  ChevronRight,
  Flame,
  RefreshCw,
  PieChart as PieChartIcon
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from "recharts";

export const CompetitorIntelligence = () => {
  const { data: compData, isLoading } = useQuery({
    queryKey: ["admin-competitor-intelligence"],
    queryFn: async () => {
      const { data, error } = await db.rpc("get_competitor_intelligence");
      if (error) throw error;
      return data;
    }
  });

  const sovData = (compData?.sov || []).map((c: any) => ({
    name: c.name,
    value: parseFloat(c.share_of_voice),
    color: c.color_hex || "#20a6eb"
  }));
  const speedBenchmark = (compData?.sov || []).map((c: any) => ({
    outlet: c.name,
    breakingMinutes: parseFloat(c.breaking_minutes),
    accuracyScore: c.accuracy_score
  }));
  const contentGapKeywords = compData?.gaps || [];
  const trendingStories = compData?.stories || [];
  const kpis = compData?.kpis || {
    share_of_voice: "0%",
    sov_change: "0%",
    breaking_speed: "0m",
    first_to_report: "0%",
    gap_opportunities: 0
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-amber-500" />
        <span className="text-sm font-semibold">Querying competitor telemetry from database...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
            <Radio className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              Competitor Intelligence & Market Share
            </h2>
            <p className="text-xs text-muted-foreground">
              Database benchmarking against Simple Flying, FlightGlobal, Aviation Week, and TPG.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#20a6eb]/10 text-[#20a6eb] border border-[#20a6eb]/25">
            {sovData.length} Outlets Tracked in DB
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Share of Voice (SOV)</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#20a6eb]">
              <PieChartIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.share_of_voice}</span>
            <span className="text-xs font-bold text-emerald-500">{kpis.sov_change}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">#2 in Global Aviation Media</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Breaking News Speed</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-emerald-500">{kpis.breaking_speed}</span>
            <span className="text-xs font-bold text-emerald-500">Fastest</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Peer average: 14.2 min</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">First-to-Report Index</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.first_to_report}</span>
            <span className="text-xs font-bold text-emerald-500">+5.4%</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Of breaking aerospace alerts</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Keyword Gap Opportunities</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.gap_opportunities}</span>
            <span className="text-xs font-bold text-purple-500">High Impact</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Target SERP rankings to capture</p>
        </div>
      </div>

      {/* Share of Voice & Speed Benchmark */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Share of Voice Donut */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-foreground">Aviation Media Share of Voice</h3>
          <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_competitors</code></p>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sovData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {sovData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
            {sovData.map((item: any) => (
              <div key={item.name} className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                  <span className="text-muted-foreground">{item.name}</span>
                </div>
                <span className="font-bold text-foreground">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Breaking News Latency Comparison */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-foreground">Breaking News Speed Benchmark (Minutes to Live)</h3>
          <p className="text-xs text-muted-foreground">Lower latency represents faster breaking news reporting</p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={speedBenchmark} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#88888820" />
                <XAxis type="number" stroke="#888888" fontSize={11} tickLine={false} unit="m" />
                <YAxis dataKey="outlet" type="category" stroke="#888888" fontSize={11} tickLine={false} width={100} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }} 
                />
                <Bar dataKey="breakingMinutes" name="Minutes to Live" fill="#20a6eb" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Content Gap & High-Intent Target Keywords */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="font-bold text-base text-foreground">Keyword Gap & Head-to-Head SERP Battleground</h3>
          <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_competitor_gaps</code></p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                <th className="text-left p-4">Keyword</th>
                <th className="text-center p-4">Travel Radar Rank</th>
                <th className="text-left p-4">Top Rival</th>
                <th className="text-right p-4">Search Volume</th>
                <th className="text-right p-4">Editorial Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {contentGapKeywords.map((k: any) => (
                <tr key={k.id || k.keyword} className="hover:bg-muted/30 transition-colors">
                  <td className="p-4 font-bold text-foreground">
                    {k.keyword}
                  </td>
                  <td className="p-4 text-center">
                    <span className="font-mono font-extrabold text-xs px-2.5 py-1 rounded-md bg-[#20a6eb]/15 text-[#20a6eb] border border-[#20a6eb]/30">
                      #{k.travel_radar_rank}
                    </span>
                  </td>
                  <td className="p-4 text-muted-foreground font-medium">
                    {k.top_competitor}
                  </td>
                  <td className="p-4 text-right font-mono text-foreground font-bold">
                    {Number(k.search_volume).toLocaleString()}
                  </td>
                  <td className="p-4 text-right">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      k.opportunity === "High" ? "bg-amber-500/15 text-amber-500 border border-amber-500/30" :
                      k.opportunity === "Defend" ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30" :
                      "bg-purple-500/15 text-purple-500 border border-purple-500/30"
                    }`}>
                      {k.opportunity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trending Competitor Angles */}
      <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
        <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-500" />
          Competitor Story Counter-Pitch Radar
        </h3>
        <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_competitor_stories</code>.</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {trendingStories.map((story: any) => (
            <div key={story.id || story.headline} className="p-4 rounded-xl bg-muted/40 border border-border space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-extrabold text-[#20a6eb]">{story.competitor}</span>
                  <span className="text-muted-foreground">{story.published_ago}</span>
                </div>
                <h4 className="font-bold text-xs text-foreground line-clamp-2">
                  {story.headline}
                </h4>
              </div>
              <div className="p-2.5 rounded-lg bg-background border border-border text-[11px] text-muted-foreground">
                <span className="font-bold text-foreground block mb-0.5">Editorial Angle:</span>
                {story.angle_recommendation}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
