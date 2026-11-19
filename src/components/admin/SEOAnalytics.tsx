import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { 
  Search, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Globe, 
  Eye, 
  MousePointerClick, 
  Target, 
  Layers, 
  Sparkles, 
  Download, 
  ExternalLink,
  ChevronUp,
  ChevronDown,
  RefreshCw
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, PieChart, Pie, Cell, Legend 
} from "recharts";

export const SEOAnalytics = () => {
  const [dateRange, setDateRange] = useState<"7d" | "28d" | "3m">("28d");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMetric, setSelectedMetric] = useState<"clicks" | "impressions">("clicks");

  const { data: seoData, isLoading } = useQuery({
    queryKey: ["admin-seo-analytics", dateRange],
    queryFn: async () => {
      const { data, error } = await db.rpc("get_seo_analytics", { range: dateRange });
      if (error) throw error;
      return data;
    }
  });

  const performanceData = seoData?.metrics || [];
  const searchEngines = (seoData?.search_engines || []).map((se: any) => ({
    name: se.name,
    value: parseFloat(se.share_percent),
    color: se.color_hex || "#20a6eb"
  }));
  const keywordsList = seoData?.keywords || [];
  const kpis = seoData?.kpis || {
    total_clicks: "0",
    clicks_change: "0%",
    total_impressions: "0",
    impressions_change: "0%",
    avg_ctr: "0%",
    avg_position: "0",
    position_change: "0"
  };

  const filteredKeywords = keywordsList.filter((k: any) => 
    k.keyword.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="p-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-[#20a6eb]" />
        <span className="text-sm font-semibold">Querying SEO telemetry from database...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#20a6eb]/10 text-[#20a6eb]">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              SEO Analytics & Organic Visibility
            </h2>
            <p className="text-xs text-muted-foreground">
              Live Google Search Console database records, organic impressions, SERP rankings, and CTR performance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(["7d", "28d", "3m"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                dateRange === r
                  ? "bg-[#20a6eb] text-white shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {r === "7d" ? "Last 7 Days" : r === "28d" ? "Last 28 Days" : "Last 3 Months"}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Total Organic Clicks</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#20a6eb]">
              <MousePointerClick className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.total_clicks}</span>
            <span className="inline-flex items-center text-xs font-bold text-emerald-500">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              {kpis.clicks_change}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">Queried from database</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Search Impressions</span>
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.total_impressions}</span>
            <span className="inline-flex items-center text-xs font-bold text-emerald-500">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              {kpis.impressions_change}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">SERP impressions count</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Average Click-Through (CTR)</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.avg_ctr}</span>
            <span className="inline-flex items-center text-xs font-bold text-emerald-500">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              {kpis.ctr_change}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">Industry avg: ~4.2%</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Average Position</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.avg_position}</span>
            <span className="inline-flex items-center text-xs font-bold text-emerald-500">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              {kpis.position_change}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">Page 1 boundary (Top 10)</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Organic Trend Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-foreground">Organic Search Performance</h3>
              <p className="text-xs text-muted-foreground">Database series over selected timeline</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedMetric("clicks")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  selectedMetric === "clicks" ? "bg-[#20a6eb] text-white" : "bg-muted text-muted-foreground"
                }`}
              >
                Clicks
              </button>
              <button
                onClick={() => setSelectedMetric("impressions")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  selectedMetric === "impressions" ? "bg-[#20a6eb] text-white" : "bg-muted text-muted-foreground"
                }`}
              >
                Impressions
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceData}>
                <defs>
                  <linearGradient id="seoGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20a6eb" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#20a6eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                <XAxis dataKey="metric_date" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey={selectedMetric} 
                  stroke="#20a6eb" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#seoGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Search Engine Breakdown */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-foreground">Search Engine Referral Share</h3>
          <p className="text-xs text-muted-foreground">Organic audience origin across engines</p>
          
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={searchEngines}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {searchEngines.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            {searchEngines.map((eng: any) => (
              <div key={eng.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: eng.color }}></span>
                  <span className="text-muted-foreground">{eng.name}</span>
                </div>
                <span className="font-bold text-foreground">{eng.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Keywords Tracking Table */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-foreground">Target Keyword Rankings & SERP Movement</h3>
            <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_seo_keywords</code></p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter keywords..."
              className="px-3.5 py-1.5 bg-muted/60 border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/30"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                <th className="text-left p-4">Search Query</th>
                <th className="text-center p-4">Current Rank</th>
                <th className="text-center p-4">Change</th>
                <th className="text-right p-4">Monthly Vol</th>
                <th className="text-right p-4">Clicks</th>
                <th className="text-right p-4">Impressions</th>
                <th className="text-right p-4">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredKeywords.map((k: any) => (
                <tr key={k.id || k.keyword} className="hover:bg-muted/30 transition-colors">
                  <td className="p-4 font-bold text-foreground">
                    <span className="block">{k.keyword}</span>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-mono font-extrabold text-xs ${
                      k.position <= 3 ? "bg-amber-500/15 text-amber-500 border border-amber-500/30" : "bg-muted text-foreground"
                    }`}>
                      #{k.position}
                    </span>
                  </td>
                  <td className="p-4 text-center font-mono font-bold">
                    {k.position_change > 0 ? (
                      <span className="text-emerald-500 inline-flex items-center">
                        <ChevronUp className="w-3.5 h-3.5" /> +{k.position_change}
                      </span>
                    ) : k.position_change < 0 ? (
                      <span className="text-destructive inline-flex items-center">
                        <ChevronDown className="w-3.5 h-3.5" /> {k.position_change}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="p-4 text-right font-mono text-muted-foreground">
                    {Number(k.volume).toLocaleString()}
                  </td>
                  <td className="p-4 text-right font-mono font-bold text-foreground">
                    {Number(k.clicks).toLocaleString()}
                  </td>
                  <td className="p-4 text-right font-mono text-muted-foreground">
                    {Number(k.impressions).toLocaleString()}
                  </td>
                  <td className="p-4 text-right font-mono text-[#20a6eb] font-bold">
                    {k.ctr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
