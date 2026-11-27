import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Wand2, Crown, ArrowRight } from "lucide-react";
import { EVENT_CATEGORIES } from "@shared-types/index.js";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";

export default function TemplateGalleryPage() {
  const [category, setCategory] = useState("all");
  const [aiPrompt, setAiPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const { templates, createEventFromTemplate } = useInviteStore();
  const navigate = useNavigate();

  const filtered =
    category === "all"
      ? templates
      : templates.filter((t) => t.category === category);

  async function handleSelectTemplate(templateId) {
    setBusy(true);
    const evt = await createEventFromTemplate(templateId);
    setBusy(false);
    navigate(`/editor/${evt.id}`);
  }

  async function handleAiGenerate(e) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const baseTemplate =
      aiPrompt.toLowerCase().includes("birthday")
        ? "tpl-golden-birthday"
        : aiPrompt.toLowerCase().includes("engagement")
        ? "tpl-blush-engagement"
        : "tpl-royal-wedding";

    setBusy(true);
    const evt = await createEventFromTemplate(baseTemplate, aiPrompt);
    setBusy(false);
    navigate(`/editor/${evt.id}`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#C6A15B]/40 bg-gradient-to-br from-[#4C1D95] to-[#2B1059] p-7 text-white shadow-lg">
        <div className="flex items-center gap-2 text-[#F5D08A]">
          <Sparkles className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-[0.2em]">
            Mode 1 · AI Invitation Generator
          </span>
        </div>
        <h1 className="mt-2 font-invite-serif text-4xl font-bold">
          Generate from a prompt or pick a designer template
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-white/80">
          Every generated invitation saves directly to the backend JSON document — ready to edit on Phone or PC immediately.
        </p>

        <form onSubmit={handleAiGenerate} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='e.g. "Create a royal Marathi wedding invitation in midnight violet with curtain reveal"'
            className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/60 outline-none focus:border-[#F5D08A]"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A15B] px-6 py-3 text-sm font-bold text-[#1E1B2E] transition hover:bg-[#d6b26d] disabled:opacity-60 cursor-pointer"
          >
            <Wand2 className="h-4 w-4" />
            {busy ? "Creating…" : "Generate & Edit"}
          </button>
        </form>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                category === cat.id
                  ? "bg-[#4C1D95] text-white shadow-xs"
                  : "border border-[#E6DFD3] bg-white text-[#645E78] hover:border-[#C6A15B] hover:text-[#1E1B2E]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-[#645E78]">
          Showing {filtered.length} curated designs
        </span>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => (
          <div
            key={tpl.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-4 shadow-xs transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="relative">
              <InvitationCard designData={tpl.designData} guestName="Amit" compact />
              <div className="absolute top-3 right-3 flex gap-1.5">
                {tpl.tier === "premium" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1E1B2E]/90 px-2.5 py-1 text-[10px] font-semibold text-[#F5D08A]">
                    <Crown className="h-3 w-3" />
                    Premium
                  </span>
                )}
                {tpl.badge && (
                  <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#4C1D95] shadow-xs">
                    {tpl.badge}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-between px-1">
              <div>
                <h3 className="font-invite-serif text-2xl font-bold text-[#1E1B2E]">
                  {tpl.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#645E78]">
                  {tpl.description}
                </p>
              </div>

              <button
                disabled={busy}
                onClick={() => handleSelectTemplate(tpl.id)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] py-2.5 text-xs font-bold text-[#4C1D95] transition group-hover:bg-[#4C1D95] group-hover:text-white group-hover:border-[#4C1D95] cursor-pointer"
              >
                Customize Template
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
