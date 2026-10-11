import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import FirebaseBackground from "@/components/FirebaseBackground";
import Navbar from "@/components/Navbar";

const Unauthorized = () => {
  return (
    <div className="min-h-screen relative bg-background flex flex-col">
      <FirebaseBackground />
      <Navbar />
      <div className="flex-1 flex items-center justify-center container py-12">
        <div className="bg-card border border-border border-t-2 border-t-[#20a6eb] p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <ShieldAlert className="w-16 h-16 text-destructive mx-auto mb-6" />
          <h1 className="font-heading font-extrabold text-2xl mb-2 text-foreground">
            Access Denied
          </h1>
          <p className="text-muted-foreground mb-8">
            You do not have permission to view this page. This area is restricted to internal team members.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
