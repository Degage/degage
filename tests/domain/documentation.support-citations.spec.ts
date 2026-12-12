import { describe, expect, it } from 'vitest';

import {
  documentationFaqArticlePath,
  mergeDocumentationSupportCitations,
  normalizeSupportChatCitationForViewer,
  toChatCitationsForSupportViewer,
} from '@/domain/documentation.support-citations';
import { Permission } from '@/domain/permission.model';

const staff = { id: '1', banned: false, permissions: [Permission.ADMIN] };
const member = { id: '1', banned: false, permissions: [] };

describe('documentation.support-citations', () => {
  it('documentationFaqArticlePath encodes external id', () => {
    expect(documentationFaqArticlePath('repo:first')).toBe('/app/faq/articles/repo%3Afirst');
  });

  it('keeps admin URLs for admin-only docs when viewer is admin', () => {
    const out = toChatCitationsForSupportViewer(
      [
        {
          title: 'A',
          url: '/app/admin/documentation/x',
          externalId: 'x',
          isPublic: false,
        },
      ],
      staff,
    );
    expect(out).toEqual([{ title: 'A', url: '/app/admin/documentation/x' }]);
  });

  it('uses FAQ paths for public docs even when viewer is admin', () => {
    const out = toChatCitationsForSupportViewer(
      [
        {
          title: 'Help',
          url: '/app/admin/documentation/repo%3Apublic',
          externalId: 'repo:public',
          isPublic: true,
        },
      ],
      staff,
    );
    expect(out).toEqual([{ title: 'Help', url: '/app/faq/articles/repo%3Apublic' }]);
  });

  it('filters to public docs and uses FAQ paths for non-admins', () => {
    const out = toChatCitationsForSupportViewer(
      [
        {
          title: 'Hidden',
          url: '/app/admin/documentation/h',
          externalId: 'h',
          isPublic: false,
        },
        {
          title: 'Help',
          url: '/app/admin/documentation/repo%3Apublic',
          externalId: 'repo:public',
          isPublic: true,
        },
      ],
      member,
    );
    expect(out).toEqual([{ title: 'Help', url: '/app/faq/articles/repo%3Apublic' }]);
  });

  it('treats unauthenticated viewers like non-admin for citations', () => {
    const out = toChatCitationsForSupportViewer(
      [
        {
          title: 'Help',
          url: '/app/admin/documentation/a',
          externalId: 'a',
          isPublic: true,
        },
      ],
      null,
    );
    expect(out).toEqual([{ title: 'Help', url: '/app/faq/articles/a' }]);
  });

  it('rewrites legacy admin citation URLs to FAQ paths for non-admin viewers', () => {
    const out = normalizeSupportChatCitationForViewer(
      {
        title: 'Help',
        url: '/app/admin/documentation/repo%3Apublic',
      },
      member,
    );
    expect(out).toEqual({ title: 'Help', url: '/app/faq/articles/repo%3Apublic' });
  });

  it('keeps admin citation URLs for admin viewers', () => {
    const out = normalizeSupportChatCitationForViewer(
      {
        title: 'Help',
        url: '/app/admin/documentation/repo%3Apublic',
      },
      staff,
    );
    expect(out).toEqual({ title: 'Help', url: '/app/admin/documentation/repo%3Apublic' });
  });

  it('accumulates citations and dedupes by externalId, keeping first occurrence', () => {
    const first = {
      title: 'First',
      url: '/app/admin/documentation/a',
      externalId: 'repo:a',
      isPublic: true,
    };
    const shared = {
      title: 'Shared',
      url: '/app/admin/documentation/shared',
      externalId: 'repo:shared',
      isPublic: true,
    };
    const sharedAgain = {
      title: 'Shared again',
      url: '/app/admin/documentation/shared-new',
      externalId: 'repo:shared',
      isPublic: false,
    };
    const second = {
      title: 'Second',
      url: '/app/admin/documentation/b',
      externalId: 'repo:b',
      isPublic: true,
    };

    expect(mergeDocumentationSupportCitations([first, shared], [sharedAgain, second])).toEqual([first, shared, second]);
  });
});
