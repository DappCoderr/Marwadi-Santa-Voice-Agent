'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Check,
  ChevronDown,
  Loader2,
  Mic,
  Moon,
  Palette,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModelSelect } from './ModelSelect';
import { ThinkingLevelChoice } from './ThinkingLevelChoice';
import {
  MODEL_OPTIONS,
  supportsThinkingLevel,
  type SupportedModel,
  type ThinkingLevel,
} from '@/lib/gemini-live-models';
import {
  STORY_LENGTHS,
  STORY_THEMES,
  type StoryLengthId,
  type StoryThemeId,
} from '@/lib/agent-persona';
import { cn } from '@/lib/utils';

type QuickstartPreCallCardProps = {
  isLoading: boolean;
  error: string | null;
  onStartConversation: () => void;
  childName: string;
  onChildNameChange: (name: string) => void;
  storyTheme: StoryThemeId;
  onStoryThemeChange: (theme: StoryThemeId) => void;
  storyLength: StoryLengthId;
  onStoryLengthChange: (length: StoryLengthId) => void;
  model: SupportedModel;
  onModelChange: (model: SupportedModel) => void;
  thinkingLevel: ThinkingLevel | undefined;
  onThinkingLevelChange: (level: ThinkingLevel | undefined) => void;
};

export function QuickstartPreCallCard({
  isLoading,
  error,
  onStartConversation,
  childName,
  onChildNameChange,
  storyTheme,
  onStoryThemeChange,
  storyLength,
  onStoryLengthChange,
  model,
  onModelChange,
  thinkingLevel,
  onThinkingLevelChange,
}: QuickstartPreCallCardProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div
      className="rajasthani-jaali mx-auto w-[min(95vw,60rem)] animate-fade-up overflow-hidden rounded-[32px] border-2 border-amber-400/35 shadow-[0_28px_80px_rgba(3,6,20,0.8),0_0_40px_rgba(245,158,11,0.12)] backdrop-blur-xl"
      style={{
        backgroundImage:
          'radial-gradient(circle at 22% 18%, rgba(245, 158, 11, 0.2), transparent 50%), radial-gradient(circle at 82% 85%, rgba(200, 30, 50, 0.2), transparent 50%), linear-gradient(155deg, rgba(22, 24, 58, 0.95) 0%, rgba(12, 15, 36, 0.98) 100%)',
      }}
    >
      {/* Festive Rajasthani Bandhani & Marigold Toran Strip */}
      <div className="rajasthani-toran-strip w-full" aria-hidden="true" />
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Hero Column: Santa Baba Showcase */}
        <div className="relative flex flex-col items-center justify-center border-b border-amber-200/15 px-6 py-8 text-center lg:col-span-5 lg:border-b-0 lg:border-r lg:px-8 lg:py-10">
          {/* Live North Pole Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/10 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-amber-200 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            उत्तरी ध्रुव सूँ सीधो मारवाड़ी प्रसारण
          </div>

          {/* Floating Santa inside Ornate Rajasthani Jharokha Arch */}
          <div className="animate-float relative mt-5">
            <div className="jharokha-frame relative border-2 border-amber-300/60 bg-gradient-to-b from-amber-500/25 via-red-600/20 to-[#111936] p-3 shadow-[0_0_50px_rgba(245,158,11,0.35)]">
              <div className="jharokha-frame relative h-36 w-36 overflow-hidden border-2 border-amber-300/80 bg-[#1a2448] sm:h-44 sm:w-44">
                <Image
                  src="/santa-avatar.jpg"
                  alt="सांता बाबा"
                  fill
                  sizes="176px"
                  priority
                  className="object-cover"
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111936] bg-gradient-to-br from-amber-300 via-orange-400 to-red-500 text-slate-950 shadow-lg"
              >
                <Moon className="h-5 w-5 fill-slate-950" />
              </span>
            </div>

            {/* Speech Bubble Greeting */}
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-red-950/90 via-[#2a183b]/90 to-amber-950/90 px-4 py-1.5 text-xs font-bold text-amber-100 shadow-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              &ldquo;खम्मा घणी! हो, हो, हो म्हारा लाडला!&rdquo;
            </div>
          </div>

          <h1 className="font-display gold-text-gradient mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            सांता बाबा री रात री कहाणियाँ
          </h1>
          <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-indigo-100/80">
            रजाई ओढ़ लो, एक प्यारी सी कहाणी चुणो, अर सांता बाबा सूँ मारवाड़ी में बातां करो।
          </p>

          {/* Feature Highlights */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-amber-100/90">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#0b1126]/65 px-3 py-1">
              <Mic className="h-3.5 w-3.5 text-amber-300" />
              मारवाड़ी लाइव आवाज़
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#0b1126]/65 px-3 py-1">
              <Palette className="h-3.5 w-3.5 text-amber-300" />
              लाइव कहाणी चित्र
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#0b1126]/65 px-3 py-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              टाबरां वास्तै सुरक्षित
            </span>
          </div>
        </div>

        {/* Right Studio Column: Story Customization & Call CTA */}
        <div className="flex flex-col justify-between px-6 py-7 text-left lg:col-span-7 lg:px-8 lg:py-8">
          <div className="space-y-5">
            {/* Child's Name */}
            <div>
              <label
                htmlFor="child-name-input"
                className="flex items-center justify-between text-xs font-semibold tracking-wide text-amber-200"
              >
                <span>टाबर रो नाम (Little Listener)</span>
                <span className="font-normal text-indigo-200/55">वैकल्पिक</span>
              </label>
              <input
                id="child-name-input"
                type="text"
                maxLength={40}
                disabled={isLoading}
                value={childName}
                onChange={(e) => onChildNameChange(e.target.value)}
                placeholder="जियां: कान्हा, मीरा, आरव..."
                className="mt-1.5 h-11 w-full rounded-xl border border-indigo-300/25 bg-[#0a1026]/85 px-4 text-sm text-amber-50 placeholder:text-indigo-200/40 transition-all focus:border-amber-300/80 focus:outline-none focus:ring-2 focus:ring-amber-300/25 disabled:opacity-50"
              />
            </div>

            {/* Illustrated Story World Cards */}
            <div>
              <span className="text-xs font-semibold tracking-wide text-amber-200">
                आज री कहाणी चुणो
              </span>
              <div
                role="radiogroup"
                aria-label="रात री कहाणी रो विषय चुणो"
                className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
              >
                {STORY_THEMES.map((theme) => {
                  const active = storyTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={isLoading}
                      onClick={() => onStoryThemeChange(theme.id)}
                      className={cn(
                        'group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200',
                        active
                          ? 'scale-[1.01] border-amber-300 bg-amber-400/15 shadow-[0_0_24px_rgba(245,185,66,0.28)] ring-1 ring-amber-300/50'
                          : 'border-indigo-300/15 bg-[#0a1026]/70 hover:-translate-y-0.5 hover:border-amber-200/45 hover:bg-[#172145]/80',
                        'disabled:pointer-events-none disabled:opacity-50',
                      )}
                    >
                      <div className="relative h-20 w-full overflow-hidden bg-[#172145]">
                        <Image
                          src={theme.image}
                          alt={theme.label}
                          fill
                          sizes="200px"
                          className="object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1026]/95 via-[#0a1026]/20 to-transparent" />
                        {active && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 text-slate-950 shadow-md">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col px-2.5 pb-2.5 pt-1.5">
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-50">
                          <span aria-hidden="true" className="text-sm leading-none">
                            {theme.emoji}
                          </span>
                          <span className="truncate">{theme.label}</span>
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-[10px] text-indigo-200/70">
                          {theme.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bedtime Mood Pills */}
            <div>
              <span className="text-xs font-semibold tracking-wide text-amber-200">
                कहाणी रो अंदाज़
              </span>
              <div
                role="radiogroup"
                aria-label="कहाणी रो अंदाज़ चुणो"
                className="mt-2 grid grid-cols-3 gap-2"
              >
                {STORY_LENGTHS.map((length) => {
                  const active = storyLength === length.id;
                  return (
                    <button
                      key={length.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={isLoading}
                      onClick={() => onStoryLengthChange(length.id)}
                      className={cn(
                        'flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-all',
                        active
                          ? 'border-amber-300 bg-amber-400/15 text-amber-50 shadow-[0_0_16px_rgba(245,185,66,0.2)]'
                          : 'border-indigo-300/15 bg-[#0a1026]/70 text-indigo-100/80 hover:border-amber-200/40',
                        'disabled:pointer-events-none disabled:opacity-50',
                      )}
                    >
                      <span className="text-xs font-bold">{length.label}</span>
                      <span className="mt-0.5 text-[10px] text-indigo-200/65">
                        {length.duration}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Festive Shimmer CTA + Grown-up Settings */}
          <div className="mt-6">
            <Button
              onClick={onStartConversation}
              disabled={isLoading}
              className="btn-shimmer font-display h-13 w-full rounded-2xl border border-amber-300/45 bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#ea580c] py-3.5 text-base font-bold tracking-wide text-amber-50 shadow-[0_14px_34px_rgba(220,38,38,0.45)] transition-all hover:scale-[1.01] hover:brightness-110 active:scale-[0.99] disabled:opacity-70"
              aria-label={
                isLoading
                  ? 'उत्तरी ध्रुव री घंटी बाज री है'
                  : 'सांता बाबा नै फोन लगावो'
              }
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  उत्तरी ध्रुव री घंटी बाज री है...
                </>
              ) : (
                <>
                  <PhoneCall className="h-5 w-5 text-amber-200" />
                  सांता बाबा नै फोन लगावो
                </>
              )}
            </Button>

            {error && (
              <p className="mt-3 rounded-xl border border-red-400/30 bg-red-950/50 px-3 py-2 text-center text-xs text-red-200">
                {error}
              </p>
            )}

            <div className="mt-4 border-t border-indigo-200/10 pt-3 text-center">
              <button
                type="button"
                onClick={() => setShowAdvanced((open) => !open)}
                aria-expanded={showAdvanced}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-200/60 transition-colors hover:text-amber-200"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                बड़ां वास्तै आवाज़ सेटिंग्स (Voice Settings)
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-150',
                    showAdvanced && 'rotate-180',
                  )}
                />
              </button>

              {showAdvanced && (
                <div className="mt-2 rounded-2xl border border-indigo-300/15 bg-[#0a1026]/80 px-4 pb-4 pt-1 text-left">
                  <ModelSelect
                    label="Voice Model"
                    options={MODEL_OPTIONS}
                    value={model}
                    onChange={onModelChange}
                    disabled={isLoading}
                  />
                  {supportsThinkingLevel(model) && (
                    <ThinkingLevelChoice
                      thinkingLevel={thinkingLevel}
                      onThinkingLevelChange={onThinkingLevelChange}
                      disabled={isLoading}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
