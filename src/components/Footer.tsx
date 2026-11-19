import logo from "@/assets/logo.png";

const Footer = () => (
  <footer className="border-t border-border bg-card/50 py-6 mt-auto">
    <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-2">
        <img src={logo} alt="RadarDesk" className="w-5 h-5 opacity-70" />
        <span className="font-semibold text-foreground">RadarDesk Editorial Portal</span>
        <span>•</span>
        <span>Internal CMS for Travel Radar</span>
      </div>
      <div className="flex items-center gap-4">
        <a
          href="https://travelradar.aero"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#20a6eb] hover:underline"
        >
          Visit Public Site (travelradar.aero) ↗
        </a>
        <span>•</span>
        <span>Confidential & Internal Use Only</span>
      </div>
    </div>
  </footer>
);

export default Footer;
