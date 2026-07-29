import { Search, Menu, X, Plane } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const { data: categories } = useQuery({
    queryKey: ["navbar-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("name, slug, description").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const aviationSubcategories = categories?.filter((cat) => AVIATION_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const airlinesSubcategories = categories?.filter((cat) => AIRLINES_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const travelSubcategories = categories?.filter((cat) => TRAVEL_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const incidentsSubcategories = categories?.filter((cat) => INCIDENTS_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const aircraftSalesSubcategories = categories?.filter((cat) => AIRCRAFT_SALES_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const dealsSubcategories = categories?.filter((cat) => DEALS_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  const reviewsSubcategories = categories?.filter((cat) => REVIEWS_SUBCATEGORY_SLUGS.includes(cat.slug)) || [];
  
  const otherCategories = categories?.filter((cat) => 
    !AVIATION_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !AIRLINES_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !TRAVEL_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !INCIDENTS_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !AIRCRAFT_SALES_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !DEALS_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    !REVIEWS_SUBCATEGORY_SLUGS.includes(cat.slug) && 
    cat.slug !== "aviation" && 
    cat.slug !== "airlines" &&
    cat.slug !== "travel" &&
    cat.slug !== "incidents"
  ) || [];

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
      <div className="container flex items-center justify-between h-16 gap-4">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="Travel Radar" className="w-9 h-9" width={36} height={36} />
          <span className="font-heading font-bold text-lg text-foreground hidden sm:block">
            Travel Radar
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          <NavigationMenu>
            <NavigationMenuList>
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
              
              {/* Aircraft Sales Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Aircraft Sales
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {aircraftSalesSubcategories.map((subcat) => (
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
              
              {/* Deals & Points Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Deals & Points
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {dealsSubcategories.map((subcat) => (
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

              {/* Reviews Dropdown */}
              <NavigationMenuItem>
                <NavigationMenuTrigger className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Reviews
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                    {reviewsSubcategories.map((subcat) => (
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
              
              {/* Other Categories */}
              {otherCategories.map((cat) => (
                <NavigationMenuItem key={cat.slug}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="group inline-flex h-10 w-max items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-primary focus:bg-accent focus:text-primary focus:outline-none disabled:pointer-events-none disabled:opacity-50"
                  >
                    {cat.name}
                  </Link>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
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
            <button
              onClick={() => signOut()}
              className="hidden sm:inline-flex items-center px-4 py-2 bg-muted text-foreground text-sm font-semibold rounded-lg hover:bg-muted/80 transition-colors"
            >
              Sign Out
            </button>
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
        <div className="lg:hidden border-t border-border bg-card/95 backdrop-blur-xl">
          <nav className="container py-4 flex flex-col gap-1">
            {categories?.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                onClick={() => setMenuOpen(false)}
                className={`px-3 py-2.5 text-sm font-medium transition-colors rounded-md hover:bg-accent ${
                  (AVIATION_SUBCATEGORY_SLUGS.includes(cat.slug) || AIRLINES_SUBCATEGORY_SLUGS.includes(cat.slug) || TRAVEL_SUBCATEGORY_SLUGS.includes(cat.slug) || INCIDENTS_SUBCATEGORY_SLUGS.includes(cat.slug) || AIRCRAFT_SALES_SUBCATEGORY_SLUGS.includes(cat.slug) || DEALS_SUBCATEGORY_SLUGS.includes(cat.slug) || REVIEWS_SUBCATEGORY_SLUGS.includes(cat.slug))
                    ? "ml-4 text-muted-foreground/80 hover:text-primary"
                    : "text-muted-foreground hover:text-primary"
                }`}
              >
                {(AVIATION_SUBCATEGORY_SLUGS.includes(cat.slug) || AIRLINES_SUBCATEGORY_SLUGS.includes(cat.slug) || TRAVEL_SUBCATEGORY_SLUGS.includes(cat.slug) || INCIDENTS_SUBCATEGORY_SLUGS.includes(cat.slug) || AIRCRAFT_SALES_SUBCATEGORY_SLUGS.includes(cat.slug) || DEALS_SUBCATEGORY_SLUGS.includes(cat.slug) || REVIEWS_SUBCATEGORY_SLUGS.includes(cat.slug)) ? `↳ ${cat.name}` : cat.name}
              </Link>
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
