'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import { Loader2, MicOff, Sparkles, Wand2 } from 'lucide-react';
import AgoraRTC, {
  useRTCClient,
  useLocalMicrophoneTrack,
  useRemoteUsers,
  useClientEvent,
  useJoin,
  usePublish,
  RemoteUser,
  UID,
} from 'agora-rtc-react';
import {
  AgoraVoiceAI,
  AgoraVoiceAIEvents,
  AgentState,
  MessageSalStatus,
  TranscriptHelperMode,
  type TranscriptHelperItem,
  type UserTranscription,
  type AgentTranscription,
} from 'agora-agent-client-toolkit';
import { AgentVisualizer } from 'agora-agent-uikit';
import { MicButtonWithVisualizer } from 'agora-agent-uikit/rtc';
import { DEFAULT_AGENT_UID } from '@/lib/agora';
import { getStoryThemeOption } from '@/lib/agent-persona';
import {
  getCurrentInProgressMessage,
  getMessageList,
  mapAgentVisualizerState,
  normalizeTimestampMs,
  normalizeTranscript,
} from '@/lib/conversation';
import { MicrophoneSelector } from './MicrophoneSelector';
import {
  getConversationIssueSeverity,
  type ConnectionIssue,
} from './ConversationErrorCard';
import { ConnectionStatusPanel } from './ConnectionStatusPanel';
import { QuickstartConversationLayout } from './QuickstartConversationLayout';
import {
  QuickstartPipelineMetrics,
  type QuickstartAgentMetric,
} from './QuickstartPipelineMetrics';
import { QuickstartTranscriptPanel } from './QuickstartTranscriptPanel';
import type { ConversationComponentProps } from '@/types/conversation';

// Cap the displayed issues list to avoid overwhelming the UI during a cascade of errors.
const MAX_CONNECTION_ISSUES = 6;

type AgoraRtcWithParameters = typeof AgoraRTC & {
  setParameter?: (key: string, value: unknown) => void;
};

// Payload shape for signaling-level errors forwarded by the agent over RTM.
// The `module` field identifies which backend subsystem (LLM / ASR / TTS) raised the error.
type RtmMessageErrorPayload = {
  object: 'message.error';
  module?: string;
  code?: number;
  message?: string;
  send_ts?: number;
};

// Payload shape for SAL (Session Abstraction Layer) registration status messages.
// VP_REGISTER_FAIL and VP_REGISTER_DUPLICATE indicate RTM channel subscription problems.
type RtmSalStatusPayload = {
  object: 'message.sal_status';
  status?: string;
  timestamp?: number;
};

// Type guard for RTM signaling-level error payloads (object: 'message.error').
function isRtmMessageErrorPayload(
  value: unknown,
): value is RtmMessageErrorPayload {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as { object?: unknown }).object === 'message.error'
  );
}

// Type guard for RTM SAL status payloads (object: 'message.sal_status').
function isRtmSalStatusPayload(value: unknown): value is RtmSalStatusPayload {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as { object?: unknown }).object === 'message.sal_status'
  );
}

