import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { auth } from '@/auth';
import { readDocumentationByExternalId } from '@/actions/documentation/read-by-external-id';
import { DocumentationEditForm } from '@/app/admin/documentation/components/documentation-edit-form';
import { Permission } from '@/domain/permission.model';
import { hasPermission } from '@/domain/permission.utils';
import { dbUserReadAccess } from '@/storage/user/access';

type PageProps = {
  params: Promise<{ externalId: string }>;
};

export default async function EditDocumentationPage({ params }: PageProps) {
  const { externalId: raw } = await params;
  const externalId = decodeURIComponent(raw);

  const session = await auth.api.getSession({ headers: await headers() });
  const access = session?.user ? await dbUserReadAccess(session.user.id) : null;
  if (!hasPermission(access, Permission.ADMIN)) {
    notFound();
  }

  const doc = await readDocumentationByExternalId(externalId);
  if (!doc?.id) {
    notFound();
  }

  return <DocumentationEditForm initialDocumentation={doc} />;
}
