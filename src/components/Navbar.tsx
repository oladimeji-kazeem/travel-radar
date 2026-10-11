import { Search, Menu, X, Plane, User, LogOut, Shield, Settings, Briefcase, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.png";

interface SubcategoryItem {
  name: string;
  slug: string;
  description: string;
}

const FALLBACK_SUBCATEGORIES: Record<string, SubcategoryItem[]> = {
  aviation: [
    { name: "Commercial Aviation", slug: "commercial-aviation", description: "Airline operations, routes, fleet developments, and network strategy" },
    { name: "Business Aviation", slug: "business-aviation", description: "Corporate aircraft, private charter services, and executive travel" },
    { name: "Cargo & Freight", slug: "cargo-freight", description: "Global air cargo logistics, freight hubs, and dedicated freighters" },
    { name: "Military & Defense", slug: "military-defense", description: "Air defense technology, tactical transports, and aerospace innovation" },
  ],
  airlines: [
    { name: "Global Carriers", slug: "global-carriers", description: "International flag carriers, long-haul networks, and mega-hubs" },
    { name: "Low-Cost Carriers", slug: "low-cost-carriers", description: "Budget airlines, low-fare routes, and point-to-point networks" },
    { name: "Regional Airlines", slug: "regional-airlines", description: "Feeder networks, turboprops, and regional commuter developments" },
    { name: "Airline Alliances", slug: "airline-alliances", description: "Star Alliance, oneworld, SkyTeam partnerships, and joint ventures" },
  ],
  travel: [
    { name: "Destinations", slug: "destinations", description: "Curated destination spotlights, transit guides, and itinerary highlights" },
    { name: "Travel Tips & Hacks", slug: "travel-tips-hacks", description: "Airport security tricks, packing essentials, and travel efficiency" },
    { name: "Luxury Travel", slug: "luxury-travel", description: "Five-star resorts, private suites, and bespoke luxury travel experiences" },
    { name: "Sustainable Travel", slug: "sustainable-travel", description: "Eco-friendly tourism, carbon offsets, and low-impact exploration" },
  ],
  incidents: [
    { name: "Accident Reports", slug: "accident-reports", description: "Official safety board investigations and verified accident findings" },
    { name: "Safety Innovations", slug: "safety-innovations", description: "Next-gen avionics, runway warning systems, and flight safety gear" },
    { name: "Regulatory Updates", slug: "regulatory-updates", description: "FAA, EASA, ICAO safety directives and mandatory airworthiness rules" },
    { name: "Investigations", slug: "investigations", description: "In-depth investigative reports into aviation occurrences and hearings" },
  ],
  "aircraft-sales": [
    { name: "Commercial Aircraft", slug: "commercial-aircraft", description: "Airliner transactions, commercial fleet purchases, and lease agreements" },
    { name: "Private Jets", slug: "private-jets", description: "Pre-owned and factory-new business jets and executive turboprops" },
    { name: "Helicopters", slug: "helicopters", description: "Civil rotorcraft, offshore transport helicopters, and utility aircraft" },
    { name: "Parts & Leasing", slug: "parts-leasing", description: "Aircraft engine leasing, spare part inventory, and aircraft financing" },
  ],
  "deals-points": [
    { name: "Flight Deals", slug: "flight-deals", description: "Mistake fares, premium economy deals, and flash airfare promotions" },
    { name: "Hotel Offers", slug: "hotel-offers", description: "Luxury property promotions, weekend stay discounts, and suite upgrades" },
    { name: "Points & Miles", slug: "points-miles", description: "Frequent flyer programs, redemption sweet spots, and mileage transfers" },
    { name: "Travel Gear Deals", slug: "travel-gear-deals", description: "Discounts on noise-canceling headphones, carry-on bags, and travel gear" },
  ],
  reviews: [
    { name: "Flight Reviews", slug: "flight-reviews", description: "Firsthand cabin reviews across Economy, Premium, Business, and First" },
    { name: "Lounge Reviews", slug: "lounge-reviews", description: "Comprehensive airport lounge ratings, culinary reviews, and amenities" },
    { name: "Hotel & Resort Reviews", slug: "hotel-resort-reviews", description: "Unbiased reviews of top airport hotels and luxury resorts worldwide" },
    { name: "Credit Card Reviews", slug: "credit-card-reviews", description: "Travel credit card comparisons, lounge perks, and welcome bonuses" },
  ],
};

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const { user, isAdmin, isAuthor, isHR, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');
  const isCmsPage = location.pathname.startsWith('/cms');
  const isPortalPage = isAdminPage || isCmsPage;

  const handleMouseEnter = (key: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setActiveDropdown(key);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 150);
  };

  useEffect(() => {
    setActiveDropdown(null);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const { data: categories } = useQuery({
    queryKey: ["navbar-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name, slug, description, parent_id").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: userProfile } = useQuery({
    queryKey: ["navbar-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from("profiles").select("display_name, avatar_url").eq("user_id", user.id).single();
      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
    enabled: !!user,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  // Dynamic subcategory filtering helper with high-availability fallback
  const getChildren = (parentSlug: string) => {
    const parent = categories?.find(c => c.slug === parentSlug);
    const dbChildren = parent ? categories?.filter(c => c.parent_id === parent.id) : [];
    if (dbChildren && dbChildren.length > 0) return dbChildren;
    return FALLBACK_SUBCATEGORIES[parentSlug] || [];
  };

  const aviationSubcategories = getChildren("aviation");
  const airlinesSubcategories = getChildren("airlines");
  const travelSubcategories = getChildren("travel");
  const incidentsSubcategories = getChildren("incidents");
  const aircraftSalesSubcategories = getChildren("aircraft-sales");
  const dealsSubcategories = getChildren("deals-points");
  const reviewsSubcategories = getChildren("reviews");
  
  const mainParentSlugs = ["aviation", "airlines", "travel", "incidents", "breaking-news", "aircraft-sales", "deals-points", "reviews"];

  const otherCategories = categories?.filter((cat) => 
    !cat.parent_id && !mainParentSlugs.includes(cat.slug)
  ) || [];

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
      <div className="container flex items-center justify-between h-16 gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <img src={logo} alt="Travel Radar" className="w-9 h-9" width={36} height={36} />
          <span className="font-heading font-bold text-lg text-foreground hidden sm:block shrink-0">
            Travel Radar
          </span>
        </Link>

        <div ref={navContainerRef} className="hidden lg:flex items-center gap-1">
          {!isPortalPage && (
            <div className="flex items-center gap-0.5 xl:gap-1">
              {/* Live News Direct Link */}
              <Link
                to="/category/breaking-news"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-bold text-[#20a6eb] transition-colors hover:bg-[#20a6eb]/10"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#20a6eb] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#20a6eb]"></span>
                </span>
                Live News
              </Link>

              {/* Aviation Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => handleMouseEnter("aviation")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "aviation" ? null : "aviation")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                    activeDropdown === "aviation" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                  )}
                  aria-expanded={activeDropdown === "aviation"}
                >
                  <span>Aviation</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      activeDropdown === "aviation" && "rotate-180 text-[#20a6eb]"
                    )}
                  />
                </button>
                {activeDropdown === "aviation" && (
                  <div className="absolute left-0 top-full pt-1.5 z-50">
                    <div className="w-[500px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-4 shadow-xl shadow-black/10 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Aviation Intelligence</span>
                        <Link
                          to="/category/aviation"
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-semibold text-[#20a6eb] hover:underline"
                        >
                          View All Aviation &rarr;
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {aviationSubcategories.map((subcat) => (
                          <Link
                            key={subcat.slug}
                            to={`/category/${subcat.slug}`}
                            onClick={() => setActiveDropdown(null)}
                            className="group block rounded-lg p-2.5 transition-colors hover:bg-[#20a6eb]/10"
                          >
                            <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">
                              {subcat.name}
                            </div>
                            <p className="line-clamp-2 text-xs text-muted-foreground mt-1">
                              {subcat.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Airlines Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => handleMouseEnter("airlines")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "airlines" ? null : "airlines")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                    activeDropdown === "airlines" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                  )}
                  aria-expanded={activeDropdown === "airlines"}
                >
                  <span>Airlines</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      activeDropdown === "airlines" && "rotate-180 text-[#20a6eb]"
                    )}
                  />
                </button>
                {activeDropdown === "airlines" && (
                  <div className="absolute left-0 top-full pt-1.5 z-50">
                    <div className="w-[500px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-4 shadow-xl shadow-black/10 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Global Airline Radar</span>
                        <Link
                          to="/category/airlines"
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-semibold text-[#20a6eb] hover:underline"
                        >
                          View All Airlines &rarr;
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {airlinesSubcategories.map((subcat) => (
                          <Link
                            key={subcat.slug}
                            to={`/category/${subcat.slug}`}
                            onClick={() => setActiveDropdown(null)}
                            className="group block rounded-lg p-2.5 transition-colors hover:bg-[#20a6eb]/10"
                          >
                            <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">
                              {subcat.name}
                            </div>
                            <p className="line-clamp-2 text-xs text-muted-foreground mt-1">
                              {subcat.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Travel Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => handleMouseEnter("travel")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "travel" ? null : "travel")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                    activeDropdown === "travel" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                  )}
                  aria-expanded={activeDropdown === "travel"}
                >
                  <span>Travel</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      activeDropdown === "travel" && "rotate-180 text-[#20a6eb]"
                    )}
                  />
                </button>
                {activeDropdown === "travel" && (
                  <div className="absolute left-0 top-full pt-1.5 z-50">
                    <div className="w-[500px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-4 shadow-xl shadow-black/10 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Destinations & Guides</span>
                        <Link
                          to="/category/travel"
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-semibold text-[#20a6eb] hover:underline"
                        >
                          View All Travel &rarr;
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {travelSubcategories.map((subcat) => (
                          <Link
                            key={subcat.slug}
                            to={`/category/${subcat.slug}`}
                            onClick={() => setActiveDropdown(null)}
                            className="group block rounded-lg p-2.5 transition-colors hover:bg-[#20a6eb]/10"
                          >
                            <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">
                              {subcat.name}
                            </div>
                            <p className="line-clamp-2 text-xs text-muted-foreground mt-1">
                              {subcat.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Incidents & Accidents Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => handleMouseEnter("incidents")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "incidents" ? null : "incidents")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                    activeDropdown === "incidents" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                  )}
                  aria-expanded={activeDropdown === "incidents"}
                >
                  <span>Incidents & Accidents</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      activeDropdown === "incidents" && "rotate-180 text-[#20a6eb]"
                    )}
                  />
                </button>
                {activeDropdown === "incidents" && (
                  <div className="absolute left-0 top-full pt-1.5 z-50">
                    <div className="w-[500px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-4 shadow-xl shadow-black/10 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Safety & Investigations</span>
                        <Link
                          to="/category/incidents"
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-semibold text-[#20a6eb] hover:underline"
                        >
                          View All Incidents &rarr;
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {incidentsSubcategories.map((subcat) => (
                          <Link
                            key={subcat.slug}
                            to={`/category/${subcat.slug}`}
                            onClick={() => setActiveDropdown(null)}
                            className="group block rounded-lg p-2.5 transition-colors hover:bg-[#20a6eb]/10"
                          >
                            <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">
                              {subcat.name}
                            </div>
                            <p className="line-clamp-2 text-xs text-muted-foreground mt-1">
                              {subcat.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Commercials Dropdown (Mega Menu) */}
              <div
                className="relative"
                onMouseEnter={() => handleMouseEnter("commercials")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "commercials" ? null : "commercials")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                    activeDropdown === "commercials" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                  )}
                  aria-expanded={activeDropdown === "commercials"}
                >
                  <span>Commercials</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      activeDropdown === "commercials" && "rotate-180 text-[#20a6eb]"
                    )}
                  />
                </button>
                {activeDropdown === "commercials" && (
                  <div className="absolute right-0 top-full pt-1.5 z-50">
                    <div className="w-[780px] lg:w-[840px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 grid grid-cols-3 gap-6">
                      {/* Column 1: Aircraft Sales */}
                      <div>
                        <Link
                          to="/category/aircraft-sales"
                          onClick={() => setActiveDropdown(null)}
                          className="font-heading font-bold text-sm text-foreground mb-3 flex items-center justify-between border-b border-border pb-2 group"
                        >
                          <span className="flex items-center gap-2 group-hover:text-[#20a6eb] transition-colors">
                            <span className="w-1.5 h-4 bg-[#20a6eb] rounded-full"></span>
                            Aircraft Sales
                          </span>
                          <span className="text-xs text-[#20a6eb] font-normal group-hover:underline">All &rarr;</span>
                        </Link>
                        <div className="flex flex-col gap-1">
                          {aircraftSalesSubcategories.map((subcat) => (
                            <Link
                              key={subcat.slug}
                              to={`/category/${subcat.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className="group block rounded-md p-2 transition-colors hover:bg-[#20a6eb]/10"
                            >
                              <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs text-muted-foreground mt-0.5">
                                {subcat.description}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>

                      {/* Column 2: Deals & Points */}
                      <div>
                        <Link
                          to="/category/deals-points"
                          onClick={() => setActiveDropdown(null)}
                          className="font-heading font-bold text-sm text-foreground mb-3 flex items-center justify-between border-b border-border pb-2 group"
                        >
                          <span className="flex items-center gap-2 group-hover:text-[#20a6eb] transition-colors">
                            <span className="w-1.5 h-4 bg-[#20a6eb] rounded-full"></span>
                            Deals & Points
                          </span>
                          <span className="text-xs text-[#20a6eb] font-normal group-hover:underline">All &rarr;</span>
                        </Link>
                        <div className="flex flex-col gap-1">
                          {dealsSubcategories.map((subcat) => (
                            <Link
                              key={subcat.slug}
                              to={`/category/${subcat.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className="group block rounded-md p-2 transition-colors hover:bg-[#20a6eb]/10"
                            >
                              <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs text-muted-foreground mt-0.5">
                                {subcat.description}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>

                      {/* Column 3: Reviews */}
                      <div>
                        <Link
                          to="/category/reviews"
                          onClick={() => setActiveDropdown(null)}
                          className="font-heading font-bold text-sm text-foreground mb-3 flex items-center justify-between border-b border-border pb-2 group"
                        >
                          <span className="flex items-center gap-2 group-hover:text-[#20a6eb] transition-colors">
                            <span className="w-1.5 h-4 bg-[#20a6eb] rounded-full"></span>
                            Reviews
                          </span>
                          <span className="text-xs text-[#20a6eb] font-normal group-hover:underline">All &rarr;</span>
                        </Link>
                        <div className="flex flex-col gap-1">
                          {reviewsSubcategories.map((subcat) => (
                            <Link
                              key={subcat.slug}
                              to={`/category/${subcat.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className="group block rounded-md p-2 transition-colors hover:bg-[#20a6eb]/10"
                            >
                              <div className="text-sm font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs text-muted-foreground mt-0.5">
                                {subcat.description}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Other Categories Dropdown */}
              {otherCategories.length > 0 && (
                <div
                  className="relative"
                  onMouseEnter={() => handleMouseEnter("more")}
                  onMouseLeave={handleMouseLeave}
                >
                  <button
                    type="button"
                    onClick={() => setActiveDropdown(activeDropdown === "more" ? null : "more")}
                    className={cn(
                      "inline-flex h-9 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-[#20a6eb]",
                      activeDropdown === "more" ? "text-[#20a6eb] bg-[#20a6eb]/10" : "text-muted-foreground"
                    )}
                    aria-expanded={activeDropdown === "more"}
                  >
                    <span>More</span>
                    <ChevronDown
                      className={cn(
                        "w-3.5 h-3.5 transition-transform duration-200",
                        activeDropdown === "more" && "rotate-180 text-[#20a6eb]"
                      )}
                    />
                  </button>
                  {activeDropdown === "more" && (
                    <div className="absolute right-0 top-full pt-1.5 z-50">
                      <div className="w-[220px] rounded-xl border border-border bg-popover/95 backdrop-blur-xl p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                        <div className="flex flex-col gap-1">
                          {otherCategories.map((cat) => (
                            <Link
                              key={cat.slug}
                              to={`/category/${cat.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className="block rounded-md p-2 text-sm font-medium text-foreground hover:bg-[#20a6eb]/10 hover:text-[#20a6eb] transition-colors"
                            >
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearch} className="hidden md:flex items-center bg-muted rounded-lg px-3 py-2 gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="bg-transparent text-sm outline-none w-40 placeholder:text-muted-foreground"
            />
          </form>
          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/cms"
                className="hidden sm:inline-flex items-center px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
              >
                CMS
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 outline-none">
                  <div className="w-9 h-9 rounded-full bg-muted border border-border overflow-hidden flex items-center justify-center hover:ring-2 hover:ring-primary/30 transition-all">
                    {userProfile?.avatar_url ? (
                      <img src={userProfile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-card border-border shadow-lg">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-foreground">{userProfile?.display_name || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Profile Settings</span>
                  </DropdownMenuItem>
                  
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground">
                      <Shield className="mr-2 h-4 w-4" />
                      <span>IT Admin</span>
                    </DropdownMenuItem>
                  )}
                  {isAuthor && (
                    <DropdownMenuItem onClick={() => navigate('/cms')} className="cursor-pointer hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground">
                      <Plane className="mr-2 h-4 w-4" />
                      <span>CMS Dashboard</span>
                    </DropdownMenuItem>
                  )}
                  {isHR && (
                    <DropdownMenuItem onClick={() => navigate('/hr')} className="cursor-pointer hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground">
                      <Briefcase className="mr-2 h-4 w-4" />
                      <span>HR Dashboard</span>
                    </DropdownMenuItem>
                  )}
                  
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem onClick={() => signOut()} className="cursor-pointer text-red-500 focus:text-red-600 focus:bg-red-500/10">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center px-4 py-2 bg-[#20a6eb] text-white text-sm font-semibold rounded-lg hover:bg-[#20a6eb]/90 shadow-sm shadow-[#20a6eb]/25 transition-all"
            >
              Join Travel Radar
            </Link>
          )}
          <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2 text-muted-foreground hover:text-foreground">
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-border bg-card/95 backdrop-blur-xl max-h-[80vh] overflow-y-auto">
          <nav className="container py-4 flex flex-col gap-1">
            {/* Live News First on Mobile */}
            <Link
              to="/category/breaking-news"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 text-sm font-bold text-[#20a6eb] transition-colors rounded-md hover:bg-[#20a6eb]/10 mb-1"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#20a6eb] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#20a6eb]"></span>
              </span>
              Live News
            </Link>
            
            {[
              { name: "Aviation", slug: "aviation" },
              { name: "Airlines", slug: "airlines" },
              { name: "Travel", slug: "travel" },
              { name: "Incidents & Accidents", slug: "incidents" },
              { name: "Aircraft Sales", slug: "aircraft-sales" },
              { name: "Deals & Points", slug: "deals-points" },
              { name: "Reviews", slug: "reviews" }
            ].map((parent) => {
              const subcats = getChildren(parent.slug);
              return (
                <div key={parent.slug} className="flex flex-col border-b border-border/40 py-1">
                  <Link
                    to={`/category/${parent.slug}`}
                    onClick={() => setMenuOpen(false)}
                    className="px-3 py-2 text-sm font-semibold text-foreground hover:bg-[#20a6eb]/10 hover:text-[#20a6eb] rounded-md transition-colors"
                  >
                    {parent.name}
                  </Link>
                  {subcats.length > 0 && (
                    <div className="grid grid-cols-1 pl-4 pb-1 gap-0.5">
                      {subcats.map((child) => (
                        <Link
                          key={child.slug}
                          to={`/category/${child.slug}`}
                          onClick={() => setMenuOpen(false)}
                          className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-[#20a6eb] hover:bg-[#20a6eb]/10 rounded-md transition-colors flex items-center gap-1.5"
                        >
                          <span className="text-[#20a6eb]/60">↳</span> {child.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            
            {user && (
              <Link to="/cms" onClick={() => setMenuOpen(false)} className="px-3 py-2.5 text-sm font-semibold text-[#20a6eb] mt-2">
                CMS Dashboard
              </Link>
            )}
            {!user && (
              <Link
                to="/auth"
                onClick={() => setMenuOpen(false)}
                className="mt-3 text-center py-2.5 px-4 bg-[#20a6eb] text-white text-sm font-semibold rounded-lg hover:bg-[#20a6eb]/90 transition-colors shadow-sm shadow-[#20a6eb]/25"
              >
                Join Travel Radar
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
