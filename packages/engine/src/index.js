import { DatabaseSync } from 'node:sqlite';
import { createEngineCore } from './core.js';

function isOwnerAlive(pid) {
  try { process.kill(pid, 0); } catch (error) { if (error.code === 'ESRCH') return false; }
  return true;
}

/** Local, single-host durable engine. */
export function createEngine({ dbPath, ...options }) {
  if (!dbPath) throw new Error('dbPath is required');
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
    return createEngineCore({ ...options, db, ownerPid:process.pid, isOwnerAlive });
  } catch (error) {
    db.close();
    throw error;
  }
}
