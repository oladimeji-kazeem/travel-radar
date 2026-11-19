import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  Flame, 
  TrendingUp, 
  AlertTriangle, 
  RefreshCw, 
  Users, 
  Bookmark, 
  Share2, 
  Award,
  ChevronRight
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend 
} from "recharts";

export const ContentAnalytics = () => {
  const { data: contentData, isLoading } = useQuery({
    queryKey: ["admin-content-analytics"],
    queryFn: async () => {
      const { data, error } = await db.rpc("get_content_analytics");
      if (error) throw error;
      return data;
    }
  });

  const wordCountData = (contentData?.wordcount || []).map((w: any) => ({
    range: w.word_range,
    completion: w.completion_rate,
    dwellSec: w.dwell_seconds,
    shareRate: parseFloat(w.share_rate)
  }));
  const decayStories = contentData?.decay || [];
  const authorLeaderboard = contentData?.authors || [];
  const kpis = contentData?.kpis || {
    avg_completion: "0%",
    avg_completion_change: "0%",
    avg_dwell_time: "0s",
    dwell_change: "0s",
    publishing_velocity: "0",
    evergreen_efficiency: "0%",
    monitored_stories: 0
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
        <span className="text-sm font-semibold">Querying editorial content metrics from database...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              Content Analytics & Editorial Intelligence
            </h2>
            <p className="text-xs text-muted-foreground">
              Database-backed editorial telemetry, read completion rates, writer leaderboards, and decay monitoring.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            {kpis.monitored_stories} Published Stories Monitored
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Avg Read Completion</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.avg_completion}</span>
            <span className="text-xs font-bold text-emerald-500">{kpis.avg_completion_change}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Based on scroll depth telemetry</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Avg Time on Article</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#20a6eb]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.avg_dwell_time}</span>
            <span className="text-xs font-bold text-emerald-500">{kpis.dwell_change}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Active dwell engagement</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Publishing Velocity</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.publishing_velocity}</span>
            <span className="text-xs font-bold text-muted-foreground">stories/day</span>
          </div>
          <p className="text-[11px] text-muted-foreground">RadarDesk editorial cadence</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Evergreen Efficiency</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-foreground">{kpis.evergreen_efficiency}</span>
            <span className="text-xs font-bold text-purple-500">recurring views</span>
          </div>
          <p className="text-[11px] text-muted-foreground">Stories &gt;30 days old</p>
        </div>
      </div>

      {/* Word Count vs Engagement Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-sm text-foreground">Story Length vs Reader Engagement</h3>
            <p className="text-xs text-muted-foreground">Database rows from <code className="font-mono text-xs">analytics_content_wordcount</code></p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wordCountData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                <XAxis dataKey="range" stroke="#888888" fontSize={11} tickLine={false} />
                <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    borderColor: "hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }} 
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                <Bar dataKey="completion" name="Read Completion %" fill="#20a6eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="shareRate" name="Social Share Rate %" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Content Decay Alerts */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Content Decay Radar
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
              {decayStories.length} Flagged in DB
            </span>
          </div>
          <p className="text-xs text-muted-foreground">High-value past stories experiencing readership drop-off.</p>

          <div className="space-y-3 pt-2">
            {decayStories.map((story: any) => (
              <div key={story.id} className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2">
                <span className="font-bold text-xs text-foreground block line-clamp-1">
                  {story.title}
                </span>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Updated {story.last_updated}</span>
                  <span className="font-mono text-destructive">{Number(story.current_views).toLocaleString()} /mo (peak: {Number(story.peak_views).toLocaleString()})</span>
                </div>
                <button
                  type="button"
                  className="w-full mt-1 py-1.5 bg-[#20a6eb]/10 hover:bg-[#20a6eb] text-[#20a6eb] hover:text-white font-bold rounded-lg text-[11px] transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  Assign Story Refresh
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Author Leaderboard */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="font-bold text-base text-foreground">Editorial Staff Leaderboard</h3>
          <p className="text-xs text-muted-foreground">Queried directly from <code className="font-mono text-xs">analytics_author_stats</code> table</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                <th className="text-left p-4">Writer</th>
                <th className="text-center p-4">Stories</th>
                <th className="text-right p-4">Total Readership</th>
                <th className="text-center p-4">Avg Completion</th>
                <th className="text-left p-4">Top Performing Story</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {authorLeaderboard.map((author: any) => (
                <tr key={author.id || author.name} className="hover:bg-muted/30 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#20a6eb]/15 text-[#20a6eb] font-bold flex items-center justify-center text-xs">
                        {author.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-bold text-foreground block">{author.name}</span>
                        <span className="text-[11px] text-muted-foreground">{author.role}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center font-mono font-bold text-foreground">
                    {author.stories_count}
                  </td>
                  <td className="p-4 text-right font-mono font-extrabold text-[#20a6eb]">
                    {Number(author.total_views).toLocaleString()}
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[11px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      {author.avg_completion}%
                    </span>
                  </td>
                  <td className="p-4 text-muted-foreground max-w-xs truncate" title={author.top_article}>
                    {author.top_article}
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
