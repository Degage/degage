import type { InfosessionEnrollee, InfosessionEnrollmentStatus, MyInfosessionEnrollment } from '@/domain/infosession-enrollment.model';
import type { Infosession, InfosessionForEnrollee, InfosessionListItem } from '@/domain/infosession.model';

export type StaffInfosession = Infosession & { canManage: true };
export type MemberInfosession = (InfosessionListItem | InfosessionForEnrollee) & {
  myEnrollmentStatus: InfosessionEnrollmentStatus | null;
  canManage: false;
};
export type InfosessionView = StaffInfosession | MemberInfosession;
export type MemberListItem = InfosessionListItem & { myEnrollmentStatus: InfosessionEnrollmentStatus | null };
export type { InfosessionEnrollee, MyInfosessionEnrollment };

export type ApiIssue = { path?: (string | number)[]; message?: string };

// Turns a validation error body into `{ field: message }` for the form.
export const fieldErrorsFromResponse = async (response: Response): Promise<{ fieldErrors: Record<string, string>; code: string | null }> => {
  const body = (await response.json().catch(() => null)) as { code?: string; errors?: ApiIssue[] } | null;
  const fieldErrors: Record<string, string> = {};
  for (const issue of body?.errors ?? []) {
    const field = issue.path?.[0];
    if (typeof field === 'string' && issue.message && !fieldErrors[field]) fieldErrors[field] = issue.message;
  }
  return { fieldErrors, code: body?.code ?? null };
};

export const isStaffView = (view: InfosessionView): view is StaffInfosession => view.canManage === true;
export const hasEnrolleeDetails = (view: InfosessionView): view is InfosessionView & InfosessionForEnrollee => 'comments' in view;

export const googleMapsUrl = (session: {
  latitude: number | null;
  longitude: number | null;
  street: string | null;
  houseNumber: string | null;
  postalCode: string | null;
  city: string | null;
}): string | null => {
  if (session.latitude != null && session.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${session.latitude},${session.longitude}`;
  }
  const address = [session.street, session.houseNumber, session.postalCode, session.city].filter(Boolean).join(' ');
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
};
