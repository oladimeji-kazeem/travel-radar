import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

const Footer = () => (
  <footer className="border-t border-border bg-card/50 backdrop-blur-sm">
    <div className="container py-12">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img src={logo} alt="Travel Radar" className="w-8 h-8" width={32} height={32} />
            <span className="font-heading font-bold text-foreground">Travel Radar</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Aviation News, Air Travel News, Insight & Analysis. Your trusted source for everything aviation.
          </p>
        </div>
        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Categories</h4>
          <ul className="space-y-2">
            {[
              { name: "Breaking News", slug: "breaking-news" },
              { name: "Aviation", slug: "aviation" },
              { name: "Airlines", slug: "airlines" },
              { name: "Travel", slug: "travel" },
              { name: "Incidents", slug: "incidents" },
            ].map((cat) => (
              <li key={cat.slug}>
                <Link to={`/category/${cat.slug}`} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Quick Links</h4>
          <ul className="space-y-2">
            <li><Link to="/search" className="text-sm text-muted-foreground hover:text-primary transition-colors">Search</Link></li>
            <li><Link to="/auth" className="text-sm text-muted-foreground hover:text-primary transition-colors">Sign In</Link></li>
            <li><Link to="/careers" className="text-sm text-muted-foreground hover:text-primary transition-colors">Careers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Connect</h4>
          <ul className="space-y-2">
            {["Facebook", "X (Twitter)", "Instagram", "Google News"].map((link) => (
              <li key={link}>
                <a href="#" className="text-sm text-muted-foreground hover:text-primary transition-colors">{link}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">© 2026 Travel Radar. All rights reserved.</p>
        <div className="flex gap-4">
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">Privacy Policy</a>
          <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">Terms of Use</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
