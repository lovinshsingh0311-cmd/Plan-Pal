import { z } from 'zod';

export const eventSchema = z.object({
  type: z.enum(['Birthday party', 'Wedding', 'Corporate event', 'Anniversary', 'Baby shower', 'Other']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), city: z.string().trim().min(2).max(100),
  guests: z.number().int().min(1).max(10000), budget: z.number().min(1000).max(100000000),
  vibe: z.string().trim().max(200), requirements: z.string().trim().max(2000),
});
export type EventInput = z.infer<typeof eventSchema>;
const text = z.string().max(12000);
export const sectionsSchema = z.object({
  analysis: z.object({ summary: text, conflicts: z.array(text), suggestions: z.array(text) }),
  budget: z.object({ items: z.array(z.object({ category: z.enum(['Venue', 'Food', 'Decor', 'Entertainment', 'Misc']), amount: z.number().nonnegative(), note: text })).length(5), note: text }),
  checklist: z.array(z.object({ id: z.string().max(100), task: text, deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), done: z.boolean() })).max(40),
  schedule: z.array(z.object({ time: text, activity: text, detail: text })).max(30),
  invitations: z.object({ whatsapp: text, emailSubject: text, email: text }),
  review: z.object({ summary: text, risks: z.array(text), recommendations: z.array(text) }),
});
export const sectionKeys = ['analysis', 'budget', 'checklist', 'schedule', 'invitations', 'review'] as const;
export type SectionKey = typeof sectionKeys[number];
export type Sections = z.infer<typeof sectionsSchema>;
export const planSchema = z.object({ id: z.string(), input: eventSchema, sections: sectionsSchema.partial(), reasons: z.array(text).max(6), complete: z.boolean() });
export type Plan = z.infer<typeof planSchema>;
export const patchSchema = z.object({ explanation: text, input: eventSchema.partial(), sections: sectionsSchema.partial() }).strict();
export type Patch = z.infer<typeof patchSchema>;
export const steps = [
  { title: 'Understand your event', detail: 'Checking your details & finding the perfect fit', label: 'Requirements & insights' },
  { title: 'Make every rupee count', detail: 'Building a thoughtful, balanced budget', label: 'Budget breakdown' },
  { title: 'Get the little things done', detail: 'Organizing tasks with realistic deadlines', label: 'Task checklist' },
  { title: 'Set the day in motion', detail: 'Creating your hour-by-hour event schedule', label: 'Event-day schedule' },
  { title: 'Spread the excitement', detail: 'Writing invitations your guests will love', label: 'Invitations' },
  { title: 'Check every last detail', detail: 'Reviewing your plan and flagging any risks', label: 'Final review & risks' },
];
export function todayDate() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function validateEvent(input: EventInput) { const parsed = eventSchema.parse(input); const date = new Date(`${parsed.date}T12:00:00`); if (Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== parsed.date || parsed.date < todayDate()) throw new Error('Choose a valid event date today or in the future.'); return parsed; }
export function applyPatch(plan: Plan, patch: Patch): Plan {
  const sections = { ...plan.sections, ...patch.sections };
  if (patch.sections.checklist) {
    const done = new Map(plan.sections.checklist?.map(t => [t.id, t.done]));
    sections.checklist = patch.sections.checklist.map(t => ({ ...t, done: done.get(t.id) ?? t.done }));
  }
  const input = eventSchema.parse(Object.fromEntries(Object.entries({ ...plan.input, ...patch.input }).filter(([, value]) => value !== undefined)));
  return { ...plan, input, sections };
}
export function validateSections(input: EventInput, sections: Plan['sections']) {
  if (sections.budget) {
    if (new Set(sections.budget.items.map(i=>i.category)).size !== 5) throw new Error('The budget must include each category exactly once.');
    const total = sections.budget.items.reduce((sum,i)=>sum+i.amount,0);
    if (total > input.budget) throw new Error('The suggested budget exceeded your limit. Please try again.');
  }
  if (sections.checklist?.some(t=>t.deadline > input.date || t.deadline < todayDate())) throw new Error('A checklist deadline fell outside the planning window. Please try again.');
  if (sections.checklist && new Set(sections.checklist.map(t=>t.id)).size !== sections.checklist.length) throw new Error('Checklist task IDs must be unique.');
}
export const money = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
