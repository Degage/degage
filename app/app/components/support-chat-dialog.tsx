'use client';

import { capture } from '@/app/lib/posthog';
import { useSupportChatAvailability } from '@/app/lib/use-support-chat-enabled';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { ChevronDownIcon, History, Plus, Trash2, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from '@/app/components/ai-elements/conversation';
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/app/components/ai-elements/reasoning';
import { Source, Sources, SourcesContent, SourcesTrigger } from '@/app/components/ai-elements/sources';
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from '@/app/components/ai-elements/prompt-input';
import { Message, MessageContent, MessageResponse } from '@/app/components/ai-elements/message';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { type ChatCitation, chatUserMessageMaxLength } from '@/domain/chat.model';
import { normalizeSupportChatCitationForViewer } from '@/domain/documentation.support-citations';
import { type DocumentationAudienceRole, documentationAudienceRoleValues } from '@/domain/documentation.model';
import { Permission } from '@/domain/permission.model';
import { BetterAuthRole } from '@/domain/better-auth-role.model';
import { apiDelete, apiPost } from '@/app/lib/api-client';
import { clearSupportChatGuestSession, readSupportChatGuestSession, writeSupportChatGuestSession } from '@/app/lib/support-chat-guest-session';
import { cn } from '@/app/lib/utils';
import { authClient } from '@/app/lib/auth';
import { useAccess } from '@/app/lib/role';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/app/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Skeleton } from '@/app/components/ui/skeleton';

type ConversationListItem = {
  id: string;
  title: string;
  updatedAt: string | null;
  createdAt: string | null;
  messageCount: number;
};

type ConversationDetail = {
  id: string;
  title: string;
  messages: Array<{
    id: string;
    externalId: string | null;
    role: 'user' | 'assistant';
    content: string;
    citations: ChatCitation[];
    createdAt: string;
  }>;
};

const mapStoredMessagesToUi = (messages: ConversationDetail['messages']): UIMessage[] => {
  return messages.map((message) => ({
    id: message.externalId || message.id,
    role: message.role,
    parts: [{ type: 'text', text: message.content }],
    metadata: { citations: message.citations },
  }));
};

const stripBracketCitationMarkers = (text: string): string => {
  return text
    .replace(/\[\d+\]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/  +/g, ' ')
    .replace(/ \n/g, '\n')
    .trim();
};

const toolSearchStatusToLine = (
  part: UIMessage['parts'][number],
  t: (key: string, values?: Record<string, string | number>) => string,
): string | null => {
  if (part.type !== 'tool-searchDocumentation') {
    return null;
  }

  if (part.state === 'input-streaming') {
    return t('searchingDocs');
  }
  if (part.state === 'input-available') {
    const query =
      part.input && typeof part.input === 'object' && 'query' in part.input && typeof part.input.query === 'string' ? part.input.query : '';
    return t('searchingDocsFor', { query });
  }
  if (part.state === 'output-available') {
    const output = part.output && typeof part.output === 'object' ? (part.output as Record<string, unknown>) : null;
    const found = output
      ? Array.isArray(output.fullDocuments)
        ? output.fullDocuments.length
        : Array.isArray(output.chunks)
          ? output.chunks.length
          : 0
      : 0;
    return t('docsFound', { count: found });
  }
  if (part.state === 'output-error') {
    return t('docsSearchError');
  }
  return null;
};

function MessageSources({
  citations,
  messageId,
  onSourceNavigate,
}: {
  citations: ChatCitation[];
  messageId: string;
  onSourceNavigate: () => void;
}) {
  const t = useTranslations('chat');
  if (citations.length === 0) {
    return null;
  }
  return (
    <Sources className="mt-2 w-full" defaultOpen>
      <SourcesTrigger count={citations.length}>
        <p className="font-medium">{t('sourcesUsed', { count: citations.length })}</p>
        <ChevronDownIcon className="h-4 w-4 shrink-0" />
      </SourcesTrigger>
      <SourcesContent>
        {citations.map((citation, index) => (
          <Source key={`${messageId}-source-${index}`} href={citation.url} onNavigate={onSourceNavigate} title={citation.title} />
        ))}
      </SourcesContent>
    </Sources>
  );
}

