import * as z from 'zod';

export const carOnboardingNativeInfoSessionEnrollInputSchema = z.object({
  infosessionId: z.uuid(),
});

export type CarOnboardingNativeInfoSessionEnrollInput = z.infer<typeof carOnboardingNativeInfoSessionEnrollInputSchema>;
