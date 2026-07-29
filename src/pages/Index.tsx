import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";
import CategoryBar from "@/components/CategoryBar";
import HeroSection from "@/components/HeroSection";
import NewsGrid from "@/components/NewsGrid";
import TrendingSidebar from "@/components/TrendingSidebar";
import Footer from "@/components/Footer";

const Index = () => (
  <div className="min-h-screen relative">
    <FirebaseBackground />
    <Navbar />
    <CategoryBar />
    <main>
      <HeroSection />
      <NewsGrid />
      <TrendingSidebar />
    </main>
    <Footer />
  </div>
);

export default Index;
