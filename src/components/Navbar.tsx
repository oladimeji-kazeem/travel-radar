import { Plane, User, LogOut, Shield, Settings, TrendingUp, ExternalLink, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/lib/db";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.png";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAdmin, isContentManager, signOut } = useAuth();
  const navigate = useNavigate();

  const { data: userProfile } = useQuery({
    queryKey: ["navbar-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await db.from("profiles").select("display_name, avatar_url").eq("user_id", user.id).single();
      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
    enabled: !!user,
  });

  return (
    <header className="sticky top-0 z-50 bg-card/90 backdrop-blur-xl border-b border-border shadow-sm">
      <div className="container flex items-center justify-between h-16 gap-4">
        {/* Brand / Logo */}
        <Link to="/cms" className="flex items-center gap-3 shrink-0 group">
          <img src={logo} alt="RadarDesk" className="w-8 h-8 rounded-lg" width={32} height={32} />
          <div className="flex items-center gap-2">
            <span className="font-heading font-extrabold text-lg text-foreground tracking-tight group-hover:text-primary transition-colors">
              RadarDesk
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              Writer's Portal
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          <Link
            to="/cms"
            className="px-3 py-1.5 rounded-lg text-foreground hover:bg-muted transition-colors"
          >
            Writer's Portal
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              System Settings
            </Link>
          )}
          {(isAdmin || isContentManager) && (
            <Link
              to="/cms?tab=analytics"
              className="px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              Platform Analytics
            </Link>
          )}
          <a
            href="https://travelradar.aero"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-[#20a6eb] hover:bg-[#20a6eb]/5 transition-colors"
          >
            <span>Live Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </nav>

        {/* Right Action / User Menu */}
        <div className="flex items-center gap-3">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 outline-none p-1 rounded-full hover:ring-2 hover:ring-primary/20 transition-all">
                <div className="w-9 h-9 rounded-full bg-muted border border-border overflow-hidden flex items-center justify-center">
                  {userProfile?.avatar_url ? (
                    <img src={userProfile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-card border-border shadow-xl">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none text-foreground">{userProfile?.display_name || 'Writer'}</p>
                    <p className="text-xs leading-none text-muted-foreground truncate">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem onClick={() => navigate('/cms')} className="cursor-pointer">
                  <Plane className="mr-2 h-4 w-4" />
                  <span>Writer's Portal</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Profile Settings</span>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer">
                    <Shield className="mr-2 h-4 w-4" />
                    <span>System Settings</span>
                  </DropdownMenuItem>
                )}
                {(isAdmin || isContentManager) && (
                  <DropdownMenuItem onClick={() => navigate('/cms?tab=analytics')} className="cursor-pointer">
                    <TrendingUp className="mr-2 h-4 w-4" />
                    <span>Platform Analytics</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem onClick={() => signOut()} className="cursor-pointer text-red-500 focus:text-red-600 focus:bg-red-500/10">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center px-4 py-2 bg-[#20a6eb] text-white text-sm font-semibold rounded-lg hover:bg-[#20a6eb]/90 shadow-sm shadow-[#20a6eb]/25 transition-all"
            >
              Sign In
            </Link>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 text-muted-foreground hover:text-foreground"
            aria-label="Toggle Navigation"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card/98 backdrop-blur-xl p-4 space-y-2">
          <Link
            to="/cms"
            onClick={() => setMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted"
          >
            Writer's Portal
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              System Settings
            </Link>
          )}
          {(isAdmin || isContentManager) && (
            <Link
              to="/cms?tab=analytics"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              Platform Analytics
            </Link>
          )}
          <a
            href="https://travelradar.aero"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[#20a6eb] hover:bg-[#20a6eb]/5"
          >
            <span>Visit WordPress Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </header>
  );
};

export default Navbar;
