import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { planSchema } from './planner';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const planStep = createServerFn({ method: 'POST' })
 .inputValidator(z.object({ plan: planSchema, step: z.number().int().min(0).max(5) }))
 .handler(async ({ data }) => { const { runStep } = await import('./planner.server'); return runStep(data.plan, data.step); });
export const refine = createServerFn({ method: 'POST' })
 .inputValidator(z.object({ plan: planSchema, message: z.string().trim().min(1).max(2000) }))
 .handler(async ({ data }) => { const { refinePlan } = await import('./planner.server'); return refinePlan(data.plan, data.message); });
export const savePlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
 .inputValidator(planSchema).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('event_plans').upsert({ id: data.id, user_id: context.userId, title: `${data.input.type} in ${data.input.city}`, plan: JSON.parse(JSON.stringify(data)), updated_at: new Date().toISOString() });
  if(error) throw new Error('Your plan could not be saved. Please try again.'); return { saved: true };
 });
export const listPlans = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
 .inputValidator(z.object({ page: z.number().int().min(0).max(10000) }))
 .handler(async ({ data, context }) => {
  const { data: rows, error, count } = await context.supabase.from('event_plans').select('id,title,created_at', {count:'exact'}).order('created_at',{ascending:false}).order('id').range(data.page*10,data.page*10+9);
  if(error) throw new Error('Saved plans could not be loaded. Try again.'); return { rows: rows ?? [], count: count ?? 0 };
 });
export const loadPlan = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
 .inputValidator(z.object({ id: z.string().uuid() }))
 .handler(async ({ data, context }) => { const {data: row,error} = await context.supabase.from('event_plans').select('plan').eq('id',data.id).single(); if(error) throw new Error('This saved plan could not be opened.'); return planSchema.parse(row.plan); });
