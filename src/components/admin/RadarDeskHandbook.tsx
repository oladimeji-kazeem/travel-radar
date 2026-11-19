import { useState, useMemo } from "react";
import { 
  BookOpen, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Plane, 
  Sparkles, 
  FileText, 
  Camera, 
  Shield, 
  Download, 
  Upload, 
  ExternalLink, 
  Copy, 
  Check, 
  Info,
  Clock,
  Layers,
  Award,
  Globe2,
  Bookmark
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

interface HandbookProps {
  compact?: boolean;
}

export interface HandbookRule {
  id: string;
  category: "handbook" | "aircraft" | "airports" | "numbers" | "time" | "sourcing" | "ethics" | "media" | "headlines";
  document: "handbook" | "ap-style";
  title: string;
  badge: string;
  description: string;
  examples: {
    correct: string;
    incorrect: string;
    note?: string;
  }[];
}

export interface DocumentMeta {
  slug: "handbook" | "ap-style";
  title: string;
  subtitle: string;
  version: string;
  lastUpdated: string;
  pdfUrl?: string;
  pdfFilename?: string;
}

const DEFAULT_DOC_META: Record<string, DocumentMeta> = {
  handbook: {
    slug: "handbook",
    title: "RadarDesk Editorial Operations & Standards Handbook",
    subtitle: "Official editorial policies, sourcing rules, ethics, corrections protocol, and deadline standards for all Travel Radar journalists.",
    version: "v2026.4",
    lastUpdated: "November 2026",
    pdfUrl: "/handbook.pdf",
    pdfFilename: "RadarDesk_Editorial_Handbook_2026.pdf"
  },
  "ap-style": {
    slug: "ap-style",
    title: "RadarDesk Aviation AP Style & Terminology Guide",
    subtitle: "Comprehensive industry nomenclature, manufacturer model hyphenation, airline corporate names, IATA/ICAO airport standards, and metrics.",
    version: "v2026.4",
    lastUpdated: "November 2026",
    pdfUrl: "/ap-style-guide.pdf",
    pdfFilename: "RadarDesk_Aviation_AP_Style_Guide_2026.pdf"
  }
};

const MASTER_RULES: HandbookRule[] = [
  // ------------------------------------------------------------------------
  // AP STYLE: Aircraft Model Designations
  // ------------------------------------------------------------------------
  {
    id: "ap-air-1",
    document: "ap-style",
    category: "aircraft",
    title: "Boeing Commercial Aircraft Designations",
    badge: "AP Strict Standard",
    description: "Follow official Boeing hyphenation conventions. Note that the MAX family uses a space before MAX and no hyphen after Boeing.",
    examples: [
      {
        correct: "Boeing 737-800, Boeing 777-300ER, Boeing 787-9 Dreamliner",
        incorrect: "Boeing 737 800, 777300ER, B787-9",
        note: "Never compress numerals and suffixes without hyphen (e.g. avoid '777300ER')."
      },
      {
        correct: "Boeing 737 MAX 8, Boeing 737 MAX 10",
        incorrect: "Boeing 737-MAX-8, Boeing 737Max8, 737-MAX",
        note: "No hyphen before MAX. Space between MAX and variant numeral."
      },
      {
        correct: "Boeing 777X, Boeing 777-9",
        incorrect: "Boeing 777-X, Boeing 777X-9",
        note: "The program is 777X; specific aircraft models are 777-8 or 777-9."
      }
    ]
  },
  {
    id: "ap-air-2",
    document: "ap-style",
    category: "aircraft",
    title: "Airbus Commercial Aircraft Designations",
    badge: "AP Strict Standard",
    description: "Airbus models feature a capital 'A' followed by three digits, a hyphen, and the variant number. 'neo' is lowercase with no hyphen.",
    examples: [
      {
        correct: "Airbus A320neo, Airbus A321neo, Airbus A330-900neo",
        incorrect: "Airbus A-320 NEO, A320-neo, Airbus A320 Neo",
        note: "'neo' stands for new engine option and is rendered as lowercase attached to model."
      },
      {
        correct: "Airbus A321XLR, Airbus A321LR",
        incorrect: "Airbus A321-XLR, Airbus A321 xlr",
        note: "Range suffixes (XLR, LR) are uppercase without hyphens."
      },
      {
        correct: "Airbus A350-900, Airbus A350-1000",
        incorrect: "Airbus A350/900, A-350-900, Airbus 350",
        note: "Always include the full model name on first mention."
      }
    ]
  },
  {
    id: "ap-air-3",
    document: "ap-style",
    category: "aircraft",
    title: "Regional, Business & Turboprop Aircraft",
    badge: "Nomenclature",
    description: "Regional jets and turboprops must match official ICAO and manufacturer registry designations.",
    examples: [
      {
        correct: "Embraer E195-E2, Embraer E175",
        incorrect: "Embraer 195 E2, E-195",
        note: "The E-Jets E2 family uses a hyphen before E2."
      },
      {
        correct: "ATR 72-600, ATR 42-600",
        incorrect: "ATR72, ATR-72",
        note: "Space between ATR and model, hyphen before series."
      },
      {
        correct: "Bombardier CRJ900, De Havilland Canada Dash 8-400",
        incorrect: "CRJ-900, Q400 (on first mention without Dash 8)",
        note: "Cite full brand name on first mention."
      }
    ]
  },

  // ------------------------------------------------------------------------
  // AP STYLE: Airline Names & Codes
  // ------------------------------------------------------------------------
  {
    id: "ap-airl-1",
    document: "ap-style",
    category: "airports",
    title: "Official Airline Corporate Names",
    badge: "Brand Identity",
    description: "Use official registered corporate names on first mention. Watch out for unique spacing like Delta Air Lines.",
    examples: [
      {
        correct: "Delta Air Lines (two words for 'Air Lines')",
        incorrect: "Delta Airlines",
        note: "Delta's legal and official brand name is two words: Air Lines."
      },
      {
        correct: "KLM Royal Dutch Airlines, British Airways, United Airlines",
        incorrect: "KLM Airlines, British Airways Ltd, United Air Lines",
        note: "United is one word ('Airlines'); Delta is two words ('Air Lines')."
      },
      {
        correct: "Singapore Airlines, Emirates (not 'Emirates Airlines')",
        incorrect: "Emirates Airline / Airlines",
        note: "The brand is simply 'Emirates'."
      }
    ]
  },
  {
    id: "ap-airl-2",
    document: "ap-style",
    category: "airports",
    title: "Airports & IATA 3-Letter Codes",
    badge: "Global Standard",
    description: "On first mention in any story, provide the City, Official Airport Name, and 3-letter IATA code in parentheses.",
    examples: [
      {
        correct: "London Heathrow Airport (LHR), New York John F. Kennedy International Airport (JFK)",
        incorrect: "Heathrow, JFK, LHR (on first mention without city and airport name)",
        note: "Second mention and beyond can use 'Heathrow', 'JFK', or the code."
      },
      {
        correct: "Tokyo Haneda Airport (HND), Dubai International Airport (DXB)",
        incorrect: "Tokyo Airport, Dubai Airport",
        note: "Multi-airport cities require specific airport identification."
      },
      {
        correct: "Subsequent mentions: 'Flights between LHR and DXB increased'",
        incorrect: "Repeating 'London Heathrow Airport' in every paragraph",
        note: "Use abbreviations to keep copy brisk and readable after first mention."
      }
    ]
  },
  {
    id: "ap-airl-3",
    document: "ap-style",
    category: "airports",
    title: "Flight Numbers, Routing & Runways",
    badge: "Nomenclature",
    description: "Flight numbers always capitalize 'Flight' without '#' or 'No.'. Use en-dashes or 'to' for city pairs.",
    examples: [
      {
        correct: "Delta Air Lines Flight 1284, British Airways Flight 9",
        incorrect: "Delta Flight #1284, BA009, flight 9",
        note: "Never use '#' or pound sign before flight numerals."
      },
      {
        correct: "London to Singapore, or LHR–SIN (with en-dash)",
        incorrect: "London/Singapore, LHR-SIN (with hyphen for city pairs)",
        note: "Use clean city names or proper en-dash notation."
      },
      {
        correct: "Runway 09L/27R, Runway 22",
        incorrect: "the left runway 9, runway number 22",
        note: "Capitalize 'Runway' followed by official runway heading number."
      }
    ]
  },

  // ------------------------------------------------------------------------
  // AP STYLE: Numbers, Altitudes & Speeds
  // ------------------------------------------------------------------------
  {
    id: "ap-num-1",
    document: "ap-style",
    category: "numbers",
    title: "AP Style Number Conventions",
    badge: "AP Standard",
    description: "Spell out whole numbers one through nine. Use numerals for 10 and above. Always use numerals for aviation measurements and percentages.",
    examples: [
      {
        correct: "four aircraft, eight pilots, 14 destinations, 350 passengers",
        incorrect: "4 aircraft, 8 pilots, fourteen destinations",
        note: "Numbers 1-9 spelled out; 10+ as figures."
      },
      {
        correct: "Always use numerals for: 5%, 8 knots, 3 miles, 45 minutes",
        incorrect: "five percent, eight knots, three miles",
        note: "Measurements, percentages, and time durations always use numerals."
      },
      {
        correct: "$23 billion order, €4.5 million engine overhaul",
        incorrect: "23,000,000,000 dollars, four million Euros",
        note: "Use currency symbols and 'million'/'billion' words."
      }
    ]
  },
  {
    id: "ap-num-2",
    document: "ap-style",
    category: "numbers",
    title: "Altitudes, Speeds & Aeronautical Units",
    badge: "Technical Rigor",
    description: "State altitudes in feet (or Flight Levels when citing ATC readouts) and speeds in knots or Mach numbers.",
    examples: [
      {
        correct: "35,000 feet, cruising at Flight Level 380 (FL380)",
        incorrect: "35000 ft., 35k feet, 38000 level",
        note: "Include commas in thousands of feet."
      },
      {
        correct: "480 knots (552 mph; 889 km/h), Mach 0.85",
        incorrect: "480 knots per hour, 480 kts",
        note: "'Knots' already means nautical miles per hour; avoid 'knots per hour'."
      }
    ]
  },
  {
    id: "ap-time-1",
    document: "ap-style",
    category: "time",
    title: "Universal Time (UTC) & Local Timezones",
    badge: "Global Standard",
    description: "Aviation is round-the-clock worldwide. All incident reports, flight departure times, and breaking announcements must cite UTC with local time.",
    examples: [
      {
        correct: "14:30 UTC (10:30 a.m. EDT), on Tuesday, Oct. 14",
        incorrect: "at 2:30 yesterday afternoon",
        note: "Avoid relative terms like 'yesterday' or 'today'—state explicit day and date."
      },
      {
        correct: "08:00 Zulu / UTC",
        incorrect: "8:00 AM UTC",
        note: "Use 24-hour clock for UTC (14:00 UTC) and 12-hour for civilian US local (10:00 a.m. EDT)."
      }
    ]
  },

  // ------------------------------------------------------------------------
  // HANDBOOK: Sourcing, Quotes & Verification
  // ------------------------------------------------------------------------
  {
    id: "hb-src-1",
    document: "handbook",
    category: "sourcing",
    title: "Primary Source Verification Hierarchy",
    badge: "Core Ethics",
    description: "Never publish unverified rumors from social media. Rely on official aviation regulatory bodies and verified airline statements.",
    examples: [
      {
        correct: "Official safety board releases (FAA, NTSB, EASA, ICAO, AAIB, BEA)",
        incorrect: "Unverified passenger tweets or speculative YouTube flight bloggers",
        note: "Official accident investigation agencies are the sole authoritative source on incident causes."
      },
      {
        correct: "Direct corporate press office communications or verified SEC/regulatory filings",
        incorrect: "Anonymous forum postings on PPRuNe or Airliners.net without independent verification",
        note: "Forum threads can provide leads, but never serve as published attribution."
      }
    ]
  },
  {
    id: "hb-src-2",
    document: "handbook",
    category: "sourcing",
    title: "Attribution & Direct Quotes",
    badge: "Journalism Standard",
    description: "Every statement of fact, statistic, or quotation not independently witnessed must be attributed to its originator.",
    examples: [
      {
        correct: "'...according to Boeing's Q3 commercial deliveries report.'",
        incorrect: "Stating delivery quantities as unreferenced claims",
        note: "Name the report, spokesperson, or agency clearly."
      },
      {
        correct: "'said Sir Tim Clark, President of Emirates.' (attributive phrase after quote)",
        incorrect: "Fabricating or condensing quotes without bracketed ellipses",
        note: "Quoted remarks must be verbatim; bracket changes: '[the airline]'."
      }
    ]
  },
  {
    id: "hb-eth-1",
    document: "handbook",
    category: "ethics",
    title: "Corrections, Updates & Transparency",
    badge: "Editorial Integrity",
    description: "When an article contains a factual error, issue an immediate update with a transparent correction note at the bottom. Never silently edit.",
    examples: [
      {
        correct: "Correction (Nov. 3): An earlier version of this article misstated the delivery date of the A350. The correct delivery year is 2027.",
        incorrect: "Quietly modifying the text without alerting readers",
        note: "Transparency builds institutional credibility with our readers."
      },
      {
        correct: "Update (16:20 UTC): Adds comment from the Federal Aviation Administration.",
        incorrect: "Rewriting the article as breaking news without an update log",
        note: "Chronological updates preserve journalistic audit trail."
      }
    ]
  },
  {
    id: "hb-eth-2",
    document: "handbook",
    category: "ethics",
    title: "Sponsored Travel, Press Trips & Reviews",
    badge: "Conflict of Interest",
    description: "Full disclosure is mandatory whenever an airline, hotel, or tourism board provides complimentary flights, tickets, or accommodations.",
    examples: [
      {
        correct: "'Disclosure: Travel Radar was a guest of Singapore Airlines on this inaugural flight, but all reviews and editorial opinions remain strictly independent.'",
        incorrect: "Omitting travel support or publishing PR praise as neutral journalism",
        note: "Every review flight must carry our standard disclosure box at the top."
      },
      {
        correct: "Staff writers must never promise positive coverage in exchange for seat upgrades or access",
        incorrect: "Trading favorable editorial coverage for corporate perks",
        note: "Violations result in immediate termination of editorial credentials."
      }
    ]
  },
  {
    id: "hb-head-1",
    document: "handbook",
    category: "headlines",
    title: "Headlines: Active Voice vs Clickbait",
    badge: "RadarDesk Voice",
    description: "Headlines must be authoritative, timely, and feature strong present-tense active verbs. Sensationalized clickbait is strictly prohibited.",
    examples: [
      {
        correct: "Emirates Orders 65 Airbus A350-900s in $23 Billion Fleet Expansion",
        incorrect: "You Won't Believe What Emirates Just Spent Billions On!",
        note: "Inform readers directly of the news; do not withhold key facts."
      },
      {
        correct: "NTSB Probes Runway Incursion at JFK Involving Two Commercial Jetliners",
        incorrect: "Terrifying Near-Disaster at JFK Leaves Passengers in Panic",
        note: "Avoid sensational adjectives like 'terrifying', 'horrific', or 'unbelievable'."
      }
    ]
  },
  {
    id: "hb-med-1",
    document: "handbook",
    category: "media",
    title: "Image Credits & Copyright Compliance",
    badge: "Legal Standard",
    description: "Every cover image and in-body photograph must carry a verified credit. We respect photographers and copyright holders.",
    examples: [
      {
        correct: "Photo: Airbus S.A.S. / P. Pigeyre",
        incorrect: "Photo: Internet, Google, or leaving credit blank",
        note: "Include manufacturer press credit or official agency attribution."
      },
      {
        correct: "Photo: Unsplash / John Doe (via Unsplash License)",
        incorrect: "Hotlinking low-res unauthorized social media screenshots",
        note: "Ensure proper usage rights prior to embedding."
      }
    ]
  }
];

export const RadarDeskHandbook = ({ compact = false }: HandbookProps) => {
  const { isAdmin } = useAuth();
  const [selectedDoc, setSelectedDoc] = useState<"all" | "handbook" | "ap-style">("all");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Admin upload modal state
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [targetDoc, setTargetDoc] = useState<"handbook" | "ap-style">("handbook");
  const [customVersion, setCustomVersion] = useState("v2026.5");
  const [customPdfUrl, setCustomPdfUrl] = useState("");
  const [docMeta, setDocMeta] = useState<Record<string, DocumentMeta>>(() => {
    try {
      const stored = localStorage.getItem("tr_handbook_meta");
      if (stored) return JSON.parse(stored);
    } catch {}
    return DEFAULT_DOC_META;
  });

  const handleCopyRule = (rule: HandbookRule) => {
    const text = `RadarDesk Guidance [${rule.title}]:\n${rule.description}\n✓ Correct: ${rule.examples[0]?.correct}\n✗ Avoid: ${rule.examples[0]?.incorrect}`;
    navigator.clipboard.writeText(text);
    setCopiedId(rule.id);
    toast.success(`Copied guidance: ${rule.title}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveDocMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...docMeta,
      [targetDoc]: {
        ...docMeta[targetDoc],
        version: customVersion.trim() || docMeta[targetDoc].version,
        pdfUrl: customPdfUrl.trim() || docMeta[targetDoc].pdfUrl,
        lastUpdated: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })
      }
    };
    setDocMeta(updated);
    try {
      localStorage.setItem("tr_handbook_meta", JSON.stringify(updated));
    } catch {}
    toast.success(`Updated ${docMeta[targetDoc].title} (${customVersion})`);
    setAdminModalOpen(false);
  };

  const filteredRules = useMemo(() => {
    return MASTER_RULES.filter((r) => {
      const matchesDoc = selectedDoc === "all" || r.document === selectedDoc;
      const matchesCat = activeCategory === "all" || r.category === activeCategory;
      const q = search.toLowerCase().trim();
      const matchesSearch = !q || 
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.badge.toLowerCase().includes(q) ||
        r.examples.some(e => e.correct.toLowerCase().includes(q) || e.incorrect.toLowerCase().includes(q) || (e.note && e.note.toLowerCase().includes(q)));

      return matchesDoc && matchesCat && matchesSearch;
    });
  }, [selectedDoc, activeCategory, search]);

  return (
    <div className={`space-y-6 ${compact ? "text-xs" : "text-sm"}`}>
      {/* Top Banner & Overview */}
      <div className="bg-gradient-to-r from-card via-[#20a6eb]/10 to-card border border-border rounded-2xl p-6 relative overflow-hidden shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 rounded-lg bg-[#20a6eb]/15 text-[#20a6eb]">
                <Plane className="w-5 h-5" />
              </span>
              <h2 className="font-heading font-extrabold text-xl text-foreground">
                RadarDesk Standards, Editorial Handbook & AP Style Guide
              </h2>
            </div>
            <p className="text-muted-foreground text-xs max-w-2xl leading-relaxed">
              The authoritative journalistic standard for Travel Radar journalists, editors, and contributors. Both official PDF manuals are summarized below with real-time keyword search.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Download Official PDFs */}
            <a
              href={docMeta.handbook.pdfUrl || "#"}
              target="_blank"
              rel="noreferrer"
              download={docMeta.handbook.pdfFilename}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card hover:bg-muted text-foreground text-xs font-bold rounded-xl border border-border shadow-sm transition-all"
              title="Download Editorial Handbook PDF"
            >
              <Download className="w-3.5 h-3.5 text-[#20a6eb]" />
              <span>Handbook PDF</span>
            </a>

            <a
              href={docMeta["ap-style"].pdfUrl || "#"}
              target="_blank"
              rel="noreferrer"
              download={docMeta["ap-style"].pdfFilename}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-card hover:bg-muted text-foreground text-xs font-bold rounded-xl border border-border shadow-sm transition-all"
              title="Download AP Style Guide PDF"
            >
              <Download className="w-3.5 h-3.5 text-[#20a6eb]" />
              <span>AP Style PDF</span>
            </a>

            {/* Admin Upload / Update Trigger */}
            {isAdmin && (
              <Dialog open={adminModalOpen} onOpenChange={setAdminModalOpen}>
                <DialogTrigger asChild>
                  <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#20a6eb] hover:bg-[#20a6eb]/90 text-white text-xs font-bold rounded-xl shadow-sm transition-all">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Admin PDF Version</span>
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                      <Upload className="w-4 h-4 text-[#20a6eb]" />
                      Update Manuals & Upload New PDF Versions
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSaveDocMeta} className="space-y-4 py-2 text-xs">
                    <div>
                      <label className="font-bold text-muted-foreground uppercase block mb-1">
                        Select Document to Update
                      </label>
                      <select
                        value={targetDoc}
                        onChange={(e) => {
                          const doc = e.target.value as "handbook" | "ap-style";
                          setTargetDoc(doc);
                          setCustomVersion(docMeta[doc].version);
                          setCustomPdfUrl(docMeta[doc].pdfUrl || "");
                        }}
                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl font-semibold outline-none text-foreground"
                      >
                        <option value="handbook">Editorial Operations Handbook</option>
                        <option value="ap-style">Aviation AP Style Guide</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-muted-foreground uppercase block mb-1">
                        Version Number
                      </label>
                      <input
                        type="text"
                        value={customVersion}
                        onChange={(e) => setCustomVersion(e.target.value)}
                        placeholder="e.g. v2026.5"
                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl outline-none text-foreground"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-muted-foreground uppercase block mb-1">
                        PDF Download URL / Storage Path
                      </label>
                      <input
                        type="url"
                        value={customPdfUrl}
                        onChange={(e) => setCustomPdfUrl(e.target.value)}
                        placeholder="https://... or /documents/handbook.pdf"
                        className="w-full px-3 py-2 bg-muted/40 border border-border rounded-xl outline-none text-foreground"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Host the compiled PDF in your site assets, public folder, or CDN.
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                      <button
                        type="button"
                        onClick={() => setAdminModalOpen(false)}
                        className="px-3 py-1.5 text-muted-foreground hover:text-foreground font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-[#20a6eb] text-white font-bold rounded-lg shadow-sm"
                      >
                        Publish Update
                      </button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </div>

      {/* Document Selection Tabs & Search */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Document Tabs */}
          <div className="bg-muted/60 p-1 rounded-xl border border-border flex items-center gap-1 w-full sm:w-auto text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setSelectedDoc("all"); setActiveCategory("all"); }}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                selectedDoc === "all"
                  ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Standards ({MASTER_RULES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => { setSelectedDoc("handbook"); setActiveCategory("all"); }}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                selectedDoc === "handbook"
                  ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Editorial Handbook</span>
            </button>
            <button
              type="button"
              onClick={() => { setSelectedDoc("ap-style"); setActiveCategory("all"); }}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                selectedDoc === "ap-style"
                  ? "bg-background text-[#20a6eb] shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Aviation AP Style</span>
            </button>
          </div>

          {/* Quick Version Indicators */}
          <div className="hidden lg:flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Handbook: <strong className="text-foreground">{docMeta.handbook.version}</strong>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#20a6eb]" />
              AP Style: <strong className="text-foreground">{docMeta["ap-style"].version}</strong>
            </span>
          </div>
        </div>

        {/* Search Input & Category Pills */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="relative w-full sm:flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rules, aircraft (737 MAX, A350), airport codes (LHR), numbers, quotes, citations..."
              className="w-full pl-9 pr-4 py-2 bg-card border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#20a6eb]/40 text-foreground"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 text-xs">
            {[
              { id: "all", label: "All Categories" },
              { id: "aircraft", label: "Aircraft Models" },
              { id: "airports", label: "Airports & Airlines" },
              { id: "numbers", label: "Numbers & Altitudes" },
              { id: "time", label: "UTC Times" },
              { id: "sourcing", label: "Sourcing & Quotes" },
              { id: "ethics", label: "Ethics & Corrections" },
              { id: "headlines", label: "Headlines" },
              { id: "media", label: "Media Credits" }
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors text-[11px] font-semibold ${
                  activeCategory === cat.id
                    ? "bg-[#20a6eb] text-white font-bold"
                    : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredRules.length === 0 ? (
          <div className="col-span-full p-12 text-center bg-card rounded-2xl border border-border space-y-2">
            <Search className="w-8 h-8 text-muted-foreground mx-auto opacity-30" />
            <p className="font-bold text-foreground text-sm">No guidelines matching &ldquo;{search}&rdquo;</p>
            <p className="text-xs text-muted-foreground">Try searching for an aircraft model like &quot;737 MAX&quot;, an airport code like &quot;LHR&quot;, or &quot;attribution&quot;.</p>
          </div>
        ) : (
          filteredRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:border-[#20a6eb]/40 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#20a6eb]/10 text-[#20a6eb]">
                      {rule.document === "ap-style" ? <Plane className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                    </div>
                    <h3 className="font-heading font-bold text-sm text-foreground">
                      {rule.title}
                    </h3>
                  </div>

                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#20a6eb]/10 text-[#20a6eb] shrink-0">
                    {rule.badge}
                  </span>
                </div>

                <p className="text-muted-foreground text-xs mb-3.5 leading-relaxed">
                  {rule.description}
                </p>

                {/* Practical Examples */}
                <div className="space-y-2">
                  {rule.examples.map((ex, exIdx) => (
                    <div key={exIdx} className="bg-muted/30 rounded-xl p-3 text-xs space-y-1.5 border border-border/60">
                      <div className="flex items-start gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <div>
                          <strong className="font-bold">Correct:</strong> {ex.correct}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-rose-500 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <div>
                          <strong className="font-bold">Avoid:</strong> {ex.incorrect}
                        </div>
                      </div>
                      {ex.note && (
                        <p className="text-[11px] text-muted-foreground/90 pl-5.5 italic pt-0.5 border-t border-border/40">
                          💡 {ex.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Card Footer: Copy rule for quick reference */}
              <div className="pt-3 mt-3 border-t border-border/50 flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground font-semibold capitalize">
                  {rule.document === "ap-style" ? "✈️ AP Style Guide" : "📘 Editorial Handbook"}
                </span>

                <button
                  type="button"
                  onClick={() => handleCopyRule(rule)}
                  className="inline-flex items-center gap-1 text-[#20a6eb] hover:underline font-bold"
                >
                  {copiedId === rule.id ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-500">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Guidance</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pre-Publishing Checklist */}
      <div className="bg-muted/30 border border-border rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-foreground font-heading font-bold text-sm">
          <Shield className="w-4 h-4 text-[#20a6eb]" />
          <h3>Mandatory Pre-Publishing Editorial Checklist</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Every article submitted for editorial review must comply with these six baseline checks.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-muted-foreground pt-1">
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Aircraft Designations
            </span>
            <p className="text-[11px]">Exact hyphenation checked (e.g. Boeing 737 MAX 8, Airbus A350-900).</p>
          </div>
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Airports & IATA Codes
            </span>
            <p className="text-[11px]">City, full airport name, and IATA code in parentheses on first mention.</p>
          </div>
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Sourcing & Attribution
            </span>
            <p className="text-[11px]">Primary source regulatory bodies or airline corporate communications cited.</p>
          </div>
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Active Headlines
            </span>
            <p className="text-[11px]">Written in present tense with strong verbs. Zero clickbait adjectives.</p>
          </div>
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Universal Time (UTC)
            </span>
            <p className="text-[11px]">Incident occurrences and schedules mapped with UTC and local timezone.</p>
          </div>
          <div className="p-3 bg-card border border-border rounded-xl space-y-1">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> Photo Copyright
            </span>
            <p className="text-[11px]">Mandatory photographer or manufacturer press credit specified.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
