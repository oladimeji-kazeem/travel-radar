import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import CategorySection from "@/components/CategorySection";
import TrendingSidebar from "@/components/TrendingSidebar";
import Footer from "@/components/Footer";

const AVIATION_SLUGS = [
  "commercial-aviation",
  "business-aviation",
  "cargo-freight",
  "military-defense",
  "global-carriers",
  "low-cost-carriers",
  "regional-airlines",
  "airline-alliances"
];

const TRAVEL_SLUGS = [
  "destinations",
  "travel-tips-hacks",
  "luxury-travel",
  "sustainable-travel",
  "flight-deals",
  "hotel-offers",
  "points-miles",
  "travel-gear-deals"
];

const REVIEWS_SLUGS = [
  "flight-reviews",
  "lounge-reviews",
  "hotel-resort-reviews",
  "credit-card-reviews",
  "accident-reports",
  "safety-innovations",
  "regulatory-updates",
  "investigations"
];

const Index = () => (
  <div className="min-h-screen relative">
    <FirebaseBackground />
    <Navbar />
    <main>
      <HeroSection />
      
      {/* Category Sections */}
      <CategorySection 
        title="Aviation & Airlines" 
        slugs={AVIATION_SLUGS}
        linkTo="/category/aviation"
        colorClass="bg-blue-600"
        delay={0.1}
      />
      
      <CategorySection 
        title="Travel & Deals" 
        slugs={TRAVEL_SLUGS}
        linkTo="/category/travel"
        colorClass="bg-emerald-600"
        delay={0.2}
      />
      
      <CategorySection 
        title="Reviews & Insights" 
        slugs={REVIEWS_SLUGS}
        linkTo="/category/reviews"
        colorClass="bg-purple-600"
        delay={0.3}
      />

      <TrendingSidebar />
    </main>
    <Footer />
  </div>
);

export default Index;
