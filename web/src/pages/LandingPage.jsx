import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, CheckCheck } from "lucide-react";
import InvitationCard from "../components/InvitationCard";
import PromptForm from "../components/PromptForm";
import { Logo } from "../components/Navbar";
import { DESIGN_THEMES, STARTER_TEMPLATES, applyAiDesignInstruction } from "@design-engine/index.js";
import { SUBSCRIPTION_PLANS } from "@shared-types/index.js";

const LANGUAGES = ["English", "Marathi", "Hindi", "Gujarati", "Tamil"];

const SAMPLE_REPLIES = [
  { name: "Amit Kulkarni", reply: "Coming, 2 seats", tone: "text-success" },
  { name: "Rohit Patil", reply: "Maybe", tone: "text-accent-ink" },
  { name: "Sneha Joshi", reply: "Opened, no reply yet", tone: "text-muted" },
];

export default function LandingPage() {
  const [guestName, setGuestName] = useState("Amit");
  const [themeId, setThemeId] = useState("emerald-heritage");
  const [language, setLanguage] = useState("English");

  const base = STARTER_TEMPLATES[0].designData;
  const design = {
    ...(language === "English" ? base : applyAiDesignInstruction(base, language)),
    themeId,
  };

  return (
    <div>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-16">
        <div className="flex flex-col justify-center">
          <h1 className="text-balance font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            One celebration. An invitation for every guest by name.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            Design your card, send each guest their own link on WhatsApp, and see who is coming.
          </p>
          <PromptForm
            className="mt-8 max-w-xl"
            suggestions={["Royal Marathi wedding", "Blush floral engagement", "Minimal birthday"]}
          />
          <p className="mt-8 text-sm text-muted">
            Want to see it as a guest first?{" "}
            <Link to="/i/amit7f82a9c1d5e84b" className="font-semibold text-brand underline underline-offset-4">
              Open a sample invitation
            </Link>
          </p>
        </div>

        <div className="rounded-2xl bg-night p-5 text-white sm:p-8">
          <div className="mx-auto max-w-sm">
            <InvitationCard designData={design} guestName={guestName.trim() || "Guest"} />
          </div>
          <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-4">
            <label className="text-sm">
              <span className="mb-1.5 block text-white/75">Guest name</span>
              <input
                type="text"
                maxLength={20}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-white outline-none focus:border-accent"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1.5 block text-white/75">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-white/25 bg-night px-3 py-2 text-white outline-none focus:border-accent"
              >
                {LANGUAGES.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <div className="col-span-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-white/75">Colours</span>
              <div className="flex gap-2.5">
                {Object.values(DESIGN_THEMES).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={t.name}
                    title={t.name}
                    aria-pressed={themeId === t.id}
                    onClick={() => setThemeId(t.id)}
                    className={`h-8 w-8 cursor-pointer rounded-full border-2 ring-offset-2 ring-offset-night ${
                      themeId === t.id ? "ring-2 ring-accent" : ""
                    }`}
                    style={{ backgroundColor: t.background, borderColor: t.accentColor }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From the first message to the venue gate
          </h2>
          <div className="mt-10 grid gap-10 lg:grid-cols-3">
            <div>
              <div className="flex h-44 flex-col justify-end rounded-xl bg-sunken p-4">
                <div className="ml-auto max-w-[92%] rounded-xl rounded-br-sm bg-[#D9FDD3] p-3 text-sm leading-snug text-[#13201C]">
                  Dear Amit, Rahul &amp; Priya warmly invite you to celebrate with us!
                  <span className="mt-1 flex items-center justify-between gap-2 text-[#0B5D4E]">
                    <span className="truncate underline">invitecraft.in/i/amit7f82…</span>
                    <CheckCheck className="h-4 w-4 shrink-0" />
                  </span>
                </div>
              </div>
              <h3 className="mt-4 text-lg font-semibold">Send a personal link</h3>
              <p className="mt-1 leading-relaxed text-muted">
                Work through your guest list on WhatsApp, one ready-written message at a time. Links can be locked or withdrawn.
              </p>
            </div>
            <div>
              <ul className="flex h-44 flex-col justify-center divide-y divide-line rounded-xl bg-sunken px-4 text-sm">
                {SAMPLE_REPLIES.map((r) => (
                  <li key={r.name} className="flex justify-between gap-3 py-3">
                    <span className="font-medium">{r.name}</span>
                    <span className={`font-medium ${r.tone}`}>{r.reply}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 text-lg font-semibold">Watch replies arrive</h3>
              <p className="mt-1 leading-relaxed text-muted">
                See who opened, who is coming and how many seats to plan for. Family-only and VIP events stay hidden from everyone else.
              </p>
            </div>
            <div>
              <div className="flex h-44 items-center justify-center rounded-xl bg-sunken p-4">
                <div className="flex w-full max-w-xs items-center gap-3 rounded-lg border border-success bg-surface p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-white">
                    <Check className="h-5 w-5" />
                  </span>
                  <span className="text-sm">
                    <span className="block font-semibold">Welcome, Amit Kulkarni</span>
                    <span className="block text-muted">Entry pass admits 2</span>
                  </span>
                </div>
              </div>
              <h3 className="mt-4 text-lg font-semibold">Check guests in</h3>
              <p className="mt-1 leading-relaxed text-muted">
                Every confirmed guest gets a QR pass. Scan it at the gate, and a forwarded copy is refused the second time.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Pay once per celebration
          </h2>
          <Link to="/pricing" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            Compare plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <dl className="mt-8 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div key={plan.id} className="border-b border-line py-6 pr-6">
              <dt className="font-medium">{plan.name}</dt>
              <dd className="mt-1 font-display text-4xl font-bold">₹{plan.priceInr}</dd>
              <dd className="mt-2 text-sm text-muted">{plan.features[0]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6 lg:px-8">
          <Logo />
          <span>Make the guest list feel personal.</span>
        </div>
      </footer>
    </div>
  );
}
