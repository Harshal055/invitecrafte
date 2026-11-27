import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Mail, Lock, User, ArrowRight } from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";
import { STARTER_TEMPLATES } from "@design-engine/index.js";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("Priya Deshmukh");
  const [email, setEmail] = useState("priya@invitecraft.in");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { loginWithApi, registerWithApi } = useInviteStore();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await loginWithApi({ email, password });
      } else {
        await registerWithApi({ name, email, password });
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-65px)] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-[#E6DFD3] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-[#4C1D95]">
          <Sparkles className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-widest">
            InviteCraft Creator Studio
          </span>
        </div>

        <h1 className="mt-3 font-invite-serif text-3xl font-bold text-[#1E1B2E]">
          {mode === "login" ? "Welcome back" : "Create your free account"}
        </h1>
        <p className="mt-1 text-sm text-[#645E78]">
          Start designing on your phone and refine seamlessly on PC.
        </p>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#F3EFE8] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
              mode === "login" ? "bg-white text-[#4C1D95] shadow-sm" : "text-[#645E78]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
              mode === "signup" ? "bg-white text-[#4C1D95] shadow-sm" : "text-[#645E78]"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-[#1E1B2E]">Full Name</label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2.5 focus-within:border-[#4C1D95]">
                <User className="h-4 w-4 text-[#645E78]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-transparent text-sm outline-none"
                  placeholder="Priya Deshmukh"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1E1B2E]">Email Address</label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2.5 focus-within:border-[#4C1D95]">
              <Mail className="h-4 w-4 text-[#645E78]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1B2E]">Password</label>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F5] px-3 py-2.5 focus-within:border-[#4C1D95]">
              <Lock className="h-4 w-4 text-[#645E78]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4C1D95] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3B1378] disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? "Authenticating…"
              : mode === "login"
              ? "Sign In to Studio"
              : "Create Free Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#645E78]">
          Demo account pre-filled (<code className="font-mono">priya@invitecraft.in / demo1234</code>) — connected to real JWT auth.
        </p>
      </div>

      <div className="hidden lg:flex flex-col items-center">
        <div className="w-full max-w-xs">
          <InvitationCard
            designData={STARTER_TEMPLATES[1].designData}
            guestName="Sneha"
          />
        </div>
        <p className="mt-4 text-xs text-[#645E78]">
          Live backend sync · Mobile + PC + Personalized Web Links
        </p>
      </div>
    </div>
  );
}
