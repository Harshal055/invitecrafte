import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Sparkles, LayoutDashboard, Palette, Send, ScanLine, LogIn } from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";

export default function Navbar() {
  const { pathname } = useLocation();
  const { isAuthenticated, user } = useInviteStore();

  const navItems = [
    { to: "/dashboard", label: "Studio", icon: LayoutDashboard },
    { to: "/templates", label: "AI & Templates", icon: Palette },
    { to: "/events/evt-rahul-priya/share", label: "Guests & Privacy", icon: Send },
    { to: "/events/evt-rahul-priya/checkin", label: "Gate QR", icon: ScanLine },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFD3]/90 bg-[#FAF8F5]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4C1D95] to-[#1B1035] text-[#F5D08A] shadow-md shadow-[#4C1D95]/20 ring-1 ring-[#C6A15B]/40">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-invite-serif text-2xl font-bold tracking-tight text-[#1E1B2E]">
              Invite<span className="text-[#4C1D95]">Craft</span>
            </span>
            <span className="hidden rounded-full bg-[#1B1035] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-[#F5D08A] sm:inline-block">
              AI
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || (to !== "/" && pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#4C1D95] text-white shadow-xs"
                    : "text-[#645E78] hover:bg-[#F3EFE8] hover:text-[#1E1B2E]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link
                to="/templates"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4C1D95] to-[#3B1378] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#4C1D95]/20 transition hover:opacity-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F5D08A]" />
                AI Create
              </Link>
              <Link
                to="/auth"
                title="Switch account"
                className="hidden items-center gap-2 rounded-full border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1B2E] sm:inline-flex"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B1035] text-[#F5D08A]">
                  {user.name.slice(0, 1)}
                </span>
                <span>{user.name.split(" ")[0]}</span>
              </Link>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-bold text-white hover:bg-[#3B1378]"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
