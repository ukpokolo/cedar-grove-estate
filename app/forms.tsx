'use client';

import {useActionState,useState} from 'react';
import {useRouter} from 'next/navigation';
import { ArrowRight, Check, Clipboard, KeyRound, Plus, Share2, ShieldCheck } from 'lucide-react';
import {checkCode,createPass,recordEntry,revokePass,setup,createAccount,manageAccount,changePassword,type Result} from './actions';
import type {Account,Entry,Pass} from '@/lib/data';
import {estateName,roles,roleLabel,validHours,visitPurposes,type Role} from '@/lib/roles';

function Feedback({result}:{result:Result}){
  return result.message?<div className={result.ok?'message good':'message error'} role="status">{result.message}{result.temporaryPassword&&<><br/><code>{result.temporaryPassword}</code></>}</div>:null;
}

export function SignIn(){
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  return <form onSubmit={async e=>{
    e.preventDefault();setBusy(true);setMessage('');
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    try{
      const response=await fetch('/api/auth/sign-in/email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)});
      if(!response.ok){setMessage(response.status===429?'Too many attempts. Wait and try again.':'Sign-in failed. Check your details or contact the estate office.');return}
      router.push('/dashboard');router.refresh();
    }catch{setMessage('Could not reach the estate portal. Try again.')}finally{setBusy(false)}
  }}>
    <label>Email<input name="email" type="email" autoComplete="username" required placeholder="you@example.com"/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
    <button className="primary full" disabled={busy}>Sign in <ArrowRight size={17}/></button>
    <Feedback result={{message}}/>
  </form>;
}

export function SignOut(){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  return <><button className="quiet" disabled={busy} onClick={async()=>{
    setBusy(true);
    try{
      const response=await fetch('/api/auth/sign-out',{method:'POST'});
      if(!response.ok)throw Error();
      window.location.assign('/sign-in');
    }catch{setMessage('Sign-out failed. Try again.');setBusy(false)}
  }}>Sign out</button>{message&&<span role="status">{message}</span>}</>;
}

export function Setup(){
  const [result,action,busy]=useActionState(setup,{});
  return <form action={action}>
    <label>Setup key<input type="password" name="key" required maxLength={256} autoComplete="off"/></label>
    <label>Full name<input name="name" required maxLength={80}/></label>
    <label>Email<input type="email" name="email" required autoComplete="username"/></label>
    <label>Password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password"/></label>
    <button className="primary full" disabled={busy}>Create admin <ArrowRight size={17}/></button><Feedback result={result}/>
  </form>;
}

export function PasswordForm(){
  const [result,action,busy]=useActionState(changePassword,{});
  return <form action={action}>
    <label>Current password<input name="currentPassword" type="password" required autoComplete="current-password"/></label>
    <label>New password<input name="newPassword" type="password" minLength={12} maxLength={128} required autoComplete="new-password"/></label>
    <button className="primary" disabled={busy}>Update password</button><Feedback result={result}/>
  </form>;
}

export function CreatePass({role,id}:{role:Role;id:string}){
  const [result,action,busy]=useActionState(createPass,{});
  return <section className="card form-card"><h2><span className="tile"><Plus size={20}/></span> Create a pass</h2><p>Give a visitor an entry code with a fixed expiration.</p>
    <form action={action}>
      <input type="hidden" name="id" value={result.nextId??id}/>
      <label>Visitor name<input name="visitor" required minLength={2} maxLength={80} placeholder="e.g. Alex Morgan"/></label>
      <div className="fields"><label>Visit purpose<select name="purpose" defaultValue={role==='hotel'?'Hotel guest':'Personal visit'}>
        {visitPurposes.filter(p=>role==='hotel' || p!=='Hotel guest').map(p=><option key={p}>{p}</option>)}
      </select></label>
      <label>Valid for<select name="hours" defaultValue="24">{validHours.map(h=><option key={h} value={h}>{h===168?'7 days':h===1?'1 hour':h+' hours'}</option>)}</select></label></div>
      <button className="primary full" disabled={busy}><Plus size={16}/>Generate pass</button><Feedback result={result}/>
    </form>
  </section>;
}

function date(value:Date){
  return new Intl.DateTimeFormat('en',{dateStyle:'medium',timeStyle:'short',timeZone:'Etc/UTC'}).format(new Date(value))+' UTC';
}

export function Ticket({pass}:{pass?:Pass}){
  const [notice,setNotice]=useState('');
  const text=pass?`${estateName}\nVisitor: ${pass.visitor}\nEntry code: ${pass.code}\nExpires: ${date(pass.expires_at)}`:'';
  async function copy(value:string, success:string){
    try{await navigator.clipboard.writeText(value);setNotice(success)}catch{setNotice('Select and copy the code above.')}
  }
  return <section className="card ticket">
    <div className="ticket-top"><span className="kicker"><KeyRound size={15}/> VISITOR PASS</span>{pass&&<span className={'badge '+pass.status.toLowerCase()}>{pass.status}</span>}</div>
    <h2>{pass?.visitor||'Your first pass'}</h2>
    <span className="kicker">ENTRY CODE</span><strong className="pass-code">{pass?pass.code.slice(0,3)+' '+pass.code.slice(3):'··· ···'}</strong>
    <p>{pass?'Expires '+date(pass.expires_at):'Generate a pass to get an entry code.'}</p>
    <div className="ticket-buttons">
      <button className="primary" disabled={pass?.status!=='Active'} onClick={async()=>{
        if(navigator.share){try{await navigator.share({text});return}catch(error){if(error instanceof Error&&error.name==='AbortError')return}}
        await copy(text,'Pass message copied.');
      }}><Share2 size={16}/> Share pass</button>
      <button className="outline" disabled={pass?.status!=='Active'} onClick={()=>copy(pass?.code||'','Code copied.')}><Clipboard size={16}/> Copy code</button>
      {notice&&<span role="status">{notice}</span>}
    </div>
  </section>;
}

function Revoke({id}:{id:string}){
  const [result,action,busy]=useActionState(revokePass,{});
  return <form action={action}><input type="hidden" name="id" value={id}/><button className="outline compact" disabled={busy}>Revoke</button><Feedback result={result}/></form>;
}

export function PassHistory({passes,admin}:{passes:Pass[];admin:boolean}){
  const [filter,setFilter]=useState('All statuses');
  const filtered=passes.filter(p=>filter==='All statuses'||p.status===filter);
  return <section className="card records">
    <div className="section-head"><div><span className="kicker"><i/> VISITOR RECORDS</span><h2>Pass history</h2></div>
      <select aria-label="Filter pass status" value={filter} onChange={e=>setFilter(e.target.value)}>{['All statuses','Active','Expired','Revoked','Paused'].map(s=><option key={s}>{s}</option>)}</select>
    </div>
    <div className="scroll"><table><thead><tr><th>Visitor</th><th>{admin?'Host':'Code'}</th><th>Expires</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>
      {filtered.map(p=><tr key={p.id}><td><strong>{p.visitor}</strong><small>{p.purpose}</small></td><td>{admin?p.host:<code>{p.code}</code>}</td><td>{date(p.expires_at)}</td>
        <td><span className={'badge '+p.status.toLowerCase()}>{p.status}</span></td><td>{(p.status==='Active'||p.status==='Paused')&&<Revoke id={p.id}/>}</td></tr>)}
      {filtered.length===0&&<tr><td colSpan={5}>No passes to show.</td></tr>}
    </tbody></table></div>
  </section>;
}

export function GateDesk(){
  const [result,action,busy]=useActionState(checkCode,{});
  return <section className="card form-card gate-card"><h2><span className="tile"><ShieldCheck size={20}/></span> Check an entry code</h2>
    <p>Confirm the visitor and host before recording entry.</p>
    <form action={action}><label>Six-digit entry code<input name="code" className="gate-code" inputMode="numeric" pattern="[0-9]{3} ?[0-9]{3}" maxLength={7} autoComplete="off" required placeholder="000 000"/></label>
    <button className="primary" disabled={busy}>Check code <ArrowRight size={16}/></button><Feedback result={result}/></form>
    {result.pass&&result.admissionId&&<Admission key={result.admissionId} checked={result}/>}
  </section>;
}

function Admission({checked}:{checked:Result}){
  const [result,action,busy]=useActionState(recordEntry,{});
  const pass=checked.pass;
  if(!pass)return null;
  return <div className="verified"><div className="verified-head"><Check size={18}/> Valid pass</div><strong>{pass.visitor}</strong><p>Hosted by {pass.host}</p>
    <form action={action}><input type="hidden" name="id" value={checked.admissionId}/><input type="hidden" name="code" value={checked.code}/>
    {!result.ok&&<button className="primary" disabled={busy}>Record admission</button>}<Feedback result={result}/></form></div>;
}

export function EntryHistory({entries}:{entries:Entry[]}){
  const router=useRouter();
  return <section className="card records"><div className="section-head"><div><span className="kicker"><i/> GATE ACTIVITY</span><h2>Entry log</h2></div><button className="outline" onClick={()=>router.refresh()}>Refresh</button></div>
  <div className="scroll"><table><thead><tr><th>Visitor</th><th>Host</th><th>Gate</th><th>Time</th><th>Result</th></tr></thead><tbody>
    {entries.map(e=><tr key={e.id}><td><strong>{e.visitor||'Unknown visitor'}</strong></td><td>{e.host||'—'}</td><td>{e.station}</td><td>{date(e.logged_at)}</td><td><span className={'badge '+e.outcome.toLowerCase()}>{e.outcome}</span></td></tr>)}
    {!entries.length&&<tr><td colSpan={5}>No gate activity recorded yet.</td></tr>}
  </tbody></table></div></section>;
}

export function CreateAccount(){
  const [result,action,busy]=useActionState(createAccount,{});
  return <section className="card form-card"><h2><span className="tile"><Plus size={20}/></span> Add an account</h2>
    <form action={action}><div className="fields"><label>Full name<input name="name" required minLength={2} maxLength={80}/></label>
      <label>Email<input name="email" type="email" required/></label></div>
      <div className="fields"><label>Role<select name="role">{roles.map(r=><option value={r} key={r}>{roleLabel[r]}</option>)}</select></label>
      <label>Unit, hotel, gate or office<input name="location" required minLength={2} maxLength={80}/></label></div>
      <button className="primary" disabled={busy}>Create account</button><Feedback result={result}/></form>
  </section>;
}

export function AccountList({accounts,self}:{accounts:Account[];self:string}){
  return <section className="card records"><div className="section-head"><div><span className="kicker"><i/> ESTATE OFFICE</span><h2>Accounts</h2></div></div>
  <div className="scroll"><table><thead><tr><th>Account</th><th>Role</th><th>Location</th><th>Status</th><th aria-label="Actions"/></tr></thead><tbody>
    {accounts.map(a=><tr key={a.id}><td><strong>{a.name}</strong><small>{a.email}</small></td><td>{roleLabel[a.role]}</td><td>{a.location||'—'}</td>
    <td><span className={'badge '+(a.banned?'paused':'active')}>{a.banned?'Paused':'Enabled'}</span></td><td>{a.id!==self&&<Manage account={a}/>}</td></tr>)}
  </tbody></table></div></section>;
}
function Manage({account}:{account:Account}){
  const [result,action,busy]=useActionState(manageAccount,{});
  return <form action={action}><input type="hidden" name="id" value={account.id}/>
    <div className="inline"><button className="outline compact" name="operation" value={account.banned?'restore':'pause'} disabled={busy}>{account.banned?'Restore':'Pause'}</button>
    <button className="outline compact" name="operation" value="reset" disabled={busy}>Reset password</button></div><Feedback result={result}/></form>;
}
