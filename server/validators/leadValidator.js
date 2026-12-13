import {z} from 'zod';
export const STAGES=['NEW','CONTACTED','QUALIFIED'];
export const leadSchema=z.object({
 name:z.string().trim().min(2,'Name must be at least 2 characters').max(80,'Name is too long'),
 email:z.string().trim().email('Enter a valid email address').max(120),
 phone:z.string().trim().regex(/^[0-9+\-\s()]{7,18}$/,'Enter a valid phone number').refine(v=>v.replace(/\D/g,'').length>=7,'Enter a valid phone number').optional().or(z.literal('')),
 company:z.string().trim().max(80,'Company name is too long').optional().or(z.literal('')),
 subject:z.string().trim().min(3,'Subject must be at least 3 characters').max(120),
 message:z.string().trim().min(10,'Message must be at least 10 characters').max(1000)
});
export const stageSchema=z.object({stage:z.enum(STAGES)});
export const errorsFrom=e=>Object.fromEntries(e.issues.map(i=>[i.path[0]||'form',i.message]).filter(([k],i,a)=>a.findIndex(x=>x[0]===k)===i));
