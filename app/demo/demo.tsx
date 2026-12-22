'use client';

// A walkthrough with sample data held in React state. It never calls the server
// actions or the database, so visitors can't read or change real records.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Clock3, Plus, ShieldCheck, Trees } from 'lucide-react';
import { EntryHistory, Ticket } from '../forms';
import type { Entry, Pass } from '@/lib/data';
import { roleLabel, roles, validHours, visitPurposes, type Role } from '@/lib/roles';

type Account = { id: string; name: string; email: string; role: Role; location: string; paused: boolean };
type Data = { passes: Pass[]; entries: Entry[]; accounts: Account[] };

const HOUR = 3_600_000;
const hosts: Partial<Record<Role, string>> = { resident: 'House 12, Palm Close', hotel: 'Cedar Court Hotel' };
const title: Record<Role, string> = {
  resident: 'Visitor access', hotel: 'Hotel guest access', gate: 'Gate check-in', admin: 'Estate overview'
};
const hint: Record<Role, string> = {
  resident: 'Create a pass, then switch to Gate staff and check its code.',
  hotel: 'Issue a guest pass, then switch to Gate staff and check its code.',
  gate: 'Try 482 710 for a valid pass, or any other number to see a refusal.',
  admin: 'Every pass, admission and refusal from the other roles shows up here.'
};

function sample(): Data {
  const now = Date.now();
  const at = (hours: number) => new Date(now + hours * HOUR);
  const pass = (id: string, code: string, visitor: string, purpose: string, host: string,
    issued: number, expires: number, status: Pass['status']): Pass =>
    ({ id, code, visitor, purpose, host, issued_at: at(issued), expires_at: at(expires), status });
  return {
    passes: [
      pass('p1', '482710', 'Tunde Bakare', 'Personal visit', hosts.resident!, -2, 22, 'Active'),
      pass('p2', '105394', 'Grace Danjuma', 'Hotel guest', hosts.hotel!, -5, 43, 'Active'),
      pass('p3', '660218', 'Femi Adeyemi', 'Delivery', hosts.resident!, -30, -6, 'Expired'),
      pass('p4', '917432', 'Kunle Ojo', 'Service', hosts.resident!, -50, 100, 'Revoked')
    ],
    entries: [
      { id: 'e1', visitor: 'Grace Danjuma', host: hosts.hotel!, station: 'Main gate', outcome: 'Admitted', logged_at: at(-3) },
      { id: 'e2', visitor: null, host: null, station: 'Main gate', outcome: 'Denied', logged_at: at(-4) },
      { id: 'e3', visitor: 'Femi Adeyemi', host: hosts.resident!, station: 'Main gate', outcome: 'Admitted', logged_at: at(-28) }
    ],
    accounts: [
      { id: 'a1', name: 'Ada Obi', email: 'ada@example.com', role: 'resident', location: hosts.resident!, paused: false },
      { id: 'a2', name: 'Musa Bello', email: 'musa@example.com', role: 'hotel', location: hosts.hotel!, paused: false },
      { id: 'a3', name: 'Ngozi Eze', email: 'ngozi@example.com', role: 'gate', location: 'Main gate', paused: false },
      { id: 'a4', name: 'Sam Okon', email: 'sam@example.com', role: 'admin', location: 'Estate office', paused: false }
    ]
  };
}

function when(value: Date) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Etc/UTC' }).format(value) + ' UTC';
}

export function Demo() {
  const [data, setData] = useState<Data | null>(null);
  const [role, setRole] = useState<Role>('resident');
  // Built after mount so server and browser never disagree about the time.
  useEffect(() => setData(sample()), []);

  const person = data?.accounts.find(a => a.role === role);
  const host = hosts[role];

  return <>
    <header className="topbar"><div className="wrap bar">
      <Link href="/" className="brand demo-brand"><div className="brand-icon"><Trees size={21}/></div><div>Cedar Grove<span>ESTATE ACCESS</span></div></Link>
      <div className="identity"><div><strong>{person?.name}</strong><small>{roleLabel[role]}</small></div><Link href="/" className="demo-exit">Exit demo</Link></div>
    </div></header>
    <div className="demo-note"><div className="wrap">Demo mode. Sample data in this tab only. Reload to start again.</div></div>
    <main className="wrap">
      <div className="demo-roles" role="group" aria-label="View the demo as">
        <span>View as</span>
        {roles.map(r => <button key={r} className={r === role ? 'primary' : 'outline'} aria-pressed={r === role} onClick={() => setRole(r)}>{roleLabel[r]}</button>)}
      </div>
      <section className="intro">
        <div><span className="kicker"><i/> {roleLabel[role].toUpperCase()}</span><h1>{title[role]}</h1><p>{hint[role]}</p></div>
        <div className="policy"><Clock3 size={16}/> Code required 24 hours a day</div>
      </section>
      {data && <div key={role} className="demo-body">
        {host && <Host role={role} host={host} data={data} setData={setData}/>}
        {role === 'gate' && <><Gate data={data} setData={setData}/><EntryHistory entries={data.entries}/></>}
        {role === 'admin' && <><Accounts data={data} setData={setData}/><Passes passes={data.passes} admin data={data} setData={setData}/><EntryHistory entries={data.entries}/></>}
      </div>}
    </main>
  </>;
}

type Update = { data: Data; setData: (data: Data) => void };

