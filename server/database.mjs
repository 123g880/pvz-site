import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync,chmodSync} from 'node:fs';
import {dirname} from 'node:path';

// Match the small D1 interface used by the application, backed by durable SQLite.
export function openDatabase(filename){
 mkdirSync(dirname(filename),{recursive:true});
 const sqlite=new DatabaseSync(filename);
 try{
  chmodSync(filename,0o600);
  sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
  sqlite.exec('CREATE TABLE IF NOT EXISTS pvz_migrations (name TEXT PRIMARY KEY NOT NULL)');
  const migration='0000_pvz_security.sql';
  if(!sqlite.prepare('SELECT name FROM pvz_migrations WHERE name=?').get(migration)){
   sqlite.exec('BEGIN IMMEDIATE');
   try{sqlite.exec(readFileSync(new URL('../drizzle/'+migration,import.meta.url),'utf8'));sqlite.prepare('INSERT INTO pvz_migrations(name) VALUES (?)').run(migration);sqlite.exec('COMMIT');}
   catch(error){sqlite.exec('ROLLBACK');throw error;}
  }
  const prepare=(sql,values=[])=>({
   bind(...next){return prepare(sql,next);},
   async first(){return sqlite.prepare(sql).get(...values)||null;},
   async all(){return {results:sqlite.prepare(sql).all(...values)};},
   async run(){return {meta:sqlite.prepare(sql).run(...values)};},
   execute(){return {results:sqlite.prepare(sql).all(...values)};}
  });
  return {prepare,async batch(statements){
   sqlite.exec('BEGIN IMMEDIATE');
   try{const results=statements.map(statement=>statement.execute());sqlite.exec('COMMIT');return results;}
   catch(error){sqlite.exec('ROLLBACK');throw error;}
  },close(){sqlite.close();}};
 }catch(error){sqlite.close();throw error;}
}
