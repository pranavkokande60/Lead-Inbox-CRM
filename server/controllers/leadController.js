import db from '../database/db.js';
import {hashPassword} from '../middleware/adminAuth.js';
import {leadSchema,stageSchema,errorsFrom,STAGES} from '../validators/leadValidator.js';
const parseId=value=>/^\d+$/.test(String(value))&&Number(value)>0?Number(value):null;
const canAccessLead=(id,admin)=>!!db.prepare("SELECT id FROM leads WHERE id=? AND (?='admin' OR assigned_to=?)").get(id,admin?.role||'agent',admin?.id||-1);
export function listLeads(req,res){
 const stage=req.query.stage; if(stage&&!STAGES.includes(stage))return res.status(400).json({errors:{stage:'Unknown stage'}});
 const q=String(req.query.q||'').trim().slice(0,120);
 let sql='SELECT l.*,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to',where=[],params=[];
 if(stage){where.push('stage = ?');params.push(stage)}
 if(q){where.push('(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ? OR company LIKE ?)');params.push(...Array(5).fill(`%${q}%`))}
 if(req.admin?.role!=='admin'){where.push('l.assigned_to = ?');params.push(req.admin.id||-1)}if(where.length)sql+=' WHERE '+where.join(' AND ');sql+=' ORDER BY l.id DESC';
 res.json(db.prepare(sql).all(...params));
}
export function getLead(req,res){const id=parseId(req.params.id);if(!id)return res.status(400).json({errors:{id:'Invalid lead id'}});const lead=db.prepare("SELECT l.*,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to WHERE l.id=? AND (?='admin' OR l.assigned_to=?)").get(id,req.admin?.role||'agent',req.admin?.id||-1);if(!lead)return res.status(404).json({message:'Lead not found'});res.json(lead)}
export function createLead(req,res){
 const parsed=leadSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({errors:errorsFrom(parsed.error)});
 const d=parsed.data;
 const create=db.transaction(()=>{
  const result=db.prepare('INSERT INTO leads(name,email,phone,company,subject,message) VALUES(?,?,?,?,?,?)').run(d.name,d.email,d.phone||null,d.company||null,d.subject,d.message);
  db.prepare('INSERT INTO lead_activities(lead_id,actor,action,details) VALUES(?,?,?,?)').run(result.lastInsertRowid,req.admin?.name||'Customer','ENQUIRY_RECEIVED',req.admin?'Enquiry added by staff':'Customer submitted a new enquiry');
  return db.prepare('SELECT * FROM leads WHERE id=?').get(result.lastInsertRowid);
 });
 res.status(201).json(create());
}
export function updateStage(req,res){const id=parseId(req.params.id);if(!id)return res.status(400).json({errors:{id:'Invalid lead id'}});const parsed=stageSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({errors:errorsFrom(parsed.error)});const before=db.prepare("SELECT stage,assigned_to FROM leads WHERE id=? AND (?='admin' OR assigned_to=?)").get(id,req.admin?.role||'agent',req.admin?.id||-1);if(!before)return res.status(404).json({message:'Lead not found'});const result=db.prepare("UPDATE leads SET stage=?,updated_at=datetime('now') WHERE id=?").run(parsed.data.stage,id);if(!result.changes)return res.status(404).json({message:'Lead not found'});if(before.stage!==parsed.data.stage)db.prepare('INSERT INTO lead_activities(lead_id,actor,action,details) VALUES(?,?,?,?)').run(id,req.admin?.name||'Admin','STAGE_CHANGED',`Stage changed from ${before.stage} to ${parsed.data.stage}`);res.json(db.prepare('SELECT l.*,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to WHERE l.id=?').get(id));}
export function deleteLead(req,res){const id=parseId(req.params.id);if(!id)return res.status(400).json({errors:{id:'Invalid lead id'}});const result=db.prepare('DELETE FROM leads WHERE id=?').run(id);if(!result.changes)return res.status(404).json({message:'Lead not found'});res.status(204).end();}
export function getStats(req,res){const rows=req.admin?.role==='admin'?db.prepare('SELECT stage,COUNT(*) AS count FROM leads GROUP BY stage').all():db.prepare('SELECT stage,COUNT(*) AS count FROM leads WHERE assigned_to=? GROUP BY stage').all(req.admin?.id||-1);const counts={NEW:0,CONTACTED:0,QUALIFIED:0};rows.forEach(r=>counts[r.stage]=r.count);res.json({total:Object.values(counts).reduce((a,b)=>a+b,0),...counts});}

