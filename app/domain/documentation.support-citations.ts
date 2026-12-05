import type { ChatCitation } from '@/domain/chat.model';
import { Permission, type UserAccess } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';

export type DocumentationSupportCitation = {
  title: string;
  /** Admin documentation viewer URL; kept for admin viewers. */
  url: string;
  externalId: string;
  isPublic: boolean;
};

export const documentationFaqArticlePath = (externalId: string): string => {
  return `/app/faq/articles/${encodeURIComponent(externalId)}`;
};

const adminDocumentationPathPattern = /^\/app\/admin\/documentation\/(.+)$/;

export const normalizeSupportChatCitationForViewer = (citation: ChatCitation, viewer: UserAccess | null | undefined): ChatCitation => {
  if (viewer && hasPermission(viewer, Permission.ADMIN)) {
    return citation;
  }

  const adminMatch = citation.url.match(adminDocumentationPathPattern);
  if (adminMatch?.[1]) {
    return {
      title: citation.title,
      url: documentationFaqArticlePath(decodeURIComponent(adminMatch[1])),
    };
  }

  return citation;
};

export const mergeDocumentationSupportCitations = (
  existing: DocumentationSupportCitation[],
  incoming: DocumentationSupportCitation[],
): DocumentationSupportCitation[] => {
  const seen = new Set(existing.map((citation) => citation.externalId));
  const merged = [...existing];
  for (const citation of incoming) {
    if (seen.has(citation.externalId)) continue;
    seen.add(citation.externalId);
    merged.push(citation);
  }
  return merged;
};

export const toChatCitationsForSupportViewer = (
  citations: DocumentationSupportCitation[],
  viewer: UserAccess | null | undefined,
): ChatCitation[] => {
  const viewerIsAdmin = Boolean(viewer && hasPermission(viewer, Permission.ADMIN));

  return citations
    .filter((c) => viewerIsAdmin || c.isPublic)
    .map((c) => {
      if (c.isPublic) {
        return {
          title: c.title,
          url: documentationFaqArticlePath(c.externalId),
        };
      }

      return { title: c.title, url: c.url };
    });
};
