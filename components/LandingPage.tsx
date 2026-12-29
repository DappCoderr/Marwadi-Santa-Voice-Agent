'use client';

import { useState, useRef, Suspense, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import type { RTMClient } from 'agora-rtm';
import type {
  AgoraTokenData,
  ClientStartRequest,
  AgentResponse,
  AgoraRenewalTokens,
} from '../types/conversation';
import { ErrorBoundary } from './ErrorBoundary';
import { LoadingSkeleton } from './LoadingSkeleton';
import { QuickstartPreCallCard } from './QuickstartPreCallCard';
import { SnowfallBackground } from './SnowfallBackground';
import {
  GEMINI_LIVE_1_MODEL,
  buildModelRequestFields,
  resolveThinkingLevel,
  type SupportedModel,
  type ThinkingLevel,
} from '@/lib/gemini-live-models';
import {
  DEFAULT_STORY_LENGTH,
  DEFAULT_STORY_THEME,
  type StoryLengthId,
  type StoryThemeId,
} from '@/lib/agent-persona';

// Dynamically import the ConversationComponent with ssr disabled
const ConversationComponent = dynamic(() => import('./ConversationComponent'), {
  ssr: false,
});

// Dynamically import AgoraRTCProvider (browser-only).
// The AgoraVoiceAI toolkit is initialized inside ConversationComponent after
// the RTC join succeeds, so this wrapper only needs to provide the RTC client.
const AgoraProvider = dynamic(
  async () => {
    const { AgoraRTCProvider, default: AgoraRTC } =
      await import('agora-rtc-react');
    return {
      default: function AgoraProviders({
        children,
      }: {
        children: React.ReactNode;
      }) {
        // useRef persists across StrictMode's simulated unmount/remount, so only
        // one RTC client is ever created per session (useMemo creates two in StrictMode).
        const clientRef = useRef<ReturnType<
          typeof AgoraRTC.createClient
        > | null>(null);
        if (!clientRef.current) {
          clientRef.current = AgoraRTC.createClient({
            mode: 'rtc',
            codec: 'vp8',
          });
        }
        return (
          <AgoraRTCProvider client={clientRef.current}>
            {children}
          </AgoraRTCProvider>
        );
      },
    };
  },
  { ssr: false },
);

export default function LandingPage() {
  const [showConversation, setShowConversation] = useState(false);
  // Use Gemini Live 1 by default because Gemini Live Duplex 1 is English-only,
  // while Gemini Live 1 supports multilingual Marwadi speech and live transcripts.
  const [model, setModel] = useState<SupportedModel>(GEMINI_LIVE_1_MODEL);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel | undefined>(undefined);
  const [childName, setChildName] = useState('');
  const [storyTheme, setStoryTheme] = useState<StoryThemeId>(DEFAULT_STORY_THEME);
  const [storyLength, setStoryLength] = useState<StoryLengthId>(DEFAULT_STORY_LENGTH);

  // Preload heavy modules on mount so they're already cached when the user
  // clicks "Call Santa for a Story" — eliminates the ~1.8s dynamic-import delay.
  useEffect(() => {
    import('agora-rtc-react').catch(() => {});
    import('agora-rtm').catch(() => {});
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agoraData, setAgoraData] = useState<AgoraTokenData | null>(null);
  const [rtmClient, setRtmClient] = useState<RTMClient | null>(null);
  const [agentJoinError, setAgentJoinError] = useState(false);

  const handleStartConversation = async () => {
    setIsLoading(true);
    setError(null);
    setAgentJoinError(false);

    try {
      // 0. Request microphone permission directly inside the user click gesture
      //    so the browser prompt isn't delayed/dismissed after async fetches,
      //    and we don't start an Agora session if mic access isn't granted.
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices?.getUserMedia
      ) {
        try {
          const probeStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          probeStream.getTracks().forEach((track) => track.stop());
        } catch (micErr) {
          const errName =
            micErr instanceof DOMException
              ? micErr.name
              : micErr instanceof Error
                ? micErr.name
                : '';
          if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
            setError(
              'माइक नी मिल्यो! सांता बाबा नै थ्हारी आवाज़ सुणावण वास्तै माइक जोड़ो।',
            );
          } else {
            setError(
              'सांता बाबा नै थ्हारी आवाज़ सुणण वास्तै माइक री इजाज़त चाहिजै! कृपया ब्राउज़र में माइक Allow करो अर पाछो कोशिश करो।',
            );
          }
          setIsLoading(false);
          return;
        }
      }

      // 1. Fetch RTC token + channel
      const agoraResponse = await fetch('/api/generate-agora-token');
      const responseData = await agoraResponse.json();

      if (!agoraResponse.ok) {
        throw new Error(
          `Failed to generate Agora token: ${JSON.stringify(responseData)}`,
        );
      }

      // 2. Run agent invite and RTM setup in parallel — both only need the token response.
      const trimmedName = childName.trim();
      const [agentData, rtm] = await Promise.all([
        // 2a. Start Santa's AI voice agent
        fetch('/api/invite-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requester_id: responseData.uid,
            channel_name: responseData.channel,
            ...buildModelRequestFields(model, thinkingLevel),
            ...(trimmedName ? { child_name: trimmedName } : {}),
            story_theme: storyTheme,
            story_length: storyLength,
          } as ClientStartRequest),
        })
          .then(async (res) => {
            if (!res.ok) {
              setAgentJoinError(true);
              return null;
            }
            return res.json() as Promise<AgentResponse>;
          })
          .catch((err) => {
            console.error('Failed to start conversation with Santa:', err);
            setAgentJoinError(true);
            return null;
          }),

        // 2b. Set up RTM (dynamically imported to keep it client-only)
        (async () => {
          const { default: AgoraRTM } = await import('agora-rtm');
          const rtm: RTMClient = new AgoraRTM.RTM(
            process.env.NEXT_PUBLIC_AGORA_APP_ID!,
            responseData.uid,
          );
          await rtm.login({ token: responseData.token });
          await rtm.subscribe(responseData.channel);
          return rtm;
        })(),
      ]);

      // 3. All dependencies ready — store state and show conversation
      setRtmClient(rtm);
      setAgoraData({ ...responseData, agentId: agentData?.agent_id });
      setShowConversation(true);
    } catch (err) {
      setError('सांता बाबा रो फोन अजे नी लाग्यो। थोड़ी देर में पाछो कोशिश करो!');
      console.error('Error starting conversation:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenWillExpire = useCallback(
    async (uid: string): Promise<AgoraRenewalTokens> => {
      try {
        const channel = agoraData?.channel;
        if (!channel) {
          throw new Error('Missing channel for token renewal');
        }

        const [rtcResponse, rtmResponse] = await Promise.all([
          fetch(`/api/generate-agora-token?channel=${channel}&uid=${uid}`),
          fetch(`/api/generate-agora-token?channel=${channel}&uid=${agoraData.uid}`),
        ]);
        const [rtcData, rtmData] = await Promise.all([
          rtcResponse.json(),
          rtmResponse.json(),
        ]);

        if (!rtcResponse.ok || !rtmResponse.ok) {
          throw new Error('Failed to generate renewal tokens');
        }

        return {
          rtcToken: rtcData.token,
          rtmToken: rtmData.token,
        };
      } catch (error) {
        console.error('Error renewing token:', error);
        throw error;
      }
    },
    [agoraData],
  );

  const handleEndConversation = async () => {
    // Stop the AI agent
    if (agoraData?.agentId) {
      try {
        const response = await fetch('/api/stop-conversation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agent_id: agoraData.agentId }),
        });
        if (!response.ok) {
          console.error('Failed to stop agent:', await response.text());
        }
      } catch (error) {
        console.error('Error stopping agent:', error);
      }
    }

    // Tear down RTM — owned here since we created it here
    rtmClient?.logout().catch((err) => console.error('RTM logout error:', err));
    setRtmClient(null);
    setShowConversation(false);
  };

  return (
    <div className="relative flex h-dvh min-h-screen flex-col overflow-hidden bg-background text-foreground">
      {/* Starry North Pole snowfall backdrop */}
      <SnowfallBackground />

      {/* Hero shell: either shows the pre-call storybook card or the live Santa call. */}
      <div
        className={`relative z-10 flex min-h-0 flex-1 flex-col ${
          showConversation
            ? 'items-stretch justify-start'
            : 'items-center justify-center overflow-y-auto py-8'
        }`}
      >
        <div
          className={`flex min-h-0 flex-1 flex-col ${
            showConversation
              ? 'h-full w-full max-w-none items-stretch gap-0 px-0 text-left'
              : 'w-full max-w-none items-center justify-center px-4 text-center'
          }`}
        >
          {!showConversation ? (
            <QuickstartPreCallCard
              isLoading={isLoading}
              error={error}
              onStartConversation={handleStartConversation}
              childName={childName}
              onChildNameChange={setChildName}
              storyTheme={storyTheme}
              onStoryThemeChange={setStoryTheme}
              storyLength={storyLength}
              onStoryLengthChange={setStoryLength}
              model={model}
              onModelChange={(next) => {
                setModel(next);
                setThinkingLevel((level) => resolveThinkingLevel(next, level));
              }}
              thinkingLevel={thinkingLevel}
              onThinkingLevelChange={setThinkingLevel}
            />
          ) : agoraData && rtmClient ? (
            <>
              {agentJoinError && (
                <div className="mx-auto mt-2 max-w-md rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-2 text-center text-xs text-red-100">
                  उत्तरी ध्रुव रा रेडियो में थोड़ी बर्फ़बारी आ गई। अगर सांता बाबा री आवाज़ नी आवै तो पाछो फोन लगावो।
                </div>
              )}
              <Suspense fallback={<LoadingSkeleton />}>
                <ErrorBoundary>
                  <AgoraProvider>
                    <ConversationComponent
                      agoraData={agoraData}
                      model={model}
                      childName={childName.trim() || undefined}
                      storyTheme={storyTheme}
                      storyLength={storyLength}
                      rtmClient={rtmClient}
                      onTokenWillExpire={handleTokenWillExpire}
                      onEndConversation={handleEndConversation}
                    />
                  </AgoraProvider>
                </ErrorBoundary>
              </Suspense>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Failed to load conversation data.
            </p>
          )}
        </div>
      </div>

      {/* Subtle attribution footer */}
      <footer className="pointer-events-none fixed bottom-0 right-0 z-20 hidden py-3 pr-4 md:block md:py-4 md:pr-6">
        <div className="pointer-events-auto flex items-center justify-end gap-2 text-indigo-200/50">
          <span className="text-[10px] font-medium tracking-wide uppercase">
            Powered by
          </span>
          <a
            href="https://agora.io/en/"
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-70 transition-opacity hover:opacity-100"
            aria-label="Visit Agora's website"
          >
            <Image
              src="/agora-logo-rgb-blue.svg"
              alt="Agora"
              width={72}
              height={20}
              priority
              className="h-5 w-auto translate-y-0.5"
            />
            <span className="sr-only">Agora</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
