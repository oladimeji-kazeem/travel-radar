import { useState } from "react";
import { BookOpen, Search, CheckCircle2, AlertCircle, Plane, Sparkles, FileText, Camera, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface HandbookProps {
  compact?: boolean;
}

export const RadarDeskHandbook = ({ compact = false }: HandbookProps) => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const rules = [
    {
      category: "aircraft",
      title: "Aircraft Model Designations",
      badge: "Crucial",
      description: "Always adhere to official manufacturer naming conventions with exact hyphenation.",
      examples: [
        { correct: "Boeing 737-800, 777-300ER, 787-9 Dreamliner", incorrect: "Boeing 737 800, 777300ER, B787-9" },
        { correct: "Boeing 737 MAX 8 (no hyphen before MAX)", incorrect: "Boeing 737-MAX-8, 737Max" },
        { correct: "Airbus A320neo, A321XLR, A350-900, A350-1000", incorrect: "Airbus A-320 NEO, A350/900" },
        { correct: "Embraer E195-E2, ATR 72-600", incorrect: "Embraer 195 E2, ATR72" },
      ],
    },
    {
      category: "ap-style",
      title: "Flight Numbers & Airspace",
      badge: "AP Standard",
      description: "Flight numbers must always capitalize 'Flight' without '#' or pound signs.",
      examples: [
        { correct: "Delta Air Lines Flight 1284", incorrect: "Delta Flight #1284, DAL 1284" },
        { correct: "British Airways Flight 9", incorrect: "BA009, British Airways Flight #9" },
      ],
    },
    {
      category: "ap-style",
      title: "Airports & IATA Codes",
      badge: "AP Standard",
      description: "Always provide full City + Airport name + IATA 3-letter code on first mention.",
      examples: [
        { correct: "London Heathrow Airport (LHR)", incorrect: "Heathrow, LHR (on first mention)" },
        { correct: "New York John F. Kennedy International Airport (JFK)", incorrect: "JFK Airport (first mention)" },
        { correct: "Subsequent mentions: 'flights into LHR resumed'", incorrect: "Re-repeating full official title" },
      ],
    },
    {
      category: "numbers",
      title: "Numbers, Percentages & Speeds",
      badge: "Style Guide",
      description: "Spell out numbers zero through nine. Use numerals for 10 and above.",
      examples: [
        { correct: "four aircraft, eight passengers, 12 destinations", incorrect: "4 aircraft, eight passengers, twelve destinations" },
        { correct: "Always numerals for: 5%, 35,000 feet, Mach 0.85, 450 knots", incorrect: "five percent, thirty-five thousand feet" },
      ],
    },
    {
      category: "time",
      title: "Times, Dates & Timezones",
      badge: "Global Standard",
      description: "Aviation is global. Always state UTC time or specify clear local time zones.",
      examples: [
        { correct: "14:30 UTC (10:30 a.m. EDT)", incorrect: "at 2:30 yesterday afternoon" },
        { correct: "On Tuesday, Oct. 14 (avoid 'today'/'tomorrow')", incorrect: "Yesterday afternoon" },
      ],
    },
    {
      category: "headlines",
      title: "Headlines & Active Voice",
      badge: "Editorial Voice",
      description: "Headlines must use active, compelling present-tense verbs. No empty clickbait.",
      examples: [
        { correct: "Emirates Orders 65 Airbus A350-900s in $23 Billion Fleet Expansion", incorrect: "You Won't Believe What Emirates Just Bought!" },
        { correct: "NTSB Probes Runway Incursion at JFK Involving Two Jetliners", incorrect: "Incident Investigated at JFK" },
      ],
    },
    {
      category: "media",
      title: "Images & Attribution",
      badge: "Copyright Law",
      description: "No uncredited imagery. Every image must include author/manufacturer attribution.",
      examples: [
        { correct: "Photo credit: 'Airbus S.A.S. / P. Pigeyre' or 'Unsplash / John Doe'", incorrect: "Photo credit: 'Internet' or blank" },
        { correct: "Paste direct high-res CDN or press room URLs (saves server bandwidth)", incorrect: "Uploading 20MB raw uncompressed files" },
      ],
    },
  ];

  const filtered = rules.filter(r => {
    const matchesCategory = activeCategory === "all" || r.category === activeCategory;
    const matchesSearch = !search || 
      r.title.toLowerCase().includes(search.toLowerCase()) || 
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.examples.some(e => e.correct.toLowerCase().includes(search.toLowerCase()) || e.incorrect.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={`space-y-6 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-card via-[#20a6eb]/10 to-card border border-border rounded-2xl p-6 relative overflow-hidden">
        <div className="flex items-start justify-between relative z-10 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-[#20a6eb]/15 text-[#20a6eb]">
                <Plane className="w-5 h-5" />
              </span>
              <h2 className="font-heading font-extrabold text-xl text-foreground">
                RadarDesk Editorial Handbook & AP Style Guide
              </h2>
            </div>
            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              Official journalistic standard for Travel Radar staff writers, regional editors, and contributors. Adhere strictly to these conventions before submitting or publishing.
            </p>
          </div>
          <Badge className="bg-[#20a6eb] text-white hover:bg-[#20a6eb] shrink-0">
            v2026.4 Standards
          </Badge>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rules (e.g. 737 MAX, LHR, numbers, UTC)..."
            className="w-full pl-9 pr-4 py-2 bg-muted/60 border border-border rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#20a6eb]/40"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Rules" },
            { id: "aircraft", label: "Aircraft Models" },
            { id: "ap-style", label: "AP Flight & Codes" },
            { id: "numbers", label: "Numbers" },
            { id: "headlines", label: "Headlines" },
            { id: "media", label: "Media & Credits" },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat.id
                  ? "bg-[#20a6eb] text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((rule, idx) => (
          <div key={idx} className="bg-card border border-border rounded-xl p-5 shadow-sm hover:border-[#20a6eb]/40 transition-colors">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-heading font-bold text-base text-foreground flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#20a6eb]" />
                {rule.title}
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#20a6eb]/10 text-[#20a6eb]">
                {rule.badge}
              </span>
            </div>
            <p className="text-muted-foreground text-xs mb-3.5 leading-relaxed">
              {rule.description}
            </p>
            <div className="space-y-2">
              {rule.examples.map((ex, exIdx) => (
                <div key={exIdx} className="bg-muted/40 rounded-lg p-2.5 text-xs space-y-1.5 border border-border/60">
                  <div className="flex items-start gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span><strong className="font-bold">Correct:</strong> {ex.correct}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-rose-500 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span><strong className="font-bold">Avoid:</strong> {ex.incorrect}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Checklist Footer */}
      <div className="bg-muted/40 border border-border rounded-xl p-5">
        <h4 className="font-heading font-bold text-sm text-foreground mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#20a6eb]" />
          Pre-Publishing RadarDesk Checklist
        </h4>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Aircraft models verified against official manufacturer ICAO codes
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Airport names and IATA codes provided on first mention
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Direct image URL parsed with verified photo credit
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Headline written in active voice, present tense
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Category & Subcategory correctly mapped to website menu
          </li>
          <li className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20a6eb]" />
            Proofread in Split Canvas or Full Preview mode
          </li>
        </ul>
      </div>
    </div>
  );
};
