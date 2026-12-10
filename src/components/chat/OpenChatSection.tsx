import {
  AlertCircle,
  KeyRound,
  LogOut,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

interface ChatMessageItem {
  id: string;
  senderId: string;
  senderLabel: string;
  text: string;
  timestamp: number;
  kind: 'user' | 'system';
}

type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'unavailable';

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function OpenChatSection() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const [onlineCount, setOnlineCount] = useState<number>(0);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [connStatus, setConnStatus] = useState<ConnectionStatus>('idle');
  const [chatError, setChatError] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [selfLabel, setSelfLabel] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/open-chat/health', { cache: 'no-store' });
      if (!res.ok) {
        setBackendAvailable(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        realtime?: string;
        onlineCount?: number;
      };
      if (data.ok && data.realtime === 'websocket') {
        setBackendAvailable(true);
        if (typeof data.onlineCount === 'number') {
          setOnlineCount(data.onlineCount);
        }
      } else {
        setBackendAvailable(false);
      }
    } catch {
      setBackendAvailable(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    if (isExpanded && !isUnlocked) {
      void fetchHealth();
    }
  }, [fetchHealth, isExpanded, isUnlocked]);

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const disconnectSocket = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close(1000, 'Visitor left');
      }
    }
    setIsUnlocked(false);
    setConnStatus('idle');
    setMessages([]);
    setSelfId(null);
    setSelfLabel('');
    setChatError(null);
    setDraft('');
    void fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    return () => {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        ws.close(1000);
      }
    };
  }, []);

  const connectWebSocket = useCallback((token: string) => {
    if (wsRef.current) {
      wsRef.current.close(1000);
      wsRef.current = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/open-chat?token=${encodeURIComponent(token)}`;
    setConnStatus('connecting');
    setChatError(null);

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (wsRef.current !== ws) return;
      setConnStatus('connected');
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      try {
        const data = JSON.parse(String(event.data)) as {
          type?: string;
          selfId?: string;
          selfLabel?: string;
          onlineCount?: number;
          messages?: ChatMessageItem[];
          message?: ChatMessageItem;
          systemMessage?: ChatMessageItem;
          error?: string;
        };

        if (data.type === 'init') {
          setConnStatus('connected');
          setSelfId(data.selfId || null);
          setSelfLabel(data.selfLabel || 'Visitor');
          if (typeof data.onlineCount === 'number') setOnlineCount(data.onlineCount);
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        } else if (data.type === 'message' && data.message) {
          setMessages((prev) => [...prev.slice(-49), data.message as ChatMessageItem]);
        } else if (data.type === 'presence') {
          if (typeof data.onlineCount === 'number') setOnlineCount(data.onlineCount);
          if (data.systemMessage) {
            setMessages((prev) => [...prev.slice(-49), data.systemMessage as ChatMessageItem]);
          }
        } else if (data.type === 'error' && data.error) {
          setChatError(data.error);
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      if (wsRef.current !== ws) return;
      setChatError('Connection interrupted. Leave and re-enter OPEN to reconnect.');
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      setConnStatus('disconnected');
    };
  }, []);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const candidate = passwordInput.trim();
    if (!candidate) {
      setAuthError('Please enter the access password.');
      return;
    }

    setIsVerifying(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/open-chat/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: candidate }),
      });

      if (!res.ok) {
        if (res.status === 404 || res.status >= 500) {
          setBackendAvailable(false);
          setAuthError('Realtime OPEN server is unavailable in static-only preview mode.');
        } else {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          setAuthError(errBody.error || 'Incorrect access password.');
        }
        return;
      }

      const data = (await res.json()) as { ok?: boolean; token?: string; onlineCount?: number };
      if (!data.ok || !data.token) {
        setAuthError('Unable to obtain chat session token.');
        return;
      }

      if (typeof data.onlineCount === 'number') {
        setOnlineCount(data.onlineCount);
      }
      setPasswordInput('');
      setIsUnlocked(true);
      connectWebSocket(data.token);
    } catch {
      setBackendAvailable(false);
      setAuthError('Unable to reach the OPEN chat server.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;
    if (trimmed.startsWith('data:image/')) {
      setChatError('Screenshots and image payloads cannot be sent in OPEN chat.');
      return;
    }

    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setChatError('You are currently offline. Rejoin OPEN to send messages.');
      return;
    }

    setChatError(null);
    ws.send(JSON.stringify({ type: 'chat', text: trimmed }));
    setDraft('');
  };

  return (
    <section
      aria-label="OPEN ephemeral visitor chat"
      data-testid="open-chat-section"
      className="border-t border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/50"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!isExpanded ? (
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-sm font-bold tracking-wide text-slate-900 dark:text-white">
                    OPEN
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    {backendAvailable === true ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        <span>Live · {onlineCount} online</span>
                      </>
                    ) : backendAvailable === false ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        <span>Realtime server inactive</span>
                      </>
                    ) : (
                      <span>Checking status...</span>
                    )}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Temporary, password-gated live visitor room. No accounts, no history saved, wiped
                  when empty.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              data-testid="open-chat-launch-btn"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>OPEN</span>
            </button>
          </div>
        ) : (
          <div
            data-testid="open-chat-panel"
            className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm font-bold tracking-wider text-slate-900 dark:text-white">
                  OPEN
                </span>
                <span
                  data-testid="open-chat-status"
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {connStatus === 'connected' ? (
                    <>
                      <Wifi className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      <span>Online</span>
                    </>
                  ) : connStatus === 'connecting' ? (
                    <span>Connecting...</span>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3 text-slate-400" />
                      <span>{isUnlocked ? 'Offline' : 'Locked'}</span>
                    </>
                  )}
                </span>
                <span
                  data-testid="open-chat-online-count"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{onlineCount}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                {isUnlocked && (
                  <button
                    type="button"
                    onClick={disconnectSocket}
                    data-testid="open-chat-leave-btn"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Leave</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isUnlocked) disconnectSocket();
                    setIsExpanded(false);
                  }}
                  aria-label="Close OPEN chat panel"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            {!isUnlocked ? (
              <div className="p-4 sm:p-5 space-y-4">
                {backendAvailable === false && (
                  <div
                    role="alert"
                    className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
                  >
                    <strong>Realtime server setup needed:</strong> Live multi-visitor chat requires
                    running the Screenshot Doctor Node/WebSocket backend (<code className="font-mono">npm start</code>).
                    The screenshot editor remains 100% functional locally in your browser.
                  </div>
                )}

                <form onSubmit={(e) => void handlePasswordSubmit(e)} className="space-y-3">
                  <div>
                    <label
                      htmlFor="open-chat-password"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Enter Access Password</span>
                    </label>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        id="open-chat-password"
                        data-testid="open-chat-password-input"
                        type="password"
                        autoComplete="off"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Password required to join OPEN"
                        className="h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={isVerifying}
                        data-testid="open-chat-unlock-btn"
                        className="h-11 shrink-0 rounded-lg bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                      >
                        {isVerifying ? 'Checking...' : 'Enter OPEN'}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <div
                      role="alert"
                      data-testid="open-chat-auth-error"
                      className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Verified server-side with zero user accounts or persistent storage. Never share
                      private screenshots, emails, or credentials inside temporary chat.
                    </span>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                {/* Messages Container */}
                <div
                  ref={messagesContainerRef}
                  data-testid="open-chat-messages"
                  className="h-64 sm:h-72 overflow-y-auto p-3.5 sm:p-4 space-y-2.5 bg-white dark:bg-slate-950"
                >
                  {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
                      <p className="font-medium">Room is clean and temporary.</p>
                      <p className="mt-1 text-[11px]">
                        Send a message below. Everything vanishes once everyone leaves.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      if (msg.kind === 'system') {
                        return (
                          <div
                            key={msg.id}
                            className="flex justify-center py-0.5 text-[11px] text-slate-500 dark:text-slate-400"
                          >
                            <span className="rounded bg-slate-100 px-2.5 py-0.5 dark:bg-slate-900">
                              {msg.text} · {formatMessageTime(msg.timestamp)}
                            </span>
                          </div>
                        );
                      }

                      const isSelf = selfId !== null && msg.senderId === selfId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                        >
                          <div className="mb-0.5 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="font-semibold">{isSelf ? `${selfLabel} (You)` : msg.senderLabel}</span>
                            <span className="tabular-nums">{formatMessageTime(msg.timestamp)}</span>
                          </div>
                          <div
                            className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed break-words ${
                              isSelf
                                ? 'bg-blue-600 text-white'
                                : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {chatError && (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                  >
                    <span>{chatError}</span>
                    <button
                      type="button"
                      onClick={() => setChatError(null)}
                      aria-label="Dismiss chat notice"
                      className="cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-2.5 sm:p-3 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <input
                    type="text"
                    maxLength={400}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={connStatus !== 'connected'}
                    data-testid="open-chat-message-input"
                    placeholder={
                      connStatus === 'connected'
                        ? 'Type a temporary message...'
                        : 'Disconnected — leave & re-enter to reconnect'
                    }
                    className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={connStatus !== 'connected' || !draft.trim()}
                    data-testid="open-chat-send-btn"
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-45 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
