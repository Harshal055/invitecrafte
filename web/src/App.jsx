import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import TemplateGalleryPage from "./pages/TemplateGalleryPage";
import EditorPage from "./pages/EditorPage";
import GuestSharingPage from "./pages/GuestSharingPage";
import CheckInPage from "./pages/CheckInPage";
import PublicInvitePage from "./pages/PublicInvitePage";
import PublicEventAccessPage from "./pages/PublicEventAccessPage";
import { useInviteStore } from "./store/useInviteStore";

function AppShell() {
  const { pathname } = useLocation();
  const isGuestInvite = pathname.startsWith("/i/") || pathname.startsWith("/e/");
  const syncFromServer = useInviteStore((s) => s.syncFromServer);

  useEffect(() => {
    if (!isGuestInvite) {
      syncFromServer();
    }
  }, [isGuestInvite, syncFromServer]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E1B2E]">
      {!isGuestInvite && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/templates" element={<TemplateGalleryPage />} />
        <Route path="/editor/:id" element={<EditorPage />} />
        <Route path="/events/:id/share" element={<GuestSharingPage />} />
        <Route path="/events/:id/checkin" element={<CheckInPage />} />
        <Route path="/i/:token" element={<PublicInvitePage />} />
        <Route path="/e/:slug" element={<PublicEventAccessPage />} />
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
