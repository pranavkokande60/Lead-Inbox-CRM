import 'dotenv/config';
import Database from 'better-sqlite3';
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const dataDir=process.env.DATABASE_PATH?path.resolve(process.cwd(),path.dirname(process.env.DATABASE_PATH)):path.resolve(here,'../data');
fs.mkdirSync(dataDir,{recursive:true});
const dbFile=process.env.DATABASE_PATH?path.resolve(process.cwd(),process.env.DATABASE_PATH):path.join(dataDir,'leads.db');
const db=new Database(dbFile); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON');
// Create staff first because leads references it.
db.exec(`CREATE TABLE IF NOT EXISTS staff (id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT NOT NULL UNIQUE COLLATE NOCASE,full_name TEXT NOT NULL,email TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'agent' CHECK(role IN ('admin','agent')),active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
db.exec(fs.readFileSync(path.join(here,'schema.sql'),'utf8'));
const addColumn=(table,column,definition)=>{const cols=db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name);if(!cols.includes(column))db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)};
addColumn('leads','subject',"TEXT NOT NULL DEFAULT 'General enquiry'"); addColumn('leads','assigned_to','INTEGER REFERENCES staff(id) ON DELETE SET NULL'); addColumn('leads','follow_up_at','TEXT');
export default db;
