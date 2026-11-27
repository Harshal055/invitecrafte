import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sparkles,
  Wand2,
  Users,
  ShieldCheck,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  ScanLine,
} from "lucide-react";
import InvitationCard from "../components/InvitationCard";
import { STARTER_TEMPLATES, applyAiDesignInstruction } from "@design-engine/index.js";
import { useInviteStore } from "../store/useInviteStore";

const SAMPLE_GUESTS = ["Amit", "Sneha", "Rohit", "Anjali"];
const LIVE_AI_CHIPS = [
  "Royal Cream & Gold",
  "Midnight Violet Sangeet",
  "Translate to Marathi",
  "Blush Rose Floral",
  "Emerald Heritage",
];

export default function LandingPage() {
  const navigate = useNavigate();
  const createEventFromTemplate = useInviteStore((s) => s.createEventFromTemplate);

  const [previewGuest, setPreviewGuest] = useState("Amit");
  const [liveDesign, setLiveDesign] = useState(() =>
    JSON.parse(JSON.stringify(STARTER_TEMPLATES[0].designData))
  );
  const [promptInput, setPromptInput] = useState("");
  const [activeChip, setActiveChip] = useState("Royal Cream & Gold");

  function applyLiveDemo(text) {
    setActiveChip(text);
    setLiveDesign((prev) => applyAiDesignInstruction(prev, text));
  }

  async function handlePromptLaunch(e) {
    e.preventDefault();
    if (!promptInput.trim()) return;
    const evt = await createEventFromTemplate("tpl-royal-wedding", promptInput);
    navigate(`/editor/${evt.id}`);
  }

  const features = [
    {
      icon: Wand2,
      title: "AI Design Studio",
      desc: "Prompt themes, regional languages (Marathi, Hindi, English), and animated reveals — every layer stays 100% editable.",
    },
    {
      icon: ShieldCheck,
      title: "Private & Public Links",
      desc: "Share 1-to-1 SHA-256 tokens or a single Phone-Lookup link where uninvited numbers stay blocked and private parties stay hidden.",
    },
    {
      icon: MessageCircle,
      title: "WhatsApp Send Queue",
      desc: "Step through your guest list with prefilled personalized WhatsApp invites, smart follow-up filters, and live view counts.",
    },
    {
      icon: ScanLine,
      title: "Animated Reveal & Gate QR",
      desc: "Wax-Seal Envelope & Velvet Curtain reveals with music, Google Maps, Add to Calendar, and duplicate-blocking VIP QR passes.",
    },
  ];

  const tiers = [
    { name: "Free", price: "₹0", note: "Perfect to try", items: ["Curated templates", "Up to 25 personalized links", "Live RSVP & Animated Reveal"] },
    { name: "Basic", price: "₹99", note: "Birthdays & dinners", items: ["All standard templates", "100 personalized links", "HD 1080×1512 PNG Export"] },
    { name: "Premium", price: "₹299", note: "Most popular", highlight: true, items: ["AI Studio & Multi-language", "Private/Public Phone Gate", "VIP QR Check-In Scanner"] },
    { name: "Wedding Pack", price: "₹599", note: "Multi-event suites", items: ["Per-guest VIP sub-events", "Unlimited WhatsApp queue", "No branding & priority support"] },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      {/* Dark Royal AI Studio Hero */}
      <section className="relative overflow-hidden bg-[#160D2B] text-[#FAF8F5]">
        <div className="pointer-events-none absolute -top-24 right-10 h-[440px] w-[440px] rounded-full bg-[#6D28D9]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-96 w-96 rounded-full bg-[#C6A15B]/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5D08A]/35 bg-white/10 px-4 py-1.5 text-xs font-bold tracking-wide text-[#F5D08A] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              InviteCraft AI Studio · Mobile (Expo) + PC Web
            </div>

            <h1 className="font-invite-serif text-5xl font-bold leading-[1.06] tracking-tight sm:text-6xl">
              Craft invitations with AI.{" "}
              <span className="text-[#F5D08A] italic">Personalize for every guest.</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              Generate luxury digital invitations from a prompt, unlock animated Wax-Seal Envelope & Curtain reveals on WhatsApp, protect private parties by phone number, and check in VIP QR passes at the gate.
            </p>

            {/* Interactive AI Prompt Box right in Hero */}
            <form
              onSubmit={handlePromptLaunch}
              className="flex flex-col gap-2.5 rounded-2xl border border-[#F5D08A]/30 bg-white/10 p-2 backdrop-blur-md sm:flex-row max-w-xl"
            >
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder='Ask AI: "Royal Marathi wedding in midnight gold with curtain reveal..."'
                className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-white/55 outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A15B] px-5 py-2.5 text-xs font-extrabold text-[#1E1B2E] shadow-md transition hover:bg-[#d8b46e] cursor-pointer"
              >
                <Wand2 className="h-4 w-4" />
                Generate with AI
              </button>
            </form>

            {/* Interactive Live Morph Demo Controls */}
            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 max-w-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#F5D08A]">
                  Try AI Styling Live on the Card →
                </p>
                <div className="flex items-center gap-1.5">
                  {SAMPLE_GUESTS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setPreviewGuest(name)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                        previewGuest === name
                          ? "bg-[#C6A15B] text-[#1E1B2E]"
                          : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {LIVE_AI_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => applyLiveDemo(chip)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      activeChip === chip
                        ? "bg-white text-[#1E1B2E]"
                        : "border border-white/15 bg-white/5 text-white/85 hover:border-[#F5D08A]/60"
                    }`}
                  >
                    ✨ {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-[#1E1B2E] shadow-md transition hover:bg-[#FAF8F5]"
              >
                Open Creator Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/i/amit7f82a9c1d5e84b"
                className="inline-flex items-center gap-2 rounded-xl border border-[#F5D08A]/40 bg-white/10 px-4 py-3 text-xs font-bold text-[#F5D08A] transition hover:bg-white/15"
              >
                Preview Animated Guest Reveal
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/e/rahul-priya"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-semibold text-white/85 transition hover:bg-white/10"
              >
                Try Private Phone Gate
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              key={`${liveDesign.themeId}-${liveDesign.fields.eyebrow}`}
              initial={{ opacity: 0.75, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-sm"
            >
              <InvitationCard designData={liveDesign} guestName={previewGuest} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A6823F]">
            Complete End-to-End Platform
          </p>
          <h2 className="mt-2 font-invite-serif text-4xl font-bold text-[#1E1B2E]">
            From AI creation to venue gate QR check-in
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1B1035] text-[#F5D08A]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#1E1B2E]">{title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#645E78]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="border-t border-[#E6DFD3] bg-[#F3EFE8]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A6823F]">
              Simple Indian Pricing
            </p>
            <h2 className="mt-2 font-invite-serif text-4xl font-bold text-[#1E1B2E]">
              Start free, upgrade for weddings & AI Studio
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-3xl p-6 flex flex-col justify-between ${
                  tier.highlight
                    ? "bg-[#1B1035] text-white shadow-xl ring-2 ring-[#C6A15B]"
                    : "border border-[#E6DFD3] bg-white text-[#1E1B2E]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">{tier.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        tier.highlight
                          ? "bg-[#C6A15B] text-[#1E1B2E]"
                          : "bg-[#F3EFE8] text-[#645E78]"
                      }`}
                    >
                      {tier.note}
                    </span>
                  </div>
                  <p className="mt-4 font-invite-serif text-4xl font-bold">
                    {tier.price}
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs">
                    {tier.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            tier.highlight ? "text-[#F5D08A]" : "text-[#4C1D95]"
                          }`}
                        />
                        <span className={tier.highlight ? "text-white/90" : "text-[#645E78]"}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/dashboard"
                  className={`mt-6 block rounded-xl py-2.5 text-center text-xs font-bold transition ${
                    tier.highlight
                      ? "bg-[#C6A15B] text-[#1E1B2E] hover:bg-[#d6b26d]"
                      : "bg-[#F3EFE8] text-[#1E1B2E] hover:bg-[#E6DFD3]"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
