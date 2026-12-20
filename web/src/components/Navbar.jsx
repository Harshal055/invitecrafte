import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CalendarHeart, LayoutTemplate, Users, ScanLine, BadgeIndianRupee, LogOut, Plus } from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <path d="M4 30V15C4 8 9.4 2 16 2s12 6 12 13v15z" fill="var(--color-brand)" />
        <path d="M9 30V16c0-4.6 3.1-8 7-8s7 3.4 7 8v14z" fill="var(--color-accent)" />
        <path d="M9 18l7 6 7-6" fill="none" stroke="var(--color-brand)" strokeWidth="2" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-ink">InviteCraft</span>
    </span>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, events, logout } = useInviteStore();

  // Guests and Check-in follow the event being worked on, not just the newest one
  const openEventId = pathname.match(/^\/(?:events|editor)\/([^/]+)/)?.[1];
  const eventId = events.some((e) => e.id === openEventId) ? openEventId : events[0]?.id;

  const navItems = [
    { to: "/dashboard", label: "Events", icon: CalendarHeart },
    { to: "/templates", label: "Templates", icon: LayoutTemplate },
    ...(eventId && isAuthenticated
      ? [
          { to: `/events/${eventId}/share`, label: "Guests", icon: Users },
          { to: `/events/${eventId}/checkin`, label: "Check-in", icon: ScanLine },
        ]
      : []),
    { to: "/pricing", label: "Plans", icon: BadgeIndianRupee },
  ];

  function handleSignOut() {
    logout();
    navigate("/auth");
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="InviteCraft home">
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden h-full items-center gap-6 md:flex">
            {navItems.map(({ to, label }) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full items-center border-b-2 pt-0.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-brand text-brand"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/templates" className="btn btn-primary hidden sm:inline-flex">
              <Plus className="h-4 w-4" />
              New invitation
            </Link>
            {isAuthenticated ? (
              <>
                <span className="hidden px-1 text-right text-sm leading-tight lg:block">
                  <span className="block font-semibold">{user.name.split(" ")[0]}</span>
                  <span className="block text-xs capitalize text-muted">{user.plan} plan</span>
                </span>
                <button type="button" onClick={handleSignOut} aria-label="Sign out" title="Sign out" className="btn-icon">
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link to="/auth" className="btn btn-secondary">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium ${
                active ? "text-brand" : "text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
