import { randomInt } from 'node:crypto';
import type { PoolClient } from 'pg';
import { db, transaction } from './db';
import type { EstateUser } from './auth';
import type { Role } from './roles';

export type Pass = {
  id: string; code: string; visitor: string; purpose: string;
  expires_at: Date; issued_at: Date; status: 'Active' | 'Expired' | 'Revoked' | 'Paused'; host: string;
};
export type Entry = {
  id: string; visitor: string | null; host: string | null;
  station: string; outcome: 'Admitted' | 'Denied'; logged_at: Date;
};
export type Account = {
  id: string; name: string; location: string | null; email: string; role: Role; banned: boolean | null;
};
export class EstateError extends Error {}

export async function passes(user: EstateUser) {
  const {rows} = await db().query<Pass>(`
    SELECT p.id, CASE WHEN p.issuer=$1 THEN p.code ELSE '' END AS code,
           p.visitor,p.purpose,p.expires_at,p.issued_at,
           COALESCE(NULLIF(u.location,''),u.name) AS host,
           CASE WHEN p.revoked_at IS NOT NULL THEN 'Revoked'
                WHEN p.expires_at <= now() THEN 'Expired'
                WHEN u.banned THEN 'Paused' ELSE 'Active' END AS status
    FROM estate_passes p JOIN "user" u ON p.issuer=u.id
    WHERE p.issuer=$1 OR $2 ORDER BY p.issued_at DESC LIMIT 100
  `,[user.id,user.role==='admin']);
  return rows;
}

export async function entries(user: EstateUser) {
  const {rows} = await db().query<Entry>(`
    SELECT id,visitor,host,station,outcome,logged_at FROM estate_entries
    WHERE officer=$1 OR $2 ORDER BY logged_at DESC LIMIT 100
  `,[user.id,user.role==='admin']);
  return rows;
}

export async function accounts() {
  const {rows} = await db().query<Account>('SELECT id,name,location,email,role,banned FROM "user" ORDER BY name');
  return rows;
}

export async function issue(user: EstateUser, input: {visitor:string;purpose:string;hours:number;id:string}) {
  for (let attempt=0; attempt<12; attempt++) {
    const code = String(randomInt(1_000_000)).padStart(6,'0');
    const {rows} = await db().query<{id:string}>(`
      INSERT INTO estate_passes(id,code,issuer,visitor,purpose,expires_at)
      VALUES ($1,$2,$3,$4,$5,now() + make_interval(hours => $6))
      ON CONFLICT DO NOTHING RETURNING id
    `,[input.id,code,user.id,input.visitor,input.purpose,input.hours]);
    if (rows.length) return;
    const existing = await db().query('SELECT 1 FROM estate_passes WHERE id=$1 AND issuer=$2',[input.id,user.id]);
    if (existing.rowCount) return;
  }
  throw new EstateError('Could not allocate an entry code. Try again.');
}

export async function revoke(user: EstateUser, id: string) {
  const result = await db().query(`
    UPDATE estate_passes SET revoked_at=COALESCE(revoked_at,now())
    WHERE id=$1 AND (issuer=$2 OR $3)
  `,[id,user.id,user.role==='admin']);
  if (!result.rowCount) throw new EstateError('Pass unavailable.');
}

export type GatePass = {id:string;visitor:string;host:string;expires_at:Date};
async function gatePass(client: PoolClient, code: string) {
  const {rows} = await client.query<GatePass>(`
    SELECT p.id,p.visitor,COALESCE(NULLIF(u.location,''),u.name) AS host,p.expires_at
    FROM estate_passes p JOIN "user" u ON p.issuer=u.id
    WHERE p.code=$1 AND p.expires_at>clock_timestamp() AND p.revoked_at IS NULL
      AND u.banned IS NOT TRUE FOR SHARE OF p,u
  `,[code]);
  return rows[0];
}

export async function gate(user: EstateUser, code: string, admissionId?: string) {
  return transaction(async client => {
    const {rows: [limit]} = await client.query<{attempts:number}>(`
      INSERT INTO estate_gate_limits VALUES ($1,1,now()+interval '1 minute')
      ON CONFLICT (officer) DO UPDATE SET
        attempts=CASE WHEN estate_gate_limits.reset_at<=now() THEN 1 ELSE estate_gate_limits.attempts+1 END,
        reset_at=CASE WHEN estate_gate_limits.reset_at<=now() THEN now()+interval '1 minute' ELSE estate_gate_limits.reset_at END
      RETURNING attempts
    `,[user.id]);
    if (limit.attempts>40) throw new EstateError('Too many checks. Wait a minute and try again.');
    const station=user.location||user.name;
    if (admissionId) {
      const existing=await client.query<{outcome:Entry['outcome']}>(`
        SELECT e.outcome FROM estate_entries e JOIN estate_passes p ON e.pass_id=p.id
        WHERE e.id=$1 AND e.officer=$2 AND p.code=$3
      `,[admissionId,user.id,code]);
      if (existing.rows[0]?.outcome==='Admitted') return { admitted:true };
    }
    const pass = await gatePass(client,code);
    if (!pass) {
      await client.query('INSERT INTO estate_entries(station,officer,outcome) VALUES ($1,$2,\'Denied\')',[station,user.id]);
      return {};
    }
    if (!admissionId) return {pass};
    await client.query(`
      INSERT INTO estate_entries(id,pass_id,visitor,host,station,officer,outcome)
      VALUES ($1,$2,$3,$4,$5,$6,'Admitted')
    `,[admissionId,pass.id,pass.visitor,pass.host,station,user.id]);
    return {admitted:true};
  });
}