export function listNotes(req,res){
 const id=parseId(req.params.id); if(!id)return res.status(400).json({message:'Invalid lead id'});
 if(!canAccessLead(id,req.admin))return res.status(404).json({message:'Lead not found'});
 res.json(db.prepare('SELECT id,lead_id,body,author,created_at FROM lead_notes WHERE lead_id=? ORDER BY id DESC').all(id));
}
export function createNote(req,res){
 const id=parseId(req.params.id); if(!id)return res.status(400).json({message:'Invalid lead id'});
 if(!canAccessLead(id,req.admin))return res.status(404).json({message:'Lead not found'});
 const body=String(req.body?.body||'').trim(); if(body.length<1||body.length>2000)return res.status(400).json({errors:{body:'Note must contain 1–2000 characters.'}});
 const result=db.prepare('INSERT INTO lead_notes(lead_id,body,author) VALUES(?,?,?)').run(id,body,req.admin?.username||'Admin');
 res.status(201).json(db.prepare('SELECT id,lead_id,body,author,created_at FROM lead_notes WHERE id=?').get(result.lastInsertRowid));
}

export function listTeam(_req,res){res.json(db.prepare('SELECT id,username,full_name,email,role,active,created_at FROM staff ORDER BY active DESC,full_name').all())}
export function createTeamMember(req,res){
 const {username,full_name,email,password,role='agent'}=req.body||{};
 if(!/^[a-zA-Z0-9._-]{3,32}$/.test(username||''))return res.status(400).json({message:'Username must be 3–32 characters (letters, numbers, dot, underscore or dash).'});
 if(typeof full_name!=='string'||full_name.trim().length<2||full_name.trim().length>80)return res.status(400).json({message:'Enter a full name between 2 and 80 characters.'});
 if(!/^\S+@\S+\.\S+$/.test(email||''))return res.status(400).json({message:'Enter a valid email address.'});
 if(typeof password!=='string'||password.length<10)return res.status(400).json({message:'Password must be at least 10 characters.'});
 if(!['admin','agent'].includes(role))return res.status(400).json({message:'Invalid role.'});
 try{const r=db.prepare('INSERT INTO staff(username,full_name,email,password_hash,role) VALUES(?,?,?,?,?)').run(username.trim(),full_name.trim(),email.trim().toLowerCase(),hashPassword(password),role);res.status(201).json(db.prepare('SELECT id,username,full_name,email,role,active,created_at FROM staff WHERE id=?').get(r.lastInsertRowid))}catch(e){if(String(e.message).includes('UNIQUE'))return res.status(409).json({message:'That username or email is already in use.'});throw e}
}
export function updateAssignment(req,res){const id=parseId(req.params.id);if(!id)return res.status(400).json({message:'Invalid lead id'});const assigned=req.body?.assigned_to===null||req.body?.assigned_to===''?null:Number(req.body?.assigned_to);if(assigned!==null&&(!Number.isInteger(assigned)||!db.prepare('SELECT id FROM staff WHERE id=? AND active=1').get(assigned)))return res.status(400).json({message:'Choose an active team member.'});const result=db.prepare("UPDATE leads SET assigned_to=?,updated_at=datetime('now') WHERE id=?").run(assigned,id);if(!result.changes)return res.status(404).json({message:'Lead not found'});const person=assigned?db.prepare('SELECT full_name FROM staff WHERE id=?').get(assigned)?.full_name:'Unassigned';db.prepare('INSERT INTO lead_activities(lead_id,actor,action,details) VALUES(?,?,?,?)').run(id,req.admin.name,'ASSIGNED',`Assigned to ${person}`);res.json(db.prepare('SELECT l.*,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to WHERE l.id=?').get(id))}
export function updateFollowUp(req,res){
 const id=parseId(req.params.id);if(!id)return res.status(400).json({message:'Invalid lead id'});
 if(!canAccessLead(id,req.admin))return res.status(404).json({message:'Lead not found'});
 const value=req.body?.follow_up_at;
 let normalized=null;
 if(value!==null&&value!==''){
  if(typeof value!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.\d{3}Z$/.test(value))return res.status(400).json({message:'Provide a valid ISO follow-up date and time.'});
  const d=new Date(value);
  if(Number.isNaN(d.getTime())||d.toISOString()!==value)return res.status(400).json({message:'Provide a real calendar date and time.'});
  normalized=d.toISOString();
 }
 const result=db.prepare("UPDATE leads SET follow_up_at=?,updated_at=datetime('now') WHERE id=?").run(normalized,id);
 if(!result.changes)return res.status(404).json({message:'Lead not found'});
 db.prepare('INSERT INTO lead_activities(lead_id,actor,action,details) VALUES(?,?,?,?)').run(id,req.admin.name,'FOLLOW_UP',normalized?`Follow-up scheduled for ${normalized}`:'Follow-up reminder cleared');
 res.json(db.prepare('SELECT l.*,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to WHERE l.id=?').get(id));
}
export function listActivities(req,res){const id=parseId(req.params.id);if(!id)return res.status(400).json({message:'Invalid lead id'});if(!canAccessLead(id,req.admin))return res.status(404).json({message:'Lead not found'});const activities=db.prepare('SELECT id,actor,action,details,created_at FROM lead_activities WHERE lead_id=? ORDER BY id DESC').all(id);const notes=db.prepare("SELECT id,author AS actor,'NOTE' AS action,body AS details,created_at FROM lead_notes WHERE lead_id=?").all(id);res.json([...activities,...notes].sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))))}

