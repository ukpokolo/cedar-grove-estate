import { ArrowUpRight, Clock3, KeyRound, Trees } from 'lucide-react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { configured } from '@/lib/db';
import { setupStatus } from '@/lib/schema';
import { SignIn, Setup } from '../forms';

export const dynamic='force-dynamic';

export default async function SignInPage(){
  let ready=false;
  let available=configured();
  if(available){
    try{ ready=await setupStatus(); }
    catch{ available=false; }
  }
  if(ready && await currentUser())redirect('/dashboard');
  return <main className="welcome">
    <section className="welcome-art">
      <Link className="brand" href="/"><div className="brand-icon"><Trees size={23}/></div><div>Cedar Grove<span>ESTATE ACCESS</span></div></Link>
      <div className="rings" aria-hidden="true"/>
      <div className="welcome-copy"><span className="kicker"><i/> VISITOR ACCESS</span><h1>Welcome to<br/>Cedar Grove.</h1><p>Issue visitor passes, verify arrivals, and keep a record of estate entry.</p></div>
      <div className="policy"><Clock3 size={17}/> A valid code is required at every entry, 24 hours a day.</div>
    </section>
    <section className="welcome-panel"><div className="welcome-form">
      <span className="tile"><KeyRound size={22}/></span>
      {ready?<><h2>Sign in</h2><p>Use the account assigned by your estate office.</p><SignIn/></>:
      available && process.env.ESTATE_SETUP_KEY?<><h2>Set up the estate</h2><p>Create the first estate admin with the setup key from your Vercel project settings.</p><Setup/></>:
      <><h2>Estate setup pending</h2><p>The estate office needs to connect the database and configure the initial setup key before accounts can sign in.</p></>}
      <div className="help"><ArrowUpRight size={15}/> Need an account? Contact the estate office.</div>
      <div className="help"><ArrowUpRight size={15}/> <Link href="/demo">Or try the demo with sample data</Link></div>
    </div></section>
  </main>;
}
