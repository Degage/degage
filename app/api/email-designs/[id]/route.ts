import { Permission } from '@/domain/permission.model';
import { readEmailDesign } from '@/actions/email-design/read';
import { tryReadResource } from '@/api/utils';
import { withPermission } from '@/api/with-context';

type DesignRouteParams = { params: Promise<{ id: string }> };

export const GET = withPermission(Permission.ADMIN, async (_request, context) => {
  const { id } = await (context as DesignRouteParams).params;
  return tryReadResource(readEmailDesign, decodeURIComponent(id));
});
