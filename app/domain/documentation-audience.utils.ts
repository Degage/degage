import type { DocumentationAudienceRole } from '@/domain/documentation.model';
import { BetterAuthRole } from './better-auth-role.model';

export type DocumentationSearchViewerContext = {
  isViewerAdmin: boolean;
  isAuthenticated: boolean;
};

const documentationAudienceRolesByWidestScope: DocumentationAudienceRole[] = ['public', BetterAuthRole.USER, BetterAuthRole.ADMIN];

export const keepWidestDocumentationAudienceRoles = (roles: DocumentationAudienceRole[]): DocumentationAudienceRole[] => {
  const unique = new Set(roles);
  const widest = documentationAudienceRolesByWidestScope.find((role) => unique.has(role));
  return widest ? [widest] : [];
};

export const documentationSearchVisibleAudiences = (ctx: DocumentationSearchViewerContext): DocumentationAudienceRole[] => {
  if (ctx.isViewerAdmin) {
    return [BetterAuthRole.ADMIN, BetterAuthRole.USER, 'public'];
  }
  if (ctx.isAuthenticated) {
    return [BetterAuthRole.USER, 'public'];
  }
  return ['public'];
};

export const documentationAdminOnlyAudiences: DocumentationAudienceRole[] = [BetterAuthRole.ADMIN];

export const documentationViewerRolesWithPrivilegedDocSearchAccess: DocumentationAudienceRole[] = [BetterAuthRole.ADMIN];

export const documentationViewerHasPrivilegedDocSearchAccess = (viewerAudienceRole: DocumentationAudienceRole): boolean => {
  return documentationViewerRolesWithPrivilegedDocSearchAccess.includes(viewerAudienceRole);
};

export const documentationRequiresAdminViewer = (audienceRoles: DocumentationAudienceRole[]): boolean => {
  return audienceRoles.some((r) => documentationAdminOnlyAudiences.includes(r));
};

export const canViewDocumentation = (audienceRoles: DocumentationAudienceRole[], isViewerAdmin: boolean): boolean => {
  if (documentationRequiresAdminViewer(audienceRoles)) {
    return isViewerAdmin;
  }
  return true;
};