function Host({ role, host, data, setData }: Update & { role: Role; host: string }) {
  const mine = data.passes.filter(p => p.host === host);
  return <>
    <div className="grid">
      <Ticket key={mine[0]?.id} pass={mine[0]}/>
      <section className="card form-card"><h2><span className="tile"><Plus size={20}/></span> Create a pass</h2><p>Give a visitor an entry code with a fixed expiration.</p>
        <form onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const fields = new FormData(form);
          const visitor = String(fields.get('visitor')).trim();
          if (visitor.length < 2) return;
          let code = '';
          do code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
          while (data.passes.some(p => p.code === code));
          setData({ ...data, passes: [{
            id: crypto.randomUUID(), code, visitor, purpose: String(fields.get('purpose')), host,
            issued_at: new Date(), expires_at: new Date(Date.now() + Number(fields.get('hours')) * HOUR), status: 'Active'
          }, ...data.passes] });
          form.reset();
        }}>
          <label>Visitor name<input name="visitor" required minLength={2} maxLength={80} placeholder="e.g. Alex Morgan"/></label>
          <div className="fields"><label>Visit purpose<select name="purpose" defaultValue={role === 'hotel' ? 'Hotel guest' : 'Personal visit'}>
            {visitPurposes.filter(p => role === 'hotel' || p !== 'Hotel guest').map(p => <option key={p}>{p}</option>)}
          </select></label>
          <label>Valid for<select name="hours" defaultValue="24">{validHours.map(h => <option key={h} value={h}>{h === 168 ? '7 days' : h === 1 ? '1 hour' : h + ' hours'}</option>)}</select></label></div>
          <button className="primary full"><Plus size={16}/>Generate pass</button>
        </form>
      </section>
    </div>
    <Passes passes={mine} data={data} setData={setData}/>
  </>;
}

function Passes({ passes, admin = false, data, setData }: Update & { passes: Pass[]; admin?: boolean }) {
  const revoke = (id: string) => setData({ ...data, passes: data.passes.map(p => p.id === id ? { ...p, status: 'Revoked' } : p) });
  return <section className="card records">
    <div className="section-head"><div><span className="kicker"><i/> VISITOR RECORDS</span><h2>Pass history</h2></div></div>
    <div className="scroll"><table><thead><tr><th>Visitor</th><th>{admin ? 'Host' : 'Code'}</th><th>Expires</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>
      {passes.map(p => <tr key={p.id}><td><strong>{p.visitor}</strong><small>{p.purpose}</small></td><td>{admin ? p.host : <code>{p.code}</code>}</td><td>{when(p.expires_at)}</td>
        <td><span className={'badge ' + p.status.toLowerCase()}>{p.status}</span></td>
        <td>{p.status === 'Active' && <button className="outline compact" onClick={() => revoke(p.id)}>Revoke</button>}</td></tr>)}
    </tbody></table></div>
  </section>;
}

function Gate({ data, setData }: Update) {
  const [found, setFound] = useState<Pass | null>(null);
  const [message, setMessage] = useState('');
  const log = (entry: Omit<Entry, 'id' | 'station' | 'logged_at'>) => setData({ ...data, entries: [
    { ...entry, id: crypto.randomUUID(), station: 'Main gate', logged_at: new Date() }, ...data.entries
  ] });

  return <section className="card form-card gate-card"><h2><span className="tile"><ShieldCheck size={20}/></span> Check an entry code</h2>
    <p>Confirm the visitor and host before recording entry.</p>
    <form onSubmit={e => {
      e.preventDefault();
      const code = String(new FormData(e.currentTarget).get('code')).replace(/\s/g, '');
      const pass = data.passes.find(p => p.code === code && p.status === 'Active' && p.expires_at.getTime() > Date.now());
      setFound(pass ?? null);
      setMessage(pass ? '' : 'Entry denied. Ask the visitor to get a valid code from their host.');
      if (!pass) log({ visitor: null, host: null, outcome: 'Denied' });
    }}>
      <label>Six-digit entry code<input name="code" className="gate-code" inputMode="numeric" pattern="[0-9]{3} ?[0-9]{3}" maxLength={7} autoComplete="off" required placeholder="000 000"/></label>
      <button className="primary">Check code <ArrowRight size={16}/></button>
    </form>
    {message && <div className="message error" role="status">{message}</div>}
    {found && <div className="verified"><div className="verified-head"><Check size={18}/> Valid pass</div><strong>{found.visitor}</strong><p>Hosted by {found.host}</p>
      <button className="primary" onClick={() => {
        log({ visitor: found.visitor, host: found.host, outcome: 'Admitted' });
        setFound(null);
        setMessage('');
      }}>Record admission</button></div>}
  </section>;
}

function Accounts({ data, setData }: Update) {
  // Pausing a host also suspends their passes, as in the real app.
  const toggle = (account: Account) => {
    const paused = !account.paused;
    setData({
      ...data,
      accounts: data.accounts.map(a => a.id === account.id ? { ...a, paused } : a),
      passes: data.passes.map(p => p.host === account.location && p.status === (paused ? 'Active' : 'Paused')
        ? { ...p, status: paused ? 'Paused' : 'Active' } : p)
    });
  };
  return <section className="card records"><div className="section-head"><div><span className="kicker"><i/> ESTATE OFFICE</span><h2>Accounts</h2></div></div>
    <div className="scroll"><table><thead><tr><th>Account</th><th>Role</th><th>Location</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>
      {data.accounts.map(a => <tr key={a.id}><td><strong>{a.name}</strong><small>{a.email}</small></td><td>{roleLabel[a.role]}</td><td>{a.location}</td>
        <td><span className={'badge ' + (a.paused ? 'paused' : 'active')}>{a.paused ? 'Paused' : 'Enabled'}</span></td>
        <td>{a.role !== 'admin' && <button className="outline compact" onClick={() => toggle(a)}>{a.paused ? 'Restore' : 'Pause'}</button>}</td></tr>)}
    </tbody></table></div>
  </section>;
}
