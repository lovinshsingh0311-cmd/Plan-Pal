import type { Plan } from './planner';
import { sectionKeys, steps } from './planner';
export async function downloadPlan(plan: Plan) {
 const { jsPDF } = await import('jspdf');
 const doc = new jsPDF(); let y = 24;
 const write = (text: string, size=11) => {
  doc.setFontSize(size);
  const lines: string[] = doc.splitTextToSize(text.replaceAll('₹','INR ').replace(/[^\x20-\x7E\n]/g,''),172);
  for (const line of lines) { if(y > 275) {doc.addPage();y=22;} doc.text(line,19,y);y+=size*0.48+2; } y+=3;
 };
 doc.setTextColor(86,65,188);write('PlanPal | Your event, thoughtfully planned',20);doc.setTextColor(40,42,55);
 write(`${plan.input.type} in ${plan.input.city}`,15);write(`Date: ${plan.input.date} | Guests: ${plan.input.guests} | Budget: INR ${plan.input.budget.toLocaleString('en-IN')}`);
 write(`Vibe: ${plan.input.vibe || 'Open to ideas'}\nSpecial requirements: ${plan.input.requirements || 'None'}`);
 for (const [index,key] of sectionKeys.entries()) {
  const value = plan.sections[key]; if(!value) continue;
  doc.setTextColor(86,65,188);write(steps[index]?.label ?? key,15);doc.setTextColor(40,42,55);
  if(key==='analysis' && plan.sections.analysis) {const a=plan.sections.analysis;write(a.summary);a.conflicts.forEach(c=>write(`Conflict: ${c}`));a.suggestions.forEach(s=>write(`Suggestion: ${s}`));}
  if(key==='budget' && plan.sections.budget) {plan.sections.budget.items.forEach(i=>write(`${i.category}: INR ${i.amount.toLocaleString('en-IN')} - ${i.note}`));write(plan.sections.budget.note);}
  if(key==='checklist') plan.sections.checklist?.forEach(t=>write(`[${t.done?'x':' '}] ${t.task} | Due ${t.deadline}`));
  if(key==='schedule') plan.sections.schedule?.forEach(s=>write(`${s.time} | ${s.activity}\n${s.detail}`));
  if(key==='invitations' && plan.sections.invitations) {const i=plan.sections.invitations;write('WhatsApp',12);write(i.whatsapp);write(`Email: ${i.emailSubject}`,12);write(i.email);}
  if(key==='review' && plan.sections.review) {const r=plan.sections.review;write(r.summary);r.risks.forEach(v=>write(`Risk: ${v}`));r.recommendations.forEach(v=>write(`Recommendation: ${v}`));}
 }
 write('AI-generated estimates. Confirm all prices, availability, and event details before booking.',9);
 const blob=doc.output('blob'); const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`PlanPal-${plan.input.type.replaceAll(' ','-')}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
