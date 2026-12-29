'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import { MoonStar } from 'lucide-react';
import { Button } from '@/components/ui/button';

type QuickstartConversationLayoutProps = {
  storyBadge?: ReactNode;
  statusPanel: ReactNode;
  pipelineMetrics: ReactNode;
  transcriptPanel: ReactNode;
  visualizer: ReactNode;
  controls: ReactNode;
  onEndConversation: () => void;
};

export function QuickstartConversationLayout({
  storyBadge,
  statusPanel,
  pipelineMetrics,
  transcriptPanel,
  visualizer,
  controls,
  onEndConversation,
}: QuickstartConversationLayoutProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col text-left">
      <div className="rajasthani-toran-strip w-full shrink-0" aria-hidden="true" />
      <header className="flex shrink-0 flex-col gap-3 border-b border-amber-300/25 bg-[#0e132d]/90 px-4 py-3 shadow-[0_6px_24px_rgba(3,6,20,0.45)] backdrop-blur-xl md:h-[72px] md:flex-row md:items-center md:justify-between md:px-6 md:py-0">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-amber-300/80 shadow-[0_0_20px_rgba(245,185,66,0.4)]">
            <Image
              src="/santa-avatar.jpg"
              alt="सांता बाबा"
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display gold-text-gradient truncate text-lg font-bold leading-none tracking-tight sm:text-xl">
                सांता बाबा रो रात रो रेडियो
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Live
              </span>
              {storyBadge}
            </div>
            <div className="hidden sm:block">{pipelineMetrics}</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 md:pr-1">
          {statusPanel}
          <Button
            variant="destructive"
            size="sm"
            className="h-9 rounded-full border border-red-400/45 bg-gradient-to-r from-red-700/70 to-rose-700/70 px-4 text-xs font-bold text-amber-50 shadow-sm hover:from-red-600 hover:to-rose-600"
            onClick={onEndConversation}
            aria-label="शुभ रात्रि कहो अर कहाणी बंद करो"
            title="शुभ रात्रि"
          >
            <MoonStar className="h-3.5 w-3.5 text-amber-200" />
            शुभ रात्रि
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 w-full flex-1 flex-col gap-4 px-4 pb-4 pt-4 md:px-6 lg:flex-row lg:gap-5">
        <aside className="order-2 h-64 min-h-0 w-full shrink-0 lg:order-1 lg:h-full lg:w-[24rem]">
          {transcriptPanel}
        </aside>

        <main className="order-1 flex min-h-0 flex-1 flex-col lg:order-2">
          <div className="flex min-h-0 flex-1 flex-col pb-1 pt-1 md:pb-3">
            <div className="flex min-h-0 flex-1 items-center justify-center">
              {visualizer}
            </div>
            <div className="shrink-0 pt-3">{controls}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
