import db from './db.js';
if(process.env.NODE_ENV==='production'||process.env.ALLOW_DESTRUCTIVE_SEED!=='true'){
 console.error('Refusing to modify database. Set ALLOW_DESTRUCTIVE_SEED=true for an intentional local demo seed/reset; never use this in production.');
 process.exit(1);
}
const empty=process.argv.includes('--empty');
const rows=[
 ['Avery Johnson','avery@example.com','+1 555 010 0101','Northstar Studio','Residential design consultation','Looking for a complete redesign of a two-bedroom apartment.','NEW'],
 ['Jordan Lee','jordan@example.com','+1 555 010 0102','Juniper Co.','Office interior refresh','We would like to refresh our office reception and collaborative spaces.','CONTACTED'],
 ['Taylor Morgan','taylor@example.com','+1 555 010 0103','Individual enquiry','Kitchen renovation','Interested in a modern kitchen renovation and would like to discuss options.','QUALIFIED'],
 ['Casey Rivera','casey@example.com','+1 555 010 0104','Rivera Homes','Living room styling','Need help selecting furniture, lighting and colors for a new home.','NEW'],
 ['Riley Chen','riley@example.com','+1 555 010 0105','Chen Properties','Property staging enquiry','We need staging support for a residential property before listing.','CONTACTED'],
 ['Morgan Patel','morgan@example.com','+1 555 010 0106','Patel & Partners','Commercial space planning','Exploring space planning and interior design for a small commercial unit.','QUALIFIED'],
 ['Sam Wilson','sam@example.com','+1 555 010 0107','Individual enquiry','Bedroom redesign','Would like a calm, functional redesign for a primary bedroom.','NEW'],
 ['Jamie Brooks','jamie@example.com','+1 555 010 0108','Brooks Collective','Retail showroom design','Planning a small retail showroom and need layout and lighting recommendations.','CONTACTED'],
 ['Alex Kim','alex@example.com','+1 555 010 0109','Kim & Co.','Workspace consultation','We are evaluating a hybrid workspace for a growing team of twelve.','NEW'],
 ['Priya Shah','priya@example.com','+1 555 010 0110','Shah Residence','Full home design','Interested in a complete home design package and an initial consultation.','QUALIFIED']
];
const seed=db.transaction(()=>{
 db.prepare('DELETE FROM leads').run();
 if(empty)return 0;
 const insert=db.prepare('INSERT INTO leads(name,email,phone,company,subject,message,stage) VALUES(?,?,?,?,?,?,?)');
 const activity=db.prepare('INSERT INTO lead_activities(lead_id,actor,action,details) VALUES(?,?,?,?)');
 for(const row of rows){const result=insert.run(...row);activity.run(result.lastInsertRowid,'Customer','ENQUIRY_RECEIVED','Customer submitted a new enquiry');}
 return rows.length;
});
const count=seed();
console.log(empty?'Demo enquiries cleared.':`Inserted ${count} fictional sample enquiries with activity history.`);
