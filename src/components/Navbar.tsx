import { Search, Menu, X, Plane, User, LogOut, Shield, Settings, Briefcase } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.png";

const AVIATION_SUBCATEGORY_SLUGS = [
  "commercial-aviation",
  "business-aviation",
  "cargo-freight",
  "military-defense"
];

const AIRLINES_SUBCATEGORY_SLUGS = [
  "global-carriers",
  "low-cost-carriers",
  "regional-airlines",
  "airline-alliances"
];

const TRAVEL_SUBCATEGORY_SLUGS = [
  "destinations",
  "travel-tips-hacks",
  "luxury-travel",
  "sustainable-travel"
];

const INCIDENTS_SUBCATEGORY_SLUGS = [
  "accident-reports",
  "safety-innovations",
  "regulatory-updates",
  "investigations"
];

const AIRCRAFT_SALES_SUBCATEGORY_SLUGS = [
  "commercial-aircraft",
  "private-jets",
  "helicopters",
  "parts-leasing"
];

const DEALS_SUBCATEGORY_SLUGS = [
  "flight-deals",
  "hotel-offers",
  "points-miles",
  "travel-gear-deals"
];

const REVIEWS_SUBCATEGORY_SLUGS = [
  "flight-reviews",
  "lounge-reviews",
  "hotel-resort-reviews",
  "credit-card-reviews"
];

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, isAdmin, isAuthor, isHR, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');
  const isCmsPage = location.pathname.startsWith('/cms');
  const isPortalPage = isAdminPage || isCmsPage;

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

  // Dynamic subcategory filtering helper
  const getChildren = (parentSlug: string) => {
    const parent = categories?.find(c => c.slug === parentSlug);
    if (!parent) return [];
    return categories?.filter(c => c.parent_id === parent.id) || [];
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

  const breakingNewsCategory = categories?.find(cat => cat.slug === "breaking-news");


  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
      <div className="container flex items-center justify-between h-16 gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <img src={logo} alt="Travel Radar" className="w-9 h-9" width={36} height={36} />
          <span className="font-heading font-bold text-lg text-foreground hidden sm:block shrink-0">
            Travel Radar
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          {!isPortalPage && (
            <NavigationMenu>
              <NavigationMenuList>
              {/* Breaking News First */}
              {breakingNewsCategory && (
                <NavigationMenuItem>
                  <Link
                    to={`/category/${breakingNewsCategory.slug}`}
                    className="group inline-flex h-10 w-max items-center justify-center rounded-md px-3 py-2 text-sm font-bold text-red-600 transition-colors hover:bg-accent hover:text-red-700 focus:bg-accent focus:outline-none"
                  >
                    {breakingNewsCategory.name}
                  </Link>
                </NavigationMenuItem>
              )}
              
              {/* Aviation Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Aviation
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {aviationSubcategories.map((subcat) => (
                      <li key={subcat.slug}>
                        <Link
                          to={`/category/${subcat.slug}`}
                          className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                        >
                          <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                            {subcat.description}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              
              {/* Airlines Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Airlines
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {airlinesSubcategories.map((subcat) => (
                      <li key={subcat.slug}>
                        <Link
                          to={`/category/${subcat.slug}`}
                          className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                        >
                          <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                            {subcat.description}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              
              {/* Travel Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Travel
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {travelSubcategories.map((subcat) => (
                      <li key={subcat.slug}>
                        <Link
                          to={`/category/${subcat.slug}`}
                          className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                        >
                          <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                            {subcat.description}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              
              {/* Incidents Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Incidents & Accidents
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {incidentsSubcategories.map((subcat) => (
                      <li key={subcat.slug}>
                        <Link
                          to={`/category/${subcat.slug}`}
                          className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                        >
                          <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                          <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                            {subcat.description}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
              
              {/* Commercials Dropdown (Mega Menu) */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Commercials
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="p-6 w-[400px] md:w-[700px] lg:w-[900px] grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Column 1: Aircraft Sales */}
                    <div>
                      <h4 className="font-heading font-bold text-foreground mb-4 flex items-center gap-2 border-b border-border pb-2">
                        <span className="w-1.5 h-4 bg-primary rounded-full"></span>
                        Aircraft Sales
                      </h4>
                      <ul className="flex flex-col gap-1">
                        {aircraftSalesSubcategories.map((subcat) => (
                          <li key={subcat.slug}>
                            <Link
                              to={`/category/${subcat.slug}`}
                              className="block select-none rounded-md p-2.5 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                            >
                              <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                                {subcat.description}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    {/* Column 2: Deals & Points */}
                    <div>
                      <h4 className="font-heading font-bold text-foreground mb-4 flex items-center gap-2 border-b border-border pb-2">
                        <span className="w-1.5 h-4 bg-primary rounded-full"></span>
                        Deals & Points
                      </h4>
                      <ul className="flex flex-col gap-1">
                        {dealsSubcategories.map((subcat) => (
                          <li key={subcat.slug}>
                            <Link
                              to={`/category/${subcat.slug}`}
                              className="block select-none rounded-md p-2.5 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                            >
                              <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                                {subcat.description}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Column 3: Reviews */}
                    <div>
                      <h4 className="font-heading font-bold text-foreground mb-4 flex items-center gap-2 border-b border-border pb-2">
                        <span className="w-1.5 h-4 bg-primary rounded-full"></span>
                        Reviews
                      </h4>
                      <ul className="flex flex-col gap-1">
                        {reviewsSubcategories.map((subcat) => (
                          <li key={subcat.slug}>
                            <Link
                              to={`/category/${subcat.slug}`}
                              className="block select-none rounded-md p-2.5 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                            >
                              <div className="text-sm font-semibold leading-none">{subcat.name}</div>
                              <p className="line-clamp-2 text-xs leading-snug text-muted-foreground mt-1.5">
                                {subcat.description}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              
              {/* Other Categories (Grouped into More) */}
              {otherCategories.length > 0 && (
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                    More
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-[250px] gap-2 p-4">
                      {otherCategories.map((cat) => (
                        <li key={cat.slug}>
                          <Link
                            to={`/category/${cat.slug}`}
                            className="block select-none rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-semibold leading-none">{cat.name}</div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )}
            </NavigationMenuList>
          </NavigationMenu>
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
              className="hidden sm:inline-flex items-center px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
            >
              Sign In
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
            {/* Breaking News First on Mobile */}
            {breakingNewsCategory && (
              <Link
                to={`/category/${breakingNewsCategory.slug}`}
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2.5 text-sm font-bold text-red-600 transition-colors rounded-md hover:bg-accent hover:text-red-700"
              >
                {breakingNewsCategory.name}
              </Link>
            )}
            
            {categories?.filter(cat => !cat.parent_id && cat.slug !== "breaking-news").map((parent) => (
              <div key={parent.slug} className="flex flex-col">
                <Link
                  to={`/category/${parent.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-accent rounded-md transition-colors"
                >
                  {parent.name}
                </Link>
                {categories?.filter(child => child.parent_id === parent.id).map((child) => (
                  <Link
                    key={child.slug}
                    to={`/category/${child.slug}`}
                    onClick={() => setMenuOpen(false)}
                    className="ml-6 px-3 py-1.5 text-xs font-medium text-muted-foreground/80 hover:text-primary hover:bg-accent rounded-md transition-colors"
                  >
                    ↳ {child.name}
                  </Link>
                ))}
              </div>
            ))}
            {!user && (
              <Link to="/auth" onClick={() => setMenuOpen(false)} className="px-3 py-2.5 text-sm font-semibold text-primary">
                Sign In
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
