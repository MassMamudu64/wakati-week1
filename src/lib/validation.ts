import { z } from 'zod';
export const businessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(48),
  timezone: z.string().trim().min(3).max(64).refine(timeZone => {
    try { new Intl.DateTimeFormat("en", { timeZone }); return true; }
    catch { return false; }
  }),
});
export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500),
  duration_minutes: z.coerce.number<number>().int().min(5).max(480),
});
