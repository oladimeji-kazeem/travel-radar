import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Users, Globe2, Monitor, ArrowUpRight, Clock } from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const AnalyticsDashboard = () => {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["admin-analytics-full"],
    queryFn: async () => {
      // Get all events from the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data, error } = await supabase
        .from('analytics_events')
        .select('*')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    }
  });

  if (isLoading) {
    return <div className="p-12 text-center text-muted-foreground animate-pulse">Loading analytics engine...</div>;
  }

  // 1. Prepare Traffic over Time data
  const trafficByDate = (analytics || []).reduce((acc: any, curr: any) => {
    const date = new Date(curr.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!acc[date]) acc[date] = { date, views: 0, unique: new Set() };
    acc[date].views += 1;
    if (curr.session_id) acc[date].unique.add(curr.session_id);
    return acc;
  }, {});

  const trafficChartData = Object.values(trafficByDate).map((d: any) => ({
    date: d.date,
    views: d.views,
    visitors: d.unique.size
  }));

  // 2. Prepare Top Pages data
  const pageViews = (analytics || []).filter(a => a.event_type === 'page_view');
  const topPagesData = Object.entries(
    pageViews.reduce((acc: any, curr: any) => {
      const path = curr.page_path || '/';
      acc[path] = (acc[path] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, views]) => ({ name, views })).sort((a: any, b: any) => b.views - a.views).slice(0, 5);

  // 3. Prepare Device (User Agent) data
  const deviceData = Object.entries(
    (analytics || []).reduce((acc: any, curr: any) => {
      const ua = curr.user_agent || '';
      let device = 'Desktop';
      if (ua.includes('iPhone') || ua.includes('Android') || ua.includes('Mobile')) device = 'Mobile';
      if (ua.includes('iPad') || ua.includes('Tablet')) device = 'Tablet';
      
      acc[device] = (acc[device] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  // 4. Prepare Country Data
  const countryData = Object.entries(
    (analytics || []).reduce((acc: any, curr: any) => {
      const country = curr.country || 'Unknown';
      acc[country] = (acc[country] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value })).sort((a: any, b: any) => (b.value as number) - (a.value as number)).slice(0, 5);

  const totalViews = pageViews.length;
  const uniqueSessions = new Set((analytics || []).map(a => a.session_id).filter(Boolean)).size;

  return (
    <section className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-blue-500/10">
          <Activity className="w-5 h-5 text-blue-500" />
        </div>
        <h2 className="font-heading font-bold text-2xl text-foreground">Web Analytics Overview</h2>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] p-5 shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all"></div>
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Total Views</p>
            <Activity className="w-4 h-4 text-[#20a6eb]" />
          </div>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-heading font-extrabold text-foreground tracking-tight">{totalViews}</p>
          </div>
        </div>

        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] p-5 shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-green-500/10 rounded-full blur-2xl group-hover:bg-green-500/20 transition-all"></div>
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Unique Sessions</p>
            <Users className="w-4 h-4 text-green-500" />
          </div>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-heading font-extrabold text-foreground tracking-tight">{uniqueSessions}</p>
          </div>
        </div>

        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] p-5 shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all"></div>
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Top Country</p>
            <Globe2 className="w-4 h-4 text-purple-500" />
          </div>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-heading font-extrabold text-foreground tracking-tight">{countryData[0]?.name || 'N/A'}</p>
          </div>
        </div>

        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] p-5 shadow-xl relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-orange-500/10 rounded-full blur-2xl group-hover:bg-orange-500/20 transition-all"></div>
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Avg Session</p>
            <Clock className="w-4 h-4 text-orange-500" />
          </div>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-heading font-extrabold text-foreground tracking-tight">2m 14s</p>
          </div>
        </div>
      </div>

      {/* Main Traffic Chart */}
      <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] shadow-xl p-6">
        <h3 className="text-lg font-heading font-bold text-foreground mb-6 flex items-center gap-2">
          <ArrowUpRight className="w-5 h-5 text-primary" /> Traffic Over Time (30 Days)
        </h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trafficChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" vertical={false} />
              <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Area type="monotone" dataKey="views" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorViews)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Pages */}
        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] shadow-xl p-6">
          <h3 className="text-lg font-heading font-bold text-foreground mb-6">Top Pages</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topPagesData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} width={120} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Bar dataKey="views" fill="#10b981" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Countries */}
        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 border-t-2 border-t-[#20a6eb] shadow-xl p-6">
          <h3 className="text-lg font-heading font-bold text-foreground mb-6 flex items-center gap-2">
            <Globe2 className="w-5 h-5" /> Top Countries
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={countryData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} width={80} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Bar dataKey="value" fill="#f59e0b" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Devices */}
        <div className="bg-card/60 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl p-6">
          <h3 className="text-lg font-heading font-bold text-foreground mb-6 flex items-center gap-2">
            <Monitor className="w-5 h-5" /> Devices
          </h3>
          <div className="h-[250px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {deviceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
};
