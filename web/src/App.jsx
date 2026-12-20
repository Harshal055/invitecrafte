import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import TemplateGalleryPage from "./pages/TemplateGalleryPage";
import EditorPage from "./pages/EditorPage";
import GuestSharingPage from "./pages/GuestSharingPage";
import CheckInPage from "./pages/CheckInPage";
import PricingPage from "./pages/PricingPage";
import PublicInvitePage from "./pages/PublicInvitePage";
import PublicEventAccessPage from "./pages/PublicEventAccessPage";
import NotFoundPage from "./pages/NotFoundPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import { useInviteStore } from "./store/useInviteStore";

function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isGuestInvite = pathname.startsWith("/i/") || pathname.startsWith("/e/");
  const syncFromServer = useInviteStore((s) => s.syncFromServer);
  const logout = useInviteStore((s) => s.logout);

  useEffect(() => {
    if (!isGuestInvite) {
      syncFromServer();
    }
  }, [isGuestInvite, syncFromServer]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    function handleExpired() {
      logout();
      navigate("/auth", { state: { notice: "Your session has expired. Please sign in again." } });
    }
    window.addEventListener("invitecraft:session-expired", handleExpired);
    return () => window.removeEventListener("invitecraft:session-expired", handleExpired);
  }, [logout, navigate]);

  // Pages that only make sense when signed in send visitors to sign in.
  // Public pages (home, pricing) stay put unless the visitor tried to save something.
  useEffect(() => {
    function handleAuthRequired(e) {
      const path = window.location.pathname;
      const creatorPage = /^\/(dashboard|templates|editor|events)(\/|$)/.test(path);
      const triedToSave = e.detail?.method && e.detail.method !== "GET";
      if (path === "/auth" || (!creatorPage && !triedToSave)) return;
      navigate("/auth", { state: { notice: "Please sign in to continue." } });
    }
    window.addEventListener("invitecraft:auth-required", handleAuthRequired);
    return () => window.removeEventListener("invitecraft:auth-required", handleAuthRequired);
  }, [navigate]);

  return (
    <div className={`min-h-screen bg-canvas text-ink ${isGuestInvite ? "" : "pb-20 md:pb-0"}`}>
      {!isGuestInvite && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/templates" element={<TemplateGalleryPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/editor/:id" element={<EditorPage />} />
        <Route path="/events/:id/share" element={<GuestSharingPage />} />
        <Route path="/events/:id/checkin" element={<CheckInPage />} />
        <Route path="/i/:token" element={<PublicInvitePage />} />
        <Route path="/e/:slug" element={<PublicEventAccessPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