export default function ConversationComponent({
  agoraData,
  model,
  childName,
  storyTheme,
  rtmClient,
  onTokenWillExpire,
  onEndConversation,
}: ConversationComponentProps) {
  const client = useRTCClient();
  const remoteUsers = useRemoteUsers();
  const [isEnabled, setIsEnabled] = useState(true);
  const [isAgentConnected, setIsAgentConnected] = useState(false);
  const [isConnectionDetailsOpen, setIsConnectionDetailsOpen] = useState(false);

  // Tracks granular RTC connection state for the status dot.
  // Agora states: DISCONNECTED | CONNECTING | CONNECTED | DISCONNECTING | RECONNECTING
  const [connectionState, setConnectionState] = useState<string>('CONNECTING');
  const agentUID =
    String(DEFAULT_AGENT_UID);
  const [joinedUID, setJoinedUID] = useState<UID>(0);

  // Transcript + agent state — managed with AgoraVoiceAI (see effect below).
  const [rawTranscript, setRawTranscript] = useState<
    TranscriptHelperItem<Partial<UserTranscription | AgentTranscription>>[]
  >([]);
  const [agentState, setAgentState] = useState<AgentState | null>(null);
  const [agentMetrics, setAgentMetrics] = useState<QuickstartAgentMetric[]>([]);
  const [connectionIssues, setConnectionIssues] = useState<ConnectionIssue[]>(
    [],
  );
  const addConnectionIssue = useCallback((issue: ConnectionIssue) => {
    setConnectionIssues((prev) => {
      const isDuplicate = prev.some(
        (x) =>
          x.agentUserId === issue.agentUserId &&
          x.code === issue.code &&
          x.message === issue.message &&
          Math.abs(x.timestamp - issue.timestamp) < 1500,
      );
      if (isDuplicate) return prev;
      return [issue, ...prev].slice(0, MAX_CONNECTION_ISSUES);
    });
  }, []);

  // Auto-open details panel as soon as a new issue is recorded.
  useEffect(() => {
    if (connectionIssues.length > 0) {
      setIsConnectionDetailsOpen(true);
    }
  }, [connectionIssues.length]);

  // StrictMode guard: delay `useJoin`'s ready flag until after the fake-unmount
  // cycle completes. React StrictMode fires cleanup synchronously before any
  // setTimeout callback, so the first (fake) mount's timeout is always cancelled.
  // Only the real second mount's timeout fires, meaning useJoin joins exactly once.
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      if (!cancelled) setIsReady(true);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
      setIsReady(false);
    };
  }, []);

  const { isConnected: joinSuccess } = useJoin(
    {
      appid: process.env.NEXT_PUBLIC_AGORA_APP_ID!,
      channel: agoraData.channel,
      token: agoraData.token,
      uid: parseInt(agoraData.uid, 10),
    },
    isReady,
  );

  // Create mic track only after the StrictMode fake-unmount cycle completes (isReady).
  // Passing `true` here creates two tracks in StrictMode — the first publishes, then
  // StrictMode cleanup closes it and the second takes over, causing a ~3s audio gap.
  // isReady uses the same setTimeout(fn,0) pattern as useJoin: StrictMode cleanup fires
  // synchronously before the timeout, so only the real second mount's timer fires.
  // Do NOT pass `isEnabled` — that ties track lifetime to mute state and breaks the Web Audio
  // graph inside MicButtonWithVisualizer. Mute uses track.setEnabled() only.
  const [micRetryReady, setMicRetryReady] = useState(true);
  const [micPermissionMessage, setMicPermissionMessage] = useState<string | null>(
    null,
  );
  const { localMicrophoneTrack, error: micError } = useLocalMicrophoneTrack(
    isReady && micRetryReady,
  );

  const handleRetryMicrophone = useCallback(async () => {
    setMicPermissionMessage(null);
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const probeStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        probeStream.getTracks().forEach((track) => track.stop());
      }
      setMicRetryReady(false);
      setTimeout(() => setMicRetryReady(true), 50);
    } catch {
      setMicPermissionMessage(
        'Microphone access is still blocked. Click the lock/mic icon in your browser address bar to allow it, then try again.',
      );
    }
  }, []);

  // ENABLE_AUDIO_PTS_METADATA is a module-level SDK parameter (not on the client instance).
  // It must be set before publishing audio for transcript timing to be accurate.
  useEffect(() => {
    if (!client) return;
    try {
      (AgoraRTC as AgoraRtcWithParameters).setParameter?.(
        'ENABLE_AUDIO_PTS_METADATA',
        true,
      );
    } catch (error) {
      console.warn('Could not set ENABLE_AUDIO_PTS_METADATA:', error);
    }
  }, [client]);

  // Track the auto-assigned RTC UID for token renewal and agent invite.
  useEffect(() => {
    if (joinSuccess && client) {
      const uid = client.uid;
      if (uid !== null && uid !== undefined) {
        setJoinedUID(uid);
      }
    }
  }, [joinSuccess, client]);

  // Initialize AgoraVoiceAI once the channel is joined.
  //
  // Gating on `isReady && joinSuccess` is critical for StrictMode safety:
  //   - `isReady` ensures we are past the initial fake-unmount cycle, so this
  //     effect only runs on the real mount (not the discarded fake one).
  //   - Once `isReady` is true, React does NOT double-invoke this effect for
  //     subsequent state changes (`joinSuccess` becoming true). That means
  //     AgoraVoiceAI.init() is called exactly once.
  useEffect(() => {
    if (!isReady || !joinSuccess) return;

    let cancelled = false;

    (async () => {
      try {
        const ai = await AgoraVoiceAI.init({
          rtcEngine: client,
          rtmEngine: rtmClient,
          renderMode: TranscriptHelperMode.TEXT,
          enableLog: true,
        });

        if (cancelled) {
          try {
            if (AgoraVoiceAI.getInstance() === ai) {
              // Tear down only the instance created by this effect run.
              ai.unsubscribe();
              ai.destroy();
            }
          } catch {}
          return;
        }

        ai.on(AgoraVoiceAIEvents.TRANSCRIPT_UPDATED, (t) => {
          setRawTranscript([...t]);
        });
        // Agent state drives the visualizer, independent of RTC audio presence.
        ai.on(AgoraVoiceAIEvents.AGENT_STATE_CHANGED, (_, event) =>
          setAgentState(event.state),
        );
        ai.on(AgoraVoiceAIEvents.AGENT_METRICS, (_, metrics) => {
          setAgentMetrics((prev) => [...prev, metrics].slice(-8));
        });
        ai.on(AgoraVoiceAIEvents.MESSAGE_ERROR, (agentUserId, error) => {
          addConnectionIssue({
            id: `${Date.now()}-${agentUserId}-message-error-${error.code}`,
            source: 'rtm',
            agentUserId,
            code: error.code,
            message: error.message,
            timestamp: normalizeTimestampMs(error.timestamp),
          });
        });
        // SAL status: capture raw RTM messages so message.sal_status surfaces even if higher-level events don't.
        ai.on(
          AgoraVoiceAIEvents.MESSAGE_SAL_STATUS,
          (agentUserId, salStatus) => {
            if (
              salStatus.status === MessageSalStatus.VP_REGISTER_FAIL ||
              salStatus.status === MessageSalStatus.VP_REGISTER_DUPLICATE
            ) {
              addConnectionIssue({
                id: `${Date.now()}-${agentUserId}-sal-${salStatus.status}`,
                source: 'rtm',
                agentUserId,
                code: salStatus.status,
                message: `SAL status: ${salStatus.status}`,
                timestamp: normalizeTimestampMs(salStatus.timestamp),
              });
            }
          },
        );
        // Agent error: capture raw RTM messages so message.error surfaces even if higher-level events don't.
        ai.on(AgoraVoiceAIEvents.AGENT_ERROR, (agentUserId, error) => {
          addConnectionIssue({
            id: `${Date.now()}-${agentUserId}-agent-error-${error.code}`,
            source: 'agent',
            agentUserId,
            code: error.code,
            message: `${error.type}: ${error.message}`,
            timestamp: normalizeTimestampMs(error.timestamp),
          });
        });
        // subscribeMessage binds the toolkit to both RTC stream messages and RTM payloads.
        ai.subscribeMessage(agoraData.channel);
      } catch (error) {
        if (!cancelled) {
          console.error('[AgoraVoiceAI] init failed:', error);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        const ai = AgoraVoiceAI.getInstance();
        if (ai) {
          ai.unsubscribe();
          ai.destroy();
        }
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, joinSuccess]);

  // Raw RTM parsing is kept as a fallback for signaling-level errors and SAL status.
  useEffect(() => {
    const handleRtmMessage = (event: {
      message: string | Uint8Array;
      publisher: string;
    }) => {
      const payloadText =
        typeof event.message === 'string'
          ? event.message
          : new TextDecoder().decode(event.message);

      let parsed: unknown;
      try {
        parsed = JSON.parse(payloadText);
      } catch {
        return;
      }

      if (isRtmMessageErrorPayload(parsed)) {
        const p = parsed;
        addConnectionIssue({
          id: `${Date.now()}-${event.publisher}-rtm-msg-error-${p.code ?? 'unknown'}`,
          source: 'rtm-signaling',
          agentUserId: event.publisher,
          code: p.code ?? 'unknown',
          message: `${p.module ?? 'unknown'}: ${p.message ?? 'Unknown signaling error'}`,
          timestamp: normalizeTimestampMs(p.send_ts ?? Date.now()),
        });
        return;
      }

      if (isRtmSalStatusPayload(parsed)) {
        const p = parsed;
        if (
          p.status === 'VP_REGISTER_FAIL' ||
          p.status === 'VP_REGISTER_DUPLICATE'
        ) {
          addConnectionIssue({
            id: `${Date.now()}-${event.publisher}-rtm-sal-${p.status}`,
            source: 'rtm-signaling',
            agentUserId: event.publisher,
            code: p.status,
            message: `SAL status: ${p.status}`,
            timestamp: normalizeTimestampMs(p.timestamp ?? Date.now()),
          });
        }
      }
    };

    rtmClient.addEventListener('message', handleRtmMessage);
    return () => {
      rtmClient.removeEventListener('message', handleRtmMessage);
    };
  }, [rtmClient, addConnectionIssue]);

  // The toolkit uses uid="0" for local user speech — remap to actual RTC UID
  // so the transcript panel renders user messages on the correct side.
  // Also normalize punctuation spacing for display when upstream text arrives compacted.
  const transcript = useMemo(() => {
    return normalizeTranscript(rawTranscript, String(client.uid));
  }, [rawTranscript, client.uid]);

  // Completed (END + INTERRUPTED) messages shown as history.
  // INTERRUPTED must be included — if the agent's first turn is cut off,
  // messageList stays empty and the first interrupted turn is never shown.
  const messageList = useMemo(() => getMessageList(transcript), [transcript]);

  const currentInProgressMessage = useMemo(() => {
    // The live partial turn renders separately from the completed history list.
    return getCurrentInProgressMessage(transcript);
  }, [transcript]);

  // Publish local mic once the track exists; usePublish waits for RTC connection.
  usePublish([localMicrophoneTrack], Boolean(localMicrophoneTrack));

  useClientEvent(client, 'user-joined', (user) => {
    if (user.uid.toString() === agentUID) setIsAgentConnected(true);
  });

  useClientEvent(client, 'user-left', (user) => {
    if (user.uid.toString() === agentUID) setIsAgentConnected(false);
  });

  // Sync isAgentConnected with remoteUsers (covers cases where user-joined/left are missed)
  useEffect(() => {
    const isAgentInRemoteUsers = remoteUsers.some(
      (user) => user.uid.toString() === agentUID,
    );
    setIsAgentConnected(isAgentInRemoteUsers);
  }, [remoteUsers, agentUID]);

  useClientEvent(client, 'connection-state-change', (curState) => {
    setConnectionState(curState);
  });

  const connectionSeverity = useMemo<'normal' | 'warning' | 'error'>(() => {
    // RTC transport problems take precedence; otherwise derive severity from captured issues.
    if (
      connectionState === 'DISCONNECTED' ||
      connectionState === 'DISCONNECTING'
    ) {
      return 'error';
    }
    if (
      connectionState === 'CONNECTING' ||
      connectionState === 'RECONNECTING'
    ) {
      return 'warning';
    }
    if (connectionIssues.length === 0) {
      return 'normal';
    }
    return connectionIssues.some(
      (issue) => getConversationIssueSeverity(issue) === 'error',
    )
      ? 'error'
      : 'warning';
  }, [connectionState, connectionIssues]);

  const visualizerState = useMemo(
    () =>
      mapAgentVisualizerState(agentState, isAgentConnected, connectionState),
    [agentState, isAgentConnected, connectionState],
  );

  /**
   * Mute/unmute via track.setEnabled() only — usePublish owns publish state.
   * If we also unpublish in the toggle, usePublish and the button fight each other
   * and break the MicButtonWithVisualizer Web Audio graph.
   */
  const handleMicToggle = useCallback(async () => {
    const next = !isEnabled;
    const track = localMicrophoneTrack;
    if (!track) {
      setIsEnabled(next);
      return;
    }
    try {
      await track.setEnabled(next);
      setIsEnabled(next);
    } catch (error) {
      console.error('Failed to toggle microphone:', error);
    }
  }, [isEnabled, localMicrophoneTrack]);

  const handleTokenWillExpire = useCallback(async () => {
    if (!onTokenWillExpire || !joinedUID) return;
    try {
      // RTC and RTM renew independently, but the quickstart fetches both in one request.
      const { rtcToken, rtmToken } = await onTokenWillExpire(
        joinedUID.toString(),
      );
      await client?.renewToken(rtcToken);
      await rtmClient.renewToken(rtmToken);
    } catch (error) {
      console.error('Failed to renew Agora token:', error);
    }
  }, [client, onTokenWillExpire, joinedUID, rtmClient]);

  useClientEvent(client, 'token-privilege-will-expire', handleTokenWillExpire);

  const handleEndConversation = useCallback(async () => {
    onEndConversation();
  }, [onEndConversation]);

  const activeTheme = useMemo(
    () => getStoryThemeOption(storyTheme),
    [storyTheme],
  );

  // Live Nano Banana storybook illustrations: starts with the chosen theme's
  // Nano Banana artwork, then paints new scenes as Santa narrates the story.
  type StoryScene = {
    id: string;
    imageUrl: string;
    caption: string;
  };
  const [storyScenes, setStoryScenes] = useState<StoryScene[]>(() => [
    {
      id: `theme-${activeTheme.id}`,
      imageUrl: activeTheme.image,
      caption: activeTheme.label,
    },
  ]);
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [isPaintingScene, setIsPaintingScene] = useState(false);
  const [paintError, setPaintError] = useState<string | null>(null);
  const lastPaintedTurnKeyRef = useRef<string | null>(null);
  const isPaintingRef = useRef(false);
  const autoPaintDisabledRef = useRef(false);

  const paintStoryScene = useCallback(
    async (storyText: string, turnKey?: string) => {
      const cleaned = storyText.trim();
      if (!cleaned || isPaintingRef.current) return;
      isPaintingRef.current = true;
      setIsPaintingScene(true);
      setPaintError(null);
      if (turnKey) {
        lastPaintedTurnKeyRef.current = turnKey;
      }

      try {
        const res = await fetch('/api/generate-story-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            storyText: cleaned,
            themeLabel: activeTheme.label,
            childName,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          imageUrl?: string | null;
          fallback?: boolean;
          reason?: string;
          error?: string;
        };
        if (!res.ok || !data.imageUrl) {
          if (data.reason === 'quota_exceeded') {
            autoPaintDisabledRef.current = true;
            setPaintError(
              'Nano Banana री Free Tier सीमा पूरी हो गई है (Google AI Studio में billing चालू करबा सूँ लाइव चित्र बणसी)।',
            );
          } else {
            setPaintError('नयो चित्र अजे नी बण सक्यो, थोड़ी देर में कोशिश करो।');
          }
          return;
        }
        const nextScene: StoryScene = {
          id: `${Date.now()}`,
          imageUrl: data.imageUrl,
          caption: cleaned.slice(0, 72),
        };
        setStoryScenes((prev) => {
          const updated = [...prev, nextScene].slice(-6);
          setSelectedSceneIndex(updated.length - 1);
          return updated;
        });
      } catch {
        setPaintError('नयो चित्र अजे नी बण सक्यो, थोड़ी देर में कोशिश करो।');
      } finally {
        isPaintingRef.current = false;
        setIsPaintingScene(false);
      }
    },
    [activeTheme.label, childName],
  );

  // Automatically paint a new Nano Banana scene when Santa finishes a rich story turn.
  useEffect(() => {
    if (autoPaintDisabledRef.current) return;
    const santaMessages = messageList.filter(
      (msg) => String(msg.uid) === agentUID && (msg.text?.trim().length ?? 0) >= 85,
    );
    if (santaMessages.length === 0) return;
    const latest = santaMessages[santaMessages.length - 1];
    const turnKey = `${latest.turn_id ?? santaMessages.length}-${latest.text?.length ?? 0}`;
    if (turnKey === lastPaintedTurnKeyRef.current) return;
    paintStoryScene(latest.text ?? '', turnKey);
  }, [messageList, agentUID, paintStoryScene]);

  const currentScene =
    storyScenes[Math.min(selectedSceneIndex, storyScenes.length - 1)] ??
    storyScenes[0];

  const handleManualPaintScene = useCallback(() => {
    const santaMessages = messageList.filter(
      (msg) => String(msg.uid) === agentUID && msg.text?.trim(),
    );
    const latestText =
      currentInProgressMessage && String(currentInProgressMessage.uid) === agentUID
        ? currentInProgressMessage.text
        : santaMessages[santaMessages.length - 1]?.text;
    paintStoryScene(
      latestText?.trim() || `${activeTheme.label}: ${activeTheme.promptHint}`,
    );
  }, [
    messageList,
    agentUID,
    currentInProgressMessage,
    activeTheme.label,
    activeTheme.promptHint,
    paintStoryScene,
  ]);

  const santaStatusCaption = useMemo(() => {
    switch (visualizerState) {
      case 'talking':
        return 'सांता बाबा मारवाड़ी में कहाणी सुणा रह्या हैं...';
      case 'listening':
        return childName
          ? `सांता बाबा ${childName} री बात सुण रह्या हैं...`
          : 'सांता बाबा थ्हारी बात सुण रह्या हैं...';
      case 'analyzing':
        return 'सांता बाबा एक जादुई कहाणी सोच रह्या हैं...';
      case 'joining':
      case 'not-joined':
        return 'उत्तरी ध्रुव सूँ जुड़ रह्या हैं...';
      case 'disconnected':
        return 'उत्तरी ध्रुव सूँ संपर्क टूट ग्यो';
      case 'ambient':
      default:
        return 'सांता बाबा नै खम्मा घणी बोलो!';
    }
  }, [visualizerState, childName]);

  const isSantaSpeaking = visualizerState === 'talking';

  const latestSantaSubtitle = useMemo(() => {
    if (
      currentInProgressMessage &&
      String(currentInProgressMessage.uid) === agentUID &&
      currentInProgressMessage.text?.trim()
    ) {
      return currentInProgressMessage.text.trim();
    }
    const santaHistory = messageList.filter(
      (msg) => String(msg.uid) === agentUID && msg.text?.trim(),
    );
    return santaHistory[santaHistory.length - 1]?.text?.trim() ?? null;
  }, [currentInProgressMessage, messageList, agentUID]);

  return (
    <QuickstartConversationLayout
      storyBadge={
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
          <span aria-hidden="true">{activeTheme.emoji}</span>
          {activeTheme.label}
        </span>
      }
      statusPanel={
        <ConnectionStatusPanel
          connectionState={connectionState}
          connectionSeverity={connectionSeverity}
          connectionIssues={connectionIssues}
          isOpen={isConnectionDetailsOpen}
          onToggle={() => setIsConnectionDetailsOpen((open) => !open)}
        />
      }
      pipelineMetrics={<QuickstartPipelineMetrics metrics={agentMetrics} model={model} />}
      transcriptPanel={
        <QuickstartTranscriptPanel
          messageList={messageList}
          currentInProgressMessage={currentInProgressMessage}
          agentUID={agentUID}
          childName={childName}
        />
      }
      visualizer={
        <div
          className="rajasthani-jaali relative flex h-full w-full max-w-3xl flex-col items-center justify-center gap-3.5 rounded-[28px] border-2 border-amber-400/30 bg-[#121636]/75 px-4 py-4 text-center shadow-[0_20px_60px_rgba(3,6,20,0.65)] backdrop-blur-xl sm:px-6 sm:py-5"
          role="region"
          aria-label="Santa voice storyteller"
        >
          {/* Cinematic Royal Jharokha 16:9 Storybook Canvas */}
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-amber-400/45 bg-[#090f24] shadow-[0_14px_40px_rgba(3,6,20,0.65),0_0_28px_rgba(245,158,11,0.18)]">
            <div className="relative aspect-[16/9] w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentScene.imageUrl}
                alt={currentScene.caption}
                className="h-full w-full object-cover transition-all duration-700"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080d20]/95 via-[#080d20]/15 to-[#080d20]/30" />

              {/* Top Left Scene Pill */}
              <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-[#080d20]/75 px-3 py-1 text-[11px] font-semibold text-amber-100 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  चित्र {selectedSceneIndex + 1} / {storyScenes.length}
                </span>
              </div>

              {/* Top Right Paint New Scene Button */}
              <button
                type="button"
                onClick={handleManualPaintScene}
                disabled={isPaintingScene}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-gradient-to-r from-amber-500/25 to-red-500/25 px-3.5 py-1.5 text-xs font-bold text-amber-50 shadow-md backdrop-blur-md transition-all hover:scale-[1.02] hover:bg-amber-400/35 disabled:opacity-65"
                title="कहाणी रो नयो चित्र बणावो"
              >
                {isPaintingScene ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-200" />
                    जादुई चित्र बण रह्यो है...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5 text-amber-200" />
                    नयो चित्र बणावो
                  </>
                )}
              </button>

              {/* Magical Painting Shimmer Overlay */}
              {isPaintingScene && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#080d20]/45 backdrop-blur-[2px]">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/45 bg-[#0c132c]/90 px-4 py-2 text-xs font-bold text-amber-100 shadow-lg">
                    <Sparkles className="h-4 w-4 animate-spin text-amber-300" />
                    सांता री कहाणी रो चित्र बण रह्यो है...
                  </div>
                </div>
              )}

              {/* Live Cinematic Marwadi Subtitle Bar */}
              {latestSantaSubtitle && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-amber-200/20 bg-[#080d20]/80 px-4 py-2 text-left backdrop-blur-md">
                  <p className="line-clamp-2 text-xs font-medium leading-relaxed text-amber-50 sm:text-sm">
                    <span className="mr-1.5 font-bold text-amber-300">🎅 सांता बाबा:</span>
                    {latestSantaSubtitle}
                  </p>
                </div>
              )}
            </div>

            {/* Scene Filmstrip Gallery */}
            {storyScenes.length > 1 && (
              <div className="flex items-center justify-center gap-2 border-t border-amber-200/15 bg-[#080d20]/90 px-3 py-2">
                {storyScenes.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setSelectedSceneIndex(idx)}
                    aria-label={`कहाणी रो चित्र ${idx + 1}`}
                    className={`relative h-9 w-16 overflow-hidden rounded-lg border transition-all ${
                      idx === selectedSceneIndex
                        ? 'scale-105 border-amber-300 ring-2 ring-amber-300/50'
                        : 'border-indigo-300/20 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={scene.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {paintError && (
            <p className="text-[11px] text-amber-200/80">{paintError}</p>
          )}

          {(micError || micPermissionMessage) && !localMicrophoneTrack && (
            <div className="flex max-w-md flex-col items-center gap-2 rounded-2xl border border-amber-300/30 bg-red-950/60 px-4 py-3 text-xs text-amber-100">
              <div className="flex items-center gap-2 font-semibold text-amber-200">
                <MicOff className="h-4 w-4 shrink-0 text-red-300" />
                <span>सांता बाबा नै थ्हारी आवाज़ नी सुण री — माइक री इजाज़त चाहिजै</span>
              </div>
              <p className="text-indigo-100/80">
                {micPermissionMessage ??
                  'कृपया ब्राउज़र में माइक री इजाज़त देवो ताकि सांता बाबा थ्हारी बात सुण सकै।'}
              </p>
              <button
                type="button"
                onClick={handleRetryMicrophone}
                className="mt-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-4 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-400/30"
              >
                माइक चालू करो
              </button>
            </div>
          )}

          {/* Santa Reactive Presence + Live Voice Visualizer Dock */}
          <div className="flex w-full max-w-2xl flex-col items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#0a1026]/80 px-4 py-3 sm:flex-row">
            <div className="flex items-center gap-3 text-left">
              <div
                className={`relative shrink-0 rounded-full p-0.5 transition-all duration-500 ${
                  isSantaSpeaking
                    ? 'animate-santa-speaking bg-gradient-to-tr from-red-500 via-amber-300 to-yellow-200'
                    : 'bg-gradient-to-tr from-red-700/80 via-amber-400/70 to-indigo-400/60'
                }`}
              >
                <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#0a1026] bg-[#1a2448]">
                  <Image
                    src="/santa-avatar.jpg"
                    alt="सांता बाबा"
                    fill
                    sizes="48px"
                    priority
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-amber-100">
                  सांता बाबा
                </p>
                <p className="flex items-center gap-1.5 text-xs text-indigo-100/80">
                  <Sparkles
                    className={`h-3.5 w-3.5 shrink-0 text-amber-300 ${
                      isSantaSpeaking ? 'animate-pulse' : ''
                    }`}
                  />
                  <span className="truncate">{santaStatusCaption}</span>
                </p>
              </div>
            </div>

            <div className="flex h-12 w-44 shrink-0 items-center justify-center">
              <AgentVisualizer state={visualizerState} size="sm" />
            </div>
          </div>

          {/* Kid-friendly Marwadi voice prompt ideas */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-indigo-100/80">
            <span className="rounded-full border border-amber-200/15 bg-[#0a1026]/75 px-3 py-1">
              💬 &ldquo;नन्हा हिरण री कहाणी सुणावो&rdquo;
            </span>
            <span className="rounded-full border border-amber-200/15 bg-[#0a1026]/75 px-3 py-1">
              🌙 &ldquo;चंदा मामा री मीठी कहाणी सुणावो&rdquo;
            </span>
            <span className="rounded-full border border-amber-200/15 bg-[#0a1026]/75 px-3 py-1">
              ✨ &ldquo;एक और छोटी सी कहाणी सुणावो!&rdquo;
            </span>
          </div>

          {remoteUsers.map((user) => (
            <div key={user.uid} className="hidden">
              <RemoteUser user={user} />
            </div>
          ))}
        </div>
      }
      controls={
        <div
          className="mx-auto flex w-fit items-center gap-3 rounded-full border border-amber-300/30 bg-[#101836]/90 px-5 py-2.5 shadow-[0_12px_34px_rgba(3,6,20,0.6)] backdrop-blur-xl"
          role="group"
          aria-label="Audio controls"
        >
          <div className="conversation-mic-host flex items-center justify-center">
            <MicButtonWithVisualizer
              isEnabled={isEnabled}
              setIsEnabled={setIsEnabled}
              track={localMicrophoneTrack}
              onToggle={handleMicToggle}
              className="overflow-visible"
              aria-label={isEnabled ? 'Mute microphone' : 'Unmute microphone'}
              enabledColor="hsl(var(--primary))"
              disabledColor="hsl(var(--destructive))"
            />
          </div>
          <MicrophoneSelector localMicrophoneTrack={localMicrophoneTrack} />
        </div>
      }
      onEndConversation={handleEndConversation}
    />
  );
}
