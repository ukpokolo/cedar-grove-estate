import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {Clock3,Trees} from 'lucide-react';
import {currentUser} from '@/lib/auth';
import {configured} from '@/lib/db';
import {accounts,entries,passes} from '@/lib/data';
import {roleLabel} from '@/lib/roles';
import {AccountList,CreateAccount,CreatePass,EntryHistory,GateDesk,PassHistory,PasswordForm,SignOut,Ticket} from '../forms';
import {setupStatus} from '@/lib/schema';

export const dynamic='force-dynamic';
const title={resident:'Visitor access',hotel:'Hotel guest access',gate:'Gate check-in',admin:'Estate overview'};

export default async function Dashboard(){
  if(!configured()||!await setupStatus())redirect('/sign-in');
  const user=await currentUser();
  if(!user)redirect('/sign-in');
  const host=user.role==='resident'||user.role==='hotel';
  const admin=user.role==='admin';
  const [visitorPasses,gateEntries,estateAccounts]=user.passwordPending?[[],[],[]]:await Promise.all([
    host||admin?passes(user):[],host?[]:entries(user),admin?accounts():[]
  ]);
  return <>
    <header className="topbar"><div className="wrap bar">
      <div className="brand"><div className="brand-icon"><Trees size={21}/></div><div>Cedar Grove<span>ESTATE ACCESS</span></div></div>
      <div className="identity"><div><strong>{user.name}</strong><small>{roleLabel[user.role]}</small></div><SignOut/></div>
    </div></header>
    <main className="wrap">
      <section className="intro"><div><span className="kicker"><i/> {roleLabel[user.role].toUpperCase()}</span><h1>{title[user.role]}</h1><p>{user.location||user.name}</p></div><div className="policy"><Clock3 size={16}/> Code required 24 hours a day</div></section>
      {user.passwordPending?<section className="card form-card gate-card"><h2>Set a new password</h2><p>Use your temporary password as the current password.</p><PasswordForm/></section>:<>
        {host&&<><div className="grid"><Ticket key={visitorPasses[0]?.id} pass={visitorPasses[0]}/><CreatePass role={user.role} id={randomUUID()}/></div><PassHistory passes={visitorPasses} admin={false}/></>}
        {user.role==='gate'&&<GateDesk/>}
        {admin&&<><CreateAccount/><AccountList accounts={estateAccounts} self={user.id}/><PassHistory passes={visitorPasses} admin/></>}
        {!host&&<EntryHistory entries={gateEntries}/>}
        <details className="card settings"><summary>Change password</summary><PasswordForm/></details>
      </>}
    </main>
  </>;
}
