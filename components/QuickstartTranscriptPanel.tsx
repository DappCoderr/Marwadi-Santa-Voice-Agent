'use client';

import { useEffect, useMemo, useRef } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';

type TranscriptMessage = {
  turn_id?: string | number;
  uid: number;
  text?: string;
  createdAt?: number;
};

type QuickstartTranscriptPanelProps = {
  messageList: TranscriptMessage[];
  currentInProgressMessage: TranscriptMessage | null;
  agentUID: string;
  childName?: string;
};

function formatMessageTime(createdAt?: number) {
  if (!createdAt) return null;
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(createdAt));
}

export function QuickstartTranscriptPanel({
  messageList,
  currentInProgressMessage,
  agentUID,
  childName,
}: QuickstartTranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messages = useMemo(
    () =>
      currentInProgressMessage
        ? [...messageList, currentInProgressMessage]
        : messageList,
    [currentInProgressMessage, messageList],
  );

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages]);

  const listenerLabel = childName || 'लाडलो टाबर';

  return (
    <section
      className="rajasthani-jaali flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[28px] border-2 border-amber-400/30 bg-[#121636]/80 shadow-[0_16px_48px_rgba(3,6,20,0.55)] backdrop-blur-xl"
      aria-label="आज री कहाणी री किताब"
    >
      <div className="flex h-15 shrink-0 items-center justify-between border-b border-amber-300/20 bg-gradient-to-r from-red-900/35 via-amber-500/15 to-transparent px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-400/15 text-amber-200 shadow-inner">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-amber-50">
              आज री कहाणी री किताब
            </h2>
            <p className="text-[11px] text-indigo-200/70">
              सांता बाबा री कहाणी अठै पढ़ो
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/20 bg-[#0a1026]/70 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
          <Sparkles className="h-3 w-3 text-amber-300" />
          {messages.length}
        </span>
      </div>

      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/10 text-2xl shadow-inner">
              📖
            </div>
            <p className="font-display text-sm font-semibold text-amber-100">
              थ्हारी रात री कहाणी अठै दिखसी...
            </p>
            <p className="text-xs leading-relaxed text-indigo-200/65">
              सांता बाबा नै खम्मा घणी बोलो अर मारवाड़ी में कहाणी सुणो!
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isAgent = String(message.uid) === agentUID;
            const label = isAgent ? '🎅 सांता बाबा' : `🌙 ${listenerLabel}`;
            const text = message.text?.trim();
            const time = formatMessageTime(message.createdAt);

            return (
              <article
                key={`${message.turn_id ?? message.uid}-${index}`}
                className={`animate-fade-up flex flex-col ${isAgent ? 'items-start' : 'items-end'}`}
              >
                <div className="mb-1 flex items-center gap-2 px-1 text-[11px] font-bold text-amber-200/85">
                  <span>{label}</span>
                  {time && (
                    <span className="font-normal text-indigo-200/50">{time}</span>
                  )}
                </div>
                <div
                  className={`max-w-[92%] whitespace-pre-wrap rounded-2xl border px-3.5 py-2.5 text-sm leading-6 shadow-sm ${
                    isAgent
                      ? 'rounded-tl-sm border-amber-300/25 bg-gradient-to-br from-[#1b254c]/95 to-[#141c3c]/95 text-amber-50'
                      : 'rounded-tr-sm border-red-400/30 bg-gradient-to-br from-red-950/75 to-rose-950/70 text-amber-50'
                  }`}
                >
                  {text || '...'}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
