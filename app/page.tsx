import Link from 'next/link';
import { ArrowDown, ArrowRight, Clock3, KeyRound, ListChecks, ShieldCheck, Trees } from 'lucide-react';
import './landing.css';

const steps = [
  { title: 'Issue a pass', icon: KeyRound, text: 'Residents and hotel managers create a temporary code and share it with their guest.' },
  { title: 'Check at the gate', icon: ShieldCheck, text: 'Gate staff verify the code, confirm the guest and host, then record admission.' },
  { title: 'Review entry', icon: ListChecks, text: 'Estate admins manage accounts and review admissions and denied attempts.' }
];

export default function LandingPage() {
  return <div className="landing">
    <header className="landing-header landing-wrap">
      <Link href="/" className="brand"><span className="brand-icon"><Trees size={23}/></span><span className="wordmark">Cedar Grove<small>ESTATE ACCESS</small></span></Link>
      <nav aria-label="Main navigation">
        <a className="how-link" href="#how-it-works">How it works</a>
        <Link className="landing-link header-sign-in" href="/sign-in">Sign in <ArrowRight size={16}/></Link>
      </nav>
    </header>
    <main>
      <section className="landing-wrap hero">
        <div className="hero-copy">
          <span className="overline"><span/> VISITOR ACCESS</span>
          <h1>A simpler way<br className="hero-break"/> to welcome <em>guests.</em></h1>
          <p>Share an expiring pass before your guest arrives. Gate staff can verify it and record entry in one place.</p>
          <div className="hero-actions">
            <Link className="landing-link solid" href="/demo">Try the demo <ArrowRight size={17}/></Link>
            <Link className="landing-link tour-link" href="/sign-in">Sign in <ArrowRight size={15}/></Link>
            <a className="landing-link tour-link" href="#how-it-works">See how it works <ArrowDown size={15}/></a>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <GateIllustration/>
          <div className="example-pass">
            <div className="example-top"><span><KeyRound size={13}/> VISITOR PASS</span><span className="example-label">SAMPLE</span></div>
            <strong>482 710</strong>
            <div className="example-bottom"><Clock3 size={13}/> Valid for 24 hours</div>
          </div>
          <div className="example-entry"><span><ShieldCheck size={20}/></span><div><strong>Pass verified</strong><small>Guest ready for check-in</small></div></div>
        </div>
      </section>
      <section className="landing-guide" id="how-it-works">
        <div className="landing-wrap">
          <div className="guide-heading">
            <div><span className="overline"><span/> HOW IT WORKS</span><h2>From invite to entry.</h2></div>
            <p><Clock3 size={17}/> A valid code is required at every entry, 24 hours a day.</p>
          </div>
          <div className="landing-steps">
            {steps.map(({title, icon: Icon, text}) => <article key={title}><span className="step-icon"><Icon size={24}/></span><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </div>
      </section>
    </main>
    <footer className="landing-footer landing-wrap"><span><Trees size={17}/> Cedar Grove Estate</span><Link href="/sign-in">Estate portal <ArrowRight size={15}/></Link></footer>
  </div>;
}

function GateIllustration() {
  return <svg className="gate-scene" viewBox="0 0 625 483" aria-hidden="true">
    <defs>
      <radialGradient id="scene-glow"><stop stopColor="#658c65" stopOpacity=".3"/><stop offset="1" stopColor="#658c65" stopOpacity="0"/></radialGradient>
      <linearGradient id="scene-fade" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#b0ca96" stopOpacity=".9"/><stop offset="1" stopColor="#597d61" stopOpacity=".3"/></linearGradient>
      <linearGradient id="tree-shade" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#81a56d" stopOpacity=".75"/><stop offset="1" stopColor="#385745" stopOpacity=".45"/></linearGradient>
      <linearGradient id="gate-wall" x2="1" y2="1"><stop stopColor="#53735a"/><stop offset="1" stopColor="#243f33"/></linearGradient>
      <pattern id="scene-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0v27" fill="none" stroke="#a9be94" strokeOpacity=".15"/></pattern>
      <mask id="grid-mask"><ellipse cx="305" cy="235" rx="302" ry="222" fill="url(#mask-glow)"/></mask>
      <radialGradient id="mask-glow"><stop offset=".54" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
      <path id="pine" d="M0 0-14 30h8l-15 26h12l-18 29h24v15h6V85h24L9 56h12L6 30h8Z"/>
      <path id="entry-path" d="M99 414C180 428 345 432 437 394c39-16 87-33 64-65-22-30-129-44-142-26-5 7 30 26 74 11"/>
    </defs>
    <ellipse cx="306" cy="240" rx="302" ry="230" fill="url(#scene-glow)"/>
    <path d="M0 0h625v483H0z" fill="url(#scene-grid)" mask="url(#grid-mask)"/>
    <g className="scene-orbits" fill="none" stroke="#a3bc8d" opacity=".27">
      <ellipse cx="327" cy="269" rx="270" ry="170" transform="rotate(-12 327 269)"/>
      <ellipse cx="327" cy="269" rx="246" ry="148" transform="rotate(-12 327 269)" strokeDasharray="2 7"/>
      <ellipse cx="327" cy="269" rx="225" ry="127" transform="rotate(-12 327 269)"/>
    </g>
    <g fill="url(#tree-shade)">
      <use href="#pine" transform="translate(151 179) scale(1.12)"/>
      <use href="#pine" transform="translate(190 151) scale(1.3)" opacity=".76"/>
      <use href="#pine" transform="translate(220 188) scale(.86)" opacity=".68"/>
      <use href="#pine" transform="translate(457 134) scale(1.18)" opacity=".63"/>
      <use href="#pine" transform="translate(482 103) scale(1.52)"/>
      <use href="#pine" transform="translate(522 137) scale(1.22)" opacity=".78"/>
      <use href="#pine" transform="translate(551 170) scale(.88)" opacity=".62"/>
    </g>
    <g className="gate-building" stroke="url(#scene-fade)" strokeLinejoin="round">
      <path d="m98 335 233-83 198 37-228 95Z" fill="#284236" fillOpacity=".74"/>
      <path d="m98 335 203 49 228-95M301 384v8l228-96M98 335v8l203 49" fill="none"/>
      <path d="M181 307v-73l64-42 78 15v64l-73 30Z" fill="url(#gate-wall)"/>
      <path d="M181 234l69 16 73-43m-73 43v51" fill="none"/>
      <path d="m170 231 76-49 88 17v9l-82 52-82-20Z" fill="#405d47"/>
      <path d="m170 231 82 20 82-52m-82 52v9" fill="none"/>
      <path d="m198 248 40 10v26l-40-10Zm65 12 42-26v26l-42 23Z" fill="#142e27" stroke="#afc696" strokeOpacity=".55"/>
      <path d="m217 253 0 26m68-32v25" stroke="#97b488" opacity=".55"/>
      <path d="M318 279v-21l14-6 12 3v21l-14 6Z" fill="#678468"/>
      <path d="M449 270v-39l15-7 11 3v39l-14 7Z" fill="#54755b"/>
      <path d="m449 231 12 3 14-7m-14 7v39m-143-15 12 3 14-6m-14 6v21" fill="none"/>
    </g>
    <g className="barrier" fill="none" strokeLinecap="round">
      <path d="m332 260 109-38" stroke="#a5ba83" strokeWidth="6"/>
      <path d="m349 254 81-28" stroke="#dbe8a8" strokeWidth="4" strokeDasharray="12 12"/>
    </g>
    <use href="#entry-path" className="route-base" fill="none" stroke="#99b586" strokeOpacity=".53" strokeDasharray="4 8" strokeWidth="2"/>
    <use href="#entry-path" className="route-trace" fill="none" stroke="#d5efa3" strokeWidth="2.4" strokeLinecap="round"/>
    <circle className="route-beacon" cx="433" cy="314" r="14" fill="none" stroke="#cae698" strokeWidth="1.6"/>
    <circle cx="433" cy="314" r="3.8" fill="#d8efa7"/>
  </svg>;
}
