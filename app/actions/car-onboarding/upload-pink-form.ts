import { callerHasPermission } from '@/actions/user/caller-has-permission';
import { Permission } from '@/domain/permission.model';
import { DocumentType, assertRegistrationCertificateUpload } from '@/domain/document.model';
import type { UserWithRole } from '@/domain/better-auth-role.model';
import { analyzePinkForm } from '@/actions/document/analyze-pink-form';
import { createDocumentWithUpload } from '@/actions/document/create-with-upload';
import { DocumentNotRecognizedError } from '@/actions/document/document-not-recognized.error';
import { updateDocumentWithUpload } from '@/actions/document/update-with-upload';
import {
  assertCarOnboardingNotConfirmedForOwner,
  assertCarOnboardingNotLocked,
  assertCarOnboardingPartialUpdateAllowed,
} from '@/actions/car-onboarding/preparation';
import { notifyCarOnboardingPinkFormUploaded } from '@/actions/car-onboarding/notify-notification-emails';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { saveCarOnboardingWithPreparationCheck } from '@/actions/car-onboarding/save-with-preparation';

export type PinkFormUploadFile = {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  body: Buffer;
};

export const uploadCarOnboardingPinkForm = async (id: string, file: PinkFormUploadFile, user: UserWithRole): Promise<void> => {
  const existing = await readCarOnboarding(id);
  await assertCarOnboardingPartialUpdateAllowed(existing, user);
  assertCarOnboardingNotLocked(existing);
  await assertCarOnboardingNotConfirmedForOwner(existing, user);
  assertRegistrationCertificateUpload(file.contentType, file.sizeBytes);

  const analysis = await analyzePinkForm({ body: file.body, contentType: file.contentType });
  if (!analysis.isPinkForm) {
    throw new DocumentNotRecognizedError(DocumentType.PINK_FORM);
  }

  const linkedDocument = existing.pinkForm;

  if (linkedDocument?.id) {
    await updateDocumentWithUpload({
      documentId: linkedDocument.id,
      fileName: file.fileName,
      contentType: file.contentType,
      sizeBytes: file.sizeBytes,
      body: file.body,
    });
    if (!(await callerHasPermission(user, Permission.ADMIN))) {
      await notifyCarOnboardingPinkFormUploaded(existing);
    }
    return;
  }

  const created = await createDocumentWithUpload({
    type: DocumentType.PINK_FORM,
    fileName: file.fileName,
    contentType: file.contentType,
    sizeBytes: file.sizeBytes,
    body: file.body,
  });

  const saved = await saveCarOnboardingWithPreparationCheck({
    ...existing,
    pinkForm: { id: created.id! },
  });

  if (!(await callerHasPermission(user, Permission.ADMIN))) {
    await notifyCarOnboardingPinkFormUploaded(saved);
  }
};