export function listReminders(req,res){const base="SELECT l.id,l.name,l.subject,l.stage,l.follow_up_at,s.full_name AS assignee_name FROM leads l LEFT JOIN staff s ON s.id=l.assigned_to WHERE l.follow_up_at IS NOT NULL";const sql=req.admin?.role==='admin'?base+" ORDER BY l.follow_up_at ASC":base+" AND l.assigned_to=? ORDER BY l.follow_up_at ASC";res.json(req.admin?.role==='admin'?db.prepare(sql).all():db.prepare(sql).all(req.admin?.id||-1))}

export function updateTeamMember(req,res){
 const id=parseId(req.params.id);if(!id)return res.status(400).json({message:'Invalid team member id.'});
 const active=req.body?.active;
 if(typeof active!=='boolean')return res.status(400).json({message:'Active must be true or false.'});
 const target=db.prepare('SELECT id,role,active FROM staff WHERE id=?').get(id);
 if(!target)return res.status(404).json({message:'Team member not found.'});
 if(id===req.admin.id&&!active)return res.status(400).json({message:'You cannot deactivate your own account.'});
 if(target.role==='admin'&&!active){
  const admins=db.prepare("SELECT COUNT(*) AS n FROM staff WHERE role='admin' AND active=1").get().n;
  if(admins<=1)return res.status(400).json({message:'At least one active administrator must remain.'});
 }
 db.prepare('UPDATE staff SET active=? WHERE id=?').run(active?1:0,id);
 res.json(db.prepare('SELECT id,username,full_name,email,role,active,created_at FROM staff WHERE id=?').get(id));
}