export type SupportChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SupportChatDialog({ open, onOpenChange }: SupportChatDialogProps) {
  const t = useTranslations('chat');
  const format = useFormatter();
  const supportChatAvailability = useSupportChatAvailability();
  const isSupportChatEnabled = supportChatAvailability === 'enabled';
  const { data: session, isPending } = authClient.useSession();
  const { hasPermission, permissions } = useAccess();
  const isViewerAdmin = hasPermission(Permission.ADMIN);
  const [previewAudience, setPreviewAudience] = useState<DocumentationAudienceRole>(BetterAuthRole.ADMIN);
  const [input, setInput] = useState('');
  const [conversationList, setConversationList] = useState<ConversationListItem[]>([]);
  const [activeConversationId, setActiveConversationIdState] = useState<string | null>(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [lastLoadedConversationId, setLastLoadedConversationId] = useState<string | null>(null);
  const activeConversationIdRef = useRef<string | null>(null);
  const guestTokenRef = useRef<string | null>(null);
  const hadAuthenticatedSessionRef = useRef(Boolean(session?.user));

  const setActiveConversationId = useCallback((value: SetStateAction<string | null>) => {
    setActiveConversationIdState((current) => {
      const next = typeof value === 'function' ? value(current) : value;
      activeConversationIdRef.current = next;
      return next;
    });
  }, []);
  const previewAudienceRef = useRef<DocumentationAudienceRole>(BetterAuthRole.ADMIN);
  const isViewerAdminRef = useRef(false);
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    previewAudienceRef.current = previewAudience;
  }, [previewAudience]);

  useEffect(() => {
    isViewerAdminRef.current = isViewerAdmin;
  }, [isViewerAdmin]);

  useEffect(() => {
    if (!open || !isSupportChatEnabled || isPending || isHistoryOpen || isLoadingMessages) {
      return;
    }
    let cancelled = false;
    const outer = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        const el = promptTextareaRef.current;
        if (el && !el.disabled) {
          el.focus({ preventScroll: true });
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(outer);
    };
  }, [open, isSupportChatEnabled, isPending, session?.user, isHistoryOpen, isLoadingMessages]);

  const loadConversationList = useCallback(async () => {
    if (!session?.user) {
      setConversationList([]);
      setIsLoadingConversations(false);
      return;
    }
    setIsLoadingConversations(true);
    try {
      const response = await fetch('/api/chat/conversations');
      if (!response.ok) {
        throw new Error('Failed to load conversations');
      }
      const rows: ConversationListItem[] = await response.json();
      setConversationList(rows);
      setActiveConversationId((current) => {
        if (current) return current;
        return rows.length > 0 ? rows[0]!.id : null;
      });
    } finally {
      setIsLoadingConversations(false);
    }
  }, [session?.user]);

  const { messages, setMessages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      prepareSendMessagesRequest: ({ id, messages }) => {
        const guestSession = activeConversationIdRef.current || !guestTokenRef.current ? null : readSupportChatGuestSession();

        return {
          body: {
            id,
            conversationId: activeConversationIdRef.current ?? guestSession?.conversationId ?? undefined,
            guestToken: guestTokenRef.current ?? guestSession?.guestToken ?? undefined,
            ...(isViewerAdminRef.current ? { previewAudience: previewAudienceRef.current } : {}),
            messages,
          },
        };
      },
    }),
    onFinish: async ({ message }) => {
      const metadata = (message as UIMessage).metadata as
        | { citations?: ChatCitation[]; conversationId?: string; guestToken?: string }
        | undefined;
      const conversationId = activeConversationIdRef.current ?? metadata?.conversationId ?? null;
      if (!conversationId) return;

      activeConversationIdRef.current = conversationId;
      if (activeConversationId !== conversationId) {
        setActiveConversationId(conversationId);
        setLastLoadedConversationId(conversationId);
      }

      const guestToken = metadata?.guestToken ?? guestTokenRef.current;
      if (!session?.user && guestToken) {
        guestTokenRef.current = guestToken;
        writeSupportChatGuestSession({
          conversationId,
          guestToken,
        });
      }
      if (session?.user) {
        await loadConversationList();
      }
    },
  });

  const loadGuestConversation = useCallback(
    async (conversationId: string, guestToken: string) => {
      setIsLoadingMessages(true);
      setActiveConversationId(conversationId);
      guestTokenRef.current = guestToken;
      try {
        const response = await fetch(`/api/chat/guest/conversations/${conversationId}?guestToken=${encodeURIComponent(guestToken)}`);
        if (!response.ok) {
          clearSupportChatGuestSession();
          guestTokenRef.current = null;
          setActiveConversationId(null);
          setLastLoadedConversationId(null);
          setMessages([]);
          return;
        }
        const conversation: ConversationDetail = await response.json();
        setMessages(mapStoredMessagesToUi(conversation.messages));
        setLastLoadedConversationId(conversationId);
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [setMessages],
  );

  useEffect(() => {
    if (!isSupportChatEnabled) return;

    const isAuthenticated = Boolean(session?.user);
    const justAuthenticated = isAuthenticated && !hadAuthenticatedSessionRef.current;
    hadAuthenticatedSessionRef.current = isAuthenticated;

    if (isAuthenticated) {
      clearSupportChatGuestSession();
      guestTokenRef.current = null;
      if (justAuthenticated) {
        setActiveConversationId(null);
        setLastLoadedConversationId(null);
        setMessages([]);
        setIsHistoryOpen(false);
      }
      return;
    }

    const guestSession = readSupportChatGuestSession();
    if (!guestSession) {
      setActiveConversationId(null);
      setLastLoadedConversationId(null);
      setMessages([]);
      return;
    }

    guestTokenRef.current = guestSession.guestToken;
    if (activeConversationIdRef.current === guestSession.conversationId && lastLoadedConversationId === guestSession.conversationId) {
      return;
    }

    void loadGuestConversation(guestSession.conversationId, guestSession.guestToken);
  }, [isSupportChatEnabled, session?.user, setMessages, loadGuestConversation, lastLoadedConversationId]);

  const createConversation = useCallback(async () => {
    const response = await apiPost('/api/chat/conversations', {});
    if (!response.ok) {
      throw new Error('Failed to create conversation');
    }
    const conversation: ConversationDetail = await response.json();
    setActiveConversationId(conversation.id);
    setMessages([]);
    setIsHistoryOpen(false);
    await loadConversationList();
  }, [loadConversationList, setMessages]);

  const loadConversation = useCallback(
    async (conversationId: string) => {
      setIsLoadingMessages(true);
      setActiveConversationId(conversationId);
      try {
        const response = await fetch(`/api/chat/conversations/${conversationId}`);
        if (!response.ok) {
          throw new Error('Failed to load conversation');
        }
        const conversation: ConversationDetail = await response.json();
        setMessages(mapStoredMessagesToUi(conversation.messages));
        setLastLoadedConversationId(conversationId);
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [setMessages],
  );

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      const response = await apiDelete(`/api/chat/conversations/${conversationId}`);
      if (!response.ok) return;
      const nextList = conversationList.filter((item) => item.id !== conversationId);
      setConversationList(nextList);
      if (activeConversationId === conversationId) {
        if (nextList.length > 0) {
          setActiveConversationId(nextList[0]!.id);
          setLastLoadedConversationId(null);
        } else {
          setActiveConversationId(null);
          setLastLoadedConversationId(null);
          setMessages([]);
        }
      }
    },
    [activeConversationId, conversationList, setMessages],
  );

  useEffect(() => {
    if (!open || !isSupportChatEnabled || !session?.user) return;
    void loadConversationList();
  }, [open, isSupportChatEnabled, session?.user, loadConversationList]);

  useEffect(() => {
    if (!open || !isSupportChatEnabled || !activeConversationId || !session?.user) return;
    if (isLoadingMessages) return;
    if (activeConversationId === lastLoadedConversationId) return;
    void loadConversation(activeConversationId);
  }, [open, isSupportChatEnabled, activeConversationId, isLoadingMessages, lastLoadedConversationId, loadConversation, session?.user]);

  const activeConversationLabel = useMemo(() => {
    return conversationList.find((item) => item.id === activeConversationId)?.title || t('newConversation');
  }, [activeConversationId, conversationList, t]);

  const dialogAccessibilityTitle = useMemo(() => {
    if (supportChatAvailability === 'disabled') return t('disabled');
    if (isPending || supportChatAvailability === 'loading' || !session?.user) return t('openChatCardTitle');
    if (isHistoryOpen) return t('conversations');
    return activeConversationLabel;
  }, [isPending, supportChatAvailability, session?.user, isHistoryOpen, activeConversationLabel, t]);

  const blockOutsideDismissUntilRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    blockOutsideDismissUntilRef.current = Date.now() + 300;
  }, [open]);

  const keepOpenThroughMenuClose = (event: { preventDefault: () => void; target: EventTarget | null }) => {
    if (Date.now() < blockOutsideDismissUntilRef.current) {
      event.preventDefault();
      return;
    }
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-trigger"]')) {
      event.preventDefault();
    }
  };

  const handleSourceNavigate = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handlePromptSubmit = useCallback(
    (message: PromptInputMessage) => {
      if (!isSupportChatEnabled || status !== 'ready') return;
      const text = message.text.trim().slice(0, chatUserMessageMaxLength);
      if (!text) return;
      sendMessage({ text });
      capture(AnalyticsEvent.SUPPORT_CHAT_MESSAGE_SENT, {
        conversation_id: activeConversationId,
        message_length: text.length,
      });
      setInput('');
    },
    [isSupportChatEnabled, sendMessage, status, activeConversationId],
  );

  return (
    <Dialog modal={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        withOverlay={false}
        onInteractOutside={keepOpenThroughMenuClose}
        className={cn(
          'fixed z-50 flex flex-col gap-0 overflow-hidden p-0 shadow-lg',
          'inset-0 h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 rounded-none border-0',
          'sm:inset-auto sm:top-auto sm:right-4 sm:bottom-4 sm:left-auto',
          'sm:h-[min(88vh,720px)] sm:max-h-[min(88vh,720px)] sm:w-[min(100vw-2rem,520px)] sm:rounded-lg sm:border',
        )}
      >
        <DialogTitle className="sr-only">{dialogAccessibilityTitle}</DialogTitle>
        <DialogDescription className="sr-only">
          {supportChatAvailability === 'disabled' ? t('disabled') : t('openChatCardDescription')}
        </DialogDescription>
        {isPending || supportChatAvailability === 'loading' ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <Skeleton className="h-48 w-full" />
          </div>
        ) : supportChatAvailability === 'disabled' ? (
          <Card className="flex min-h-0 flex-1 flex-col rounded-none border-0 shadow-none sm:rounded-xl">
            <CardHeader className="shrink-0 pb-2">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate text-sm">{t('supportChat')}</CardTitle>
                </div>
                <Button type="button" size="icon" variant="ghost" aria-label={t('closeChat')} onClick={() => onOpenChange(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 items-center justify-center px-6 pb-6">
              <p className="text-muted-foreground text-center text-sm">{t('disabled')}</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="flex min-h-0 flex-1 flex-col rounded-none border-0 shadow-none sm:rounded-xl">
            <CardHeader className="shrink-0 pb-2">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate text-sm">{isHistoryOpen ? t('conversations') : activeConversationLabel}</CardTitle>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {session?.user ? (
                    <>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={t('newConversation')}
                        onClick={() => void createConversation()}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant={isHistoryOpen ? 'secondary' : 'ghost'}
                        aria-label={t('conversations')}
                        onClick={() => setIsHistoryOpen((value) => !value)}
                      >
                        <History className="h-4 w-4" />
                      </Button>
                    </>
                  ) : null}
                  <Button type="button" size="icon" variant="ghost" aria-label={t('closeChat')} onClick={() => onOpenChange(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative flex min-h-0 flex-1 flex-col gap-2 px-6 pb-2">
              {isHistoryOpen && session?.user ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="text-muted-foreground min-h-0 flex-1 space-y-3 overflow-y-auto py-1">
                    {isLoadingConversations ? (
                      <Skeleton className="h-8 w-full" />
                    ) : (
                      conversationList.map((item) => {
                        const created = item.createdAt ? new Date(item.createdAt) : null;
                        const createdValid = created !== null && !Number.isNaN(created.getTime());
                        const createdLabel = createdValid ? format.dateTime(created, { dateStyle: 'medium', timeStyle: 'short' }) : null;

                        return (
                          <div key={item.id} className="group flex items-start gap-1 rounded px-1 py-0.5">
                            <button
                              type="button"
                              className={cn(
                                'flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left text-sm transition-colors',
                                item.id === activeConversationId
                                  ? 'text-foreground font-medium'
                                  : 'text-muted-foreground hover:text-foreground/80',
                              )}
                              onClick={() => {
                                setActiveConversationId(item.id);
                                setLastLoadedConversationId(null);
                                setIsHistoryOpen(false);
                              }}
                            >
                              <span className="w-full truncate">{item.title || t('newConversation')}</span>
                              {createdLabel && item.createdAt ? (
                                <time className="text-muted-foreground/80 w-full text-xs font-normal tabular-nums" dateTime={item.createdAt}>
                                  {t('conversationCreatedLabel', { time: createdLabel })}
                                </time>
                              ) : null}
                            </button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={cn(
                                'text-muted-foreground hover:text-foreground size-8 shrink-0 opacity-0 transition-opacity duration-150',
                                'group-focus-within:opacity-100 group-hover:opacity-100',
                              )}
                              onClick={() => void deleteConversation(item.id)}
                              aria-label={t('deleteConversation')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : isLoadingMessages ? (
                <Skeleton className="h-20 w-full" />
              ) : (
                <Conversation className="min-h-0 flex-1">
                  <ConversationContent className="gap-4">
                    {messages.length === 0 && status === 'ready' ? (
                      <ConversationEmptyState
                        className="min-h-[12rem] flex-1 justify-center py-6"
                        description={t('emptyConversationDescription')}
                        title={t('emptyConversationTitle')}
                      />
                    ) : null}
                    {messages.map((message, messageIndex) => {
                      const citations = (
                        (((message.metadata as { citations?: ChatCitation[] } | undefined)?.citations ?? []) as ChatCitation[]) || []
                      ).map((citation) =>
                        normalizeSupportChatCitationForViewer(
                          citation,
                          session?.user ? { id: session.user.id, banned: session.user.banned, permissions } : null,
                        ),
                      );
                      const hasTextPart = message.parts.some((part) => part.type === 'text' && part.text.trim().length > 0);
                      const isLastMessage = messageIndex === messages.length - 1;
                      const reasoningFromModel = message.parts
                        .filter((part) => part.type === 'reasoning')
                        .map((part) => part.text)
                        .join('\n\n');
                      const toolStatusLines = message.parts
                        .map((part) => toolSearchStatusToLine(part, t))
                        .filter((line): line is string => Boolean(line));
                      const reasoningText = [reasoningFromModel, ...toolStatusLines].filter(Boolean).join('\n');
                      const lastPart = message.parts.at(-1);
                      const isReasoningStreaming =
                        isLastMessage &&
                        (status === 'streaming' || status === 'submitted') &&
                        (lastPart?.type === 'reasoning' || lastPart?.type === 'tool-searchDocumentation');
                      return (
                        <Message key={message.id} from={message.role}>
                          <MessageContent>
                            {reasoningText && message.role === 'assistant' && (
                              <Reasoning className="w-full" isStreaming={isReasoningStreaming}>
                                <ReasoningTrigger
                                  getThinkingMessage={(isStreaming) => {
                                    if (toolStatusLines.length > 0) {
                                      if (isStreaming) {
                                        return t('searchingDocs');
                                      }
                                      return toolStatusLines[toolStatusLines.length - 1] ?? t('searchingDocs');
                                    }
                                    return isStreaming ? t('assistantWorking') : t('assistant');
                                  }}
                                />
                                <ReasoningContent>{reasoningText}</ReasoningContent>
                              </Reasoning>
                            )}
                            {message.parts.map((part, idx) => {
                              if (part.type === 'text') {
                                return <MessageResponse key={`${message.id}-${idx}`}>{stripBracketCitationMarkers(part.text)}</MessageResponse>;
                              }
                              if (part.type === 'tool-searchDocumentation' || part.type === 'reasoning') return null;

                              return null;
                            })}
                            {!hasTextPart && message.role === 'assistant' && (
                              <p className="text-muted-foreground text-sm italic">{t('assistantWorking')}</p>
                            )}
                            {citations.length > 0 ? (
                              <MessageSources citations={citations} messageId={message.id} onSourceNavigate={handleSourceNavigate} />
                            ) : null}
                          </MessageContent>
                        </Message>
                      );
                    })}
                  </ConversationContent>
                  <ConversationScrollButton />
                </Conversation>
              )}

              {(!isHistoryOpen || !session?.user) && (
                <div className="mt-auto flex w-full flex-col gap-1.5">
                  {isViewerAdmin && session?.user ? (
                    <div className="flex flex-wrap items-center gap-2 px-0.5">
                      <Select value={previewAudience} onValueChange={(value) => setPreviewAudience(value as DocumentationAudienceRole)}>
                        <SelectTrigger
                          size="sm"
                          className="border-muted-foreground/40 h-7 w-auto min-w-0 gap-1 rounded-full px-2.5 text-xs font-medium shadow-none"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {documentationAudienceRoleValues.map((role) => (
                            <SelectItem key={role} value={role} className="text-xs">
                              {role === 'public' ? t('audiencePublic') : role === BetterAuthRole.USER ? t('audienceUser') : t('audienceAdmin')}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  <PromptInput onSubmit={handlePromptSubmit}>
                    <PromptInputBody>
                      <PromptInputTextarea
                        ref={promptTextareaRef}
                        maxLength={chatUserMessageMaxLength}
                        onChange={(event) => setInput(event.target.value.slice(0, chatUserMessageMaxLength))}
                        placeholder={t('inputPlaceholder')}
                        value={input}
                      />
                    </PromptInputBody>
                    <PromptInputFooter className="pb-1.5">
                      <span className="text-muted-foreground shrink-0 text-xs tabular-nums" aria-live="polite">
                        {t('inputCharacterCount', { current: input.length, max: chatUserMessageMaxLength })}
                      </span>
                      <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
                        <PromptInputTools />
                        <PromptInputSubmit disabled={status === 'ready' ? !input.trim() : false} onStop={stop} status={status} />
                      </div>
                    </PromptInputFooter>
                  </PromptInput>
                  <p className="text-muted-foreground px-0.5 text-xs leading-snug">{t('inputDisclaimer')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}
