import { useEffect, useState } from 'react'
import { FormStoreProvider, useFormStore } from './form/store'
import { computeFlags, firstIncompleteFormStep, formatTime, hasStarted } from './form/logic'
import { projects } from './form/mockData'
import { reportStepTitles } from './form/schema'
import { ActionButton, BottomActionBar, NavButton, OptionList, PrimaryActionBar, TextField } from './ui/components'
import ReportSteps from './steps/ReportSteps'
import Submitted from './steps/Submitted'
import UpdateFlow from './steps/UpdateFlow'
import ReportsList from './steps/ReportsList'
import ReportView from './steps/ReportView'
import { longDate } from './steps/dates'
import { count } from './steps/plural'
import './App.css'
type Route='home'|'reports'|'profile'|'signup'|'step'|'submitted'|'update'|'past'
// @screen App shell: bottom navigation, resume, scenario links | Shell | DD-20, DD-22, DD-23
function Shell(){const s=useFormStore();const[r,setR]=useState<Route>(s.profile.signedUp?(s.resume?'step':s.update?'update':'home'):'signup');const[p,setP]=useState(0);const[pastId,setPastId]=useState<string|null>(null);const[flash,setFlash]=useState<string|null>(null);useEffect(()=>{if(!flash)return;const t=window.setTimeout(()=>setFlash(null),4000);return()=>window.clearTimeout(t)},[flash]);const go=(x:Route)=>{if(x==='step'&&!s.resume)s.setResume({screen:'step',step:firstIncompleteFormStep(s.today)});history.pushState({r:x},'');setR(x)};useEffect(()=>{const q=new URLSearchParams(location.search).get('scenario');if(q&&['fresh','in-progress','submitted','observer','first-run'].includes(q)){s.loadScenario(q as 'fresh');{const u=new URL(location.href);u.searchParams.delete('scenario');history.replaceState({},'',u)}}},[s]);useEffect(()=>{document.querySelector<HTMLElement>('[data-screen-heading]')?.focus()},[r,p]);if(!s.profile.signedUp||r==='signup')return <Signup p={p} setP={setP} done={()=>{s.setProfile(x=>({...x,signedUp:true}));go('home')}}/>;return <div className="final-shell ui"><div className="final-screen">{r==='home'?<Home go={go}/>:r==='step'?<ReportSteps onExit={()=>go('home')} onSubmitted={()=>go('submitted')}/>:r==='submitted'?<Submitted notice={flash} onUpdate={()=>go('update')}/>:r==='update'?<UpdateFlow onExit={()=>go(s.today.status==='draft'?'home':'submitted')} onSaved={t=>{setFlash(t);go('submitted')}}/>:r==='reports'?<ReportsList onOpenToday={()=>go('submitted')} onOpenPast={id=>{setPastId(id);go('past')}}/>:r==='past'&&s.history.find(x=>x.id===pastId)?<ReportView report={s.history.find(x=>x.id===pastId)!} readOnly title={longDate(s.history.find(x=>x.id===pastId)!.date)} onBack={()=>go('reports')}/>:r==='profile'?<Profile/>:<main className="final-content"><h1 data-screen-heading tabIndex={-1}>Today’s report</h1><p>This screen is prepared for the next build volume.</p></main>}</div><nav className="final-nav" aria-label="Primary navigation">{(['home','reports','profile']as Route[]).map(x=><NavButton key={x} current={r===x||(x==='reports'&&r==='past')} onClick={()=>go(x)}>{x[0].toUpperCase()+x.slice(1)}</NavButton>)}</nav></div>}
// @screen Home (greeting, emergency contact, today's status, primary action in the thumb zone) | Home | DD-05, DD-17, DD-20, DD-23
function Home({go}:{go:(x:Route)=>void}){
  const{profile,today,resume}=useFormStore()
  const at=resume?.step??firstIncompleteFormStep(today)
  const started=today.status!=='draft'||hasStarted(today)
  const label=today.status!=='draft'?"View today's report":hasStarted(today)?`Continue report: Step ${at+1} of 6, ${reportStepTitles[at]}`:"Start today's report"
  // The primary action sits in a bar above the bottom navigation (thumb zone), outside the scrolling content, so nothing scrolls under it.
  return <main className="home ui"><div className="home-scroll"><header className="home-header"><p>{new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</p><h1 data-screen-heading tabIndex={-1}>Good morning, {profile.fullName.split(' ')[0]}</h1></header><p className="ui-help">This demo doesn't send reports.</p>
    <section className="final-card"><h2>Site emergency contact</h2><a className="ui-button" href="tel:+15715550142">{projects[0].emergencyContact}</a></section>
    {started&&<section className="final-card"><h2>Today</h2><p>Last updated: {today.versions.length?formatTime(today.versions.at(-1)!.timestamp):'Not submitted yet'}</p><p>{count(today.hazards.length,'hazard')} · {count(computeFlags(today).length,'flag')} · {count(today.pendingTasks.length,'pending task')}</p></section>}
  </div><PrimaryActionBar label={label} onClick={()=>go(today.status==='draft'?'step':'submitted')}/></main>
}
// @screen Sign-up (3 pages, with Skip) | Sign-up | DD-03, DD-05, DD-22
function Signup({p,setP,done}:{p:number;setP:(n:number)=>void;done:()=>void}){const{profile,setProfile}=useFormStore();return <main className="final-signup ui"><p>You'll only enter this once. Daily reports use it automatically.</p><h1 data-screen-heading tabIndex={-1}>{p===0?'You':p===1?'Your role and trade':'Your sites'}</h1>{p===0&&<><TextField label="Full name" value={profile.fullName} onChange={fullName=>setProfile({...profile,fullName})}/><TextField label="Company" value={profile.company} onChange={company=>setProfile({...profile,company})}/><TextField label="Email" value={profile.email} onChange={email=>setProfile({...profile,email})}/><ActionButton onClick={done}>Skip, use demo profile</ActionButton></>}{p===1&&<OptionList options={['Field worker','Lead','Observer']} value={profile.role} onChange={role=>setProfile({...profile,role:role as typeof profile.role})}/>} {p===2&&<OptionList options={['Data Center Site A','Data Center Site B']} value={profile.defaultSites[0]} onChange={site=>setProfile({...profile,defaultSites:[site]})}/>}<BottomActionBar back="Back" label={p===2?'Finish':'Continue'} onBack={()=>setP(Math.max(0,p-1))} onNext={()=>p===2?done():setP(p+1)}/></main>}
// @screen Profile | Profile | DD-03, DD-20
function Profile(){const{profile,setProfile,resetDemo}=useFormStore();return <main className="final-content"><h1 data-screen-heading tabIndex={-1}>Profile</h1><div className="final-stack"><TextField label="Full name" value={profile.fullName} onChange={fullName=>setProfile({...profile,fullName})}/><TextField label="Company" value={profile.company} onChange={company=>setProfile({...profile,company})}/><TextField label="Email" value={profile.email} onChange={email=>setProfile({...profile,email})}/><ActionButton onClick={resetDemo}>Reset demo</ActionButton></div></main>}
export default function App(){return <FormStoreProvider><Shell/></FormStoreProvider>}
