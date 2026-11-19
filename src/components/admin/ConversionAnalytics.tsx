import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { 
  DollarSign, 
  TrendingUp, 
  Mail, 
  CreditCard, 
  Plane, 
  ExternalLink, 
  Users, 
  ArrowUpRight, 
  Target, 
  CheckCircle2, 
  Filter,
  Layers,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from "recharts";

export const ConversionAnalytics = () => {
  const { data: convData, isLoading } = useQuery({
    queryKey: ["admin-conversion-analytics"],
    queryFn: async () => {
      const { data, error } = await db.rpc("get_conversion_analytics");
      if (error) throw error;
      return data;
    }
  });

  const conversionTrend = convData?.trend || [];
  const funnelStages = convData?.funnel || [];
  const topConvertingArticles = convData?.articles || [];
  const kpis = convData?.kpis || {
    total_conversions: "0",
    total_change: "0%",
    overall_cvr: "0%",
    cvr_change: "0%",
    newsletter_signups: "0",
    affiliate_clicks: "0",
    active_goals_count: 0
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
        <span className="text-sm font-semibold">Querying conversion & monetization data from database...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              Conversion Analytics & Reader Monetization
            </h2>
            <p className="text-xs text-muted-foreground">
              Database-backed acquisition funnels, partner affiliate performance, and high-converting editorial.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            Tracking {kpis.active_goals_count} Active Goals in Database
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Total Conversions</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-foreground">{kpis.total_conversions}</span>
            <span className="text-xs font-bold text-emerald-500">{kpis.total_change}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Queried from database</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Overall CVR</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#20a6eb]">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-[#20a6eb]">{kpis.overall_cvr}</span>
            <span className="text-xs font-bold text-emerald-500">{kpis.cvr_change}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Conversion rate per visit</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Newsletter Subscriptions</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-foreground">{kpis.newsletter_signups}</span>
            <span className="text-xs font-bold text-purple-500">54.8% share</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Weekly briefing subscribers</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Affiliate Partner Clicks</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-foreground">{kpis.affiliate_clicks}</span>
            <span className="text-xs font-bold text-emerald-500">+14.6%</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Flight deals, hotels, lounges</p>
        </div>
      </div>

      {/* Conversion Trend & Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-foreground">Conversion Growth Trend</h3>
              <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_conversions</code></p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={conversionTrend}>
                <defs>
                  <linearGradient id="cvrGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                <XAxis dataKey="date_label" stroke="#888888" fontSize={11} tickLine={false} />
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
                  dataKey="total" 
                  name="Total Conversions"
                  stroke="#10b981" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#cvrGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Funnel Dropoff */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-foreground">Editorial Conversion Funnel</h3>
          <p className="text-xs text-muted-foreground">Drop-off from arrival to final action</p>

          <div className="space-y-3 pt-1">
            {funnelStages.map((stage: any) => (
              <div key={stage.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{stage.stage}</span>
                  <span className="font-mono font-bold text-muted-foreground">{stage.percentage}</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#20a6eb] to-emerald-500 rounded-full" 
                    style={{ width: stage.percentage }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Converting Articles Table */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="font-bold text-base text-foreground">Top Converting Editorial Stories</h3>
          <p className="text-xs text-muted-foreground">Database records from <code className="font-mono text-xs">analytics_converting_articles</code></p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                <th className="text-left p-4">Article</th>
                <th className="text-left p-4">Category</th>
                <th className="text-right p-4">Views</th>
                <th className="text-right p-4">Actions</th>
                <th className="text-center p-4">CVR</th>
                <th className="text-right p-4">Est. Attribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {topConvertingArticles.map((art: any) => (
                <tr key={art.id || art.title} className="hover:bg-muted/30 transition-colors">
                  <td className="p-4 font-bold text-foreground max-w-sm">
                    <span className="block truncate" title={art.title}>{art.title}</span>
                    <span className="text-[11px] font-normal text-muted-foreground block">{art.goal}</span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#20a6eb]/10 text-[#20a6eb] border border-[#20a6eb]/20">
                      {art.category}
                    </span>
                  </td>
                  <td className="p-4 text-right font-mono text-muted-foreground">
                    {Number(art.views).toLocaleString()}
                  </td>
                  <td className="p-4 text-right font-mono font-bold text-foreground">
                    {Number(art.conversions).toLocaleString()}
                  </td>
                  <td className="p-4 text-center">
                    <span className="font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {art.cvr}
                    </span>
                  </td>
                  <td className="p-4 text-right font-mono font-extrabold text-[#20a6eb]">
                    {art.estimated_value}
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
