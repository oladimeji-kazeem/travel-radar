import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

const SOCIAL_LINKS = [
  {
    name: "X",
    handle: "@travelradar",
    href: "https://x.com",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: "Threads",
    handle: "@travelradar",
    href: "https://threads.net",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12.186 24C5.467 24 0 18.533 0 11.814 0 5.094 5.467-.373 12.186-.373c6.643 0 12.019 5.297 12.019 11.966 0 .685-.058 1.365-.173 2.032h-4.053c.092-.663.14-1.336.14-2.032 0-4.382-3.551-7.933-7.933-7.933-4.382 0-7.933 3.551-7.933 7.933 0 4.382 3.551 7.933 7.933 7.933 2.923 0 5.498-1.583 6.844-3.926l3.528 1.99C22.68 21.724 17.754 24 12.186 24z" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    handle: "@travelradar",
    href: "https://tiktok.com",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.27 6.27 0 0 0 1.84-4.49V8.78a8.28 8.28 0 0 0 4.93 1.62v-3.71z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    handle: "@travelradar",
    href: "https://instagram.com",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    handle: "TravelRadar",
    href: "https://facebook.com",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    handle: "@travelradar",
    href: "https://youtube.com",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

const Footer = () => (
  <footer className="border-t border-border bg-card/50 backdrop-blur-sm">
    <div className="container py-12">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img src={logo} alt="Travel Radar" className="w-8 h-8" width={32} height={32} />
            <span className="font-heading font-bold text-foreground">Travel Radar</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">
            Aviation News, Air Travel News, Insight & Analysis. Your trusted source for everything aviation.
          </p>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#20a6eb] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#20a6eb]"></span>
            </span>
            <span className="text-xs font-semibold text-[#20a6eb]">Live 24/7 Global Flight Radar</span>
          </div>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Categories</h4>
          <ul className="space-y-2">
            {[
              { name: "Live News", slug: "breaking-news" },
              { name: "Aviation", slug: "aviation" },
              { name: "Airlines", slug: "airlines" },
              { name: "Travel", slug: "travel" },
              { name: "Incidents & Accidents", slug: "incidents" },
              { name: "Aircraft Sales", slug: "aircraft-sales" },
            ].map((cat) => (
              <li key={cat.slug}>
                <Link to={`/category/${cat.slug}`} className="text-sm text-muted-foreground hover:text-[#20a6eb] transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Quick Links</h4>
          <ul className="space-y-2">
            <li>
              <Link to="/search" className="text-sm text-muted-foreground hover:text-[#20a6eb] transition-colors">
                Search Articles
              </Link>
            </li>
            <li>
              <Link to="/auth" className="text-sm font-semibold text-[#20a6eb] hover:underline transition-colors flex items-center gap-1.5">
                <span>Join Travel Radar</span>
                <span className="text-xs">→</span>
              </Link>
            </li>
            <li>
              <Link to="/careers" className="text-sm text-muted-foreground hover:text-[#20a6eb] transition-colors">
                Careers & Opportunities
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-foreground mb-4">Connect With Us</h4>
          <p className="text-xs text-muted-foreground mb-3">Follow real-time fleet & flight updates:</p>
          <div className="grid grid-cols-2 gap-2">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 p-2 rounded-lg bg-muted/60 border border-border/80 text-muted-foreground hover:text-[#20a6eb] hover:border-[#20a6eb]/40 hover:bg-[#20a6eb]/5 transition-all group"
                aria-label={`Follow Travel Radar on ${item.name}`}
              >
                <span className="group-hover:text-[#20a6eb] transition-colors">{item.icon}</span>
                <span className="text-xs font-semibold text-foreground group-hover:text-[#20a6eb] transition-colors">{item.name}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">© 2026 Travel Radar. All rights reserved.</p>
        <div className="flex gap-4">
          <a href="#" className="text-xs text-muted-foreground hover:text-[#20a6eb] transition-colors">Privacy Policy</a>
          <a href="#" className="text-xs text-muted-foreground hover:text-[#20a6eb] transition-colors">Terms of Use</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
