import { Permission } from '@/domain/permission.model';
import { generateTranslationOverridePatch } from '@/actions/translation-override/generate-patch';
import { withPermission } from '@/api/with-context';

export const GET = withPermission(Permission.ADMIN, async () => {
  const patch = await generateTranslationOverridePatch();
  return new Response(patch, {
    headers: {
      'Content-Type': 'text/x-patch; charset=utf-8',
      'Content-Disposition': 'attachment; filename="translation-overrides.patch"',
    },
  });
});
