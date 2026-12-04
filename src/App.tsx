import { useEffect, useRef, useState } from 'react'
import { FormStoreProvider, useFormStore } from './form/store'
import { computeFlags, firstIncompleteFormStep, formatTime, hasStarted } from './form/logic'
import { projects } from './form/mockData'
import { ActionButton, BottomActionBar, Card, NavButton, OptionList, PrimaryActionBar, ReportTopBar, TextField, Toast } from './ui/components'
import { ChromeContext } from './ui/chrome'
import ReportSteps from './steps/ReportSteps'
import UpdateFlow from './steps/UpdateFlow'
import ReportsList from './steps/ReportsList'
import ReportView, { ReportBody } from './steps/ReportView'
import { longDate } from './steps/dates'
import { count } from './steps/plural'
import './App.css'
type Route='home'|'reports'|'profile'|'signup'|'step'|'update'|'past'
const SCENARIOS=['fresh','in-progress','submitted','observer','first-run']
/**
 * Test hook, development server only: lets the Playwright specs put the app into a state without persistence. Nothing is stored
 * anywhere: the state lives in memory, so a reload starts fresh by design (DD-23).
 */
interface TestHook { load: (patch: Parameters<ReturnType<typeof useFormStore>['loadState']>[0], route: Route) => void; state: () => ReturnType<typeof useFormStore> }
declare global { interface Window { __r3?: TestHook } }
// @screen App shell: "Back to home" top link on steps and the Walk overview, "Back" on deeper screens, bottom navigation elsewhere, scenario links | Shell | DD-20, DD-22, DD-23
function Shell(){
  const s=useFormStore()
  const latest=useRef(s)
  useEffect(()=>{latest.current=s})
  const[r,setR]=useState<Route>(s.profile.signedUp?(s.resume?'step':s.update?'update':'home'):'signup')
  const[p,setP]=useState(0)
  const[pastId,setPastId]=useState<string|null>(null)
  const[flash,setFlash]=useState<string|null>(null)
  const[attemptKey,setAttemptKey]=useState<string|null>(null)
  const backRef=useRef<(()=>void)|null>(null)
  useEffect(()=>{if(!flash)return;const t=window.setTimeout(()=>setFlash(null),4000);return()=>window.clearTimeout(t)},[flash])
  const go=(x:Route)=>{if(x==='step'&&!s.resume)s.setResume({screen:'step',step:firstIncompleteFormStep(s.today)});history.pushState({r:x},'');setR(x)}
  // ?scenario=... loads its state once and leaves the address bar, so a refresh afterwards starts fresh.
  useEffect(()=>{const q=new URLSearchParams(location.search).get('scenario');if(q&&SCENARIOS.includes(q)){s.loadScenario(q as 'fresh');const u=new URL(location.href);u.searchParams.delete('scenario');history.replaceState({},'',u)}},[s])
  useEffect(()=>{if(!import.meta.env.DEV)return;window.__r3={load:(patch,route)=>{latest.current.loadState(patch);setR(route)},state:()=>latest.current}},[])
  useEffect(()=>{document.querySelector<HTMLElement>('[data-screen-heading]')?.focus()},[r,p])
  // A blocked Continue marks the unanswered required questions on this screen; moving to another screen clears that.
  const screenKey=[r,s.resume?.screen,s.resume?.step,s.resume?.categoryId,s.update?.kind,s.update?.stage,s.update?.index].join('|')
  if(!s.profile.signedUp||r==='signup')return <Signup p={p} setP={setP} done={()=>{s.setProfile(x=>({...x,signedUp:true}));go('home')}}/>
  const inReport=r==='step'||r==='update'
  // Steps 1-6 and the Walk overview offer "Back to home"; deeper screens (Add person, categories, hazard record, Update) keep "Back".
  const atStepLevel=r==='step'&&(!s.resume||s.resume.screen==='step'||s.resume.screen==='walk-overview')
  const past=s.history.find(x=>x.id===pastId)
  const screen=r==='home'?<Home go={go} notice={flash}/>
    :r==='step'?<ReportSteps onExit={()=>go('home')} onSubmitted={()=>{setFlash('Report submitted');go('home')}}/>
    :r==='update'?<UpdateFlow onExit={()=>go('home')} onSaved={t=>{setFlash(t);go('home')}}/>
    :r==='reports'?<ReportsList onOpenToday={()=>go('home')} onOpenPast={id=>{setPastId(id);go('past')}}/>
    :r==='past'&&past?<ReportView report={past} title={longDate(past.date)} onBack={()=>go('reports')}/>
    :r==='profile'?<Profile/>
    :<main className="final-content"><h1 data-screen-heading tabIndex={-1}>Today’s report</h1><p>This screen is prepared for the next build volume.</p></main>
  return <ChromeContext.Provider value={{attempted:attemptKey===screenKey,setAttempted:()=>setAttemptKey(screenKey),setBack:fn=>{backRef.current=fn},goBack:()=>backRef.current?.()}}><div className={`final-shell ui${inReport?' final-shell--report':''}`}><div className="final-screen">{inReport&&<ReportTopBar toHome={atStepLevel?()=>go('home'):undefined}/>}{screen}</div>{!inReport&&<nav className="final-nav" aria-label="Primary navigation">{(['home','reports','profile']as Route[]).map(x=><NavButton key={x} current={r===x||(x==='reports'&&r==='past')} onClick={()=>go(x)}>{x[0].toUpperCase()+x.slice(1)}</NavButton>)}</nav>}</div></ChromeContext.Provider>
}
// @screen Home (not started: greeting, emergency contact, Start report; started: plus the Today card and Continue report; submitted: the report below the emergency contact and Update report) | Home | DD-05, DD-15, DD-16, DD-17, DD-20, DD-23
function Home({go,notice}:{go:(x:Route)=>void;notice:string|null}){
  const{profile,today}=useFormStore()
  const submitted=today.status!=='draft'
  const started=submitted||hasStarted(today)
  const label=submitted?'Update report':started?'Continue report':'Start report'
  // The primary action sits in a bar above the bottom navigation (thumb zone), outside the scrolling content, so nothing scrolls under it.
  return <main className="home ui"><div className="home-scroll"><header className="home-header"><p>{new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</p><h1 data-screen-heading tabIndex={-1}>Good morning, {profile.fullName.split(' ')[0]}</h1></header><p className="ui-help">This demo doesn't send reports.</p>
    <div aria-live="polite">{notice&&<Toast show text={notice}/>}</div>
    <Card><h2>Site emergency contact</h2><a className="ui-button" href="tel:+15715550142">{projects[0].emergencyContact}</a></Card>
    {submitted?<ReportBody report={today}/>:started&&<Card><h2>Today</h2><p>Last updated: {today.versions.length?formatTime(today.versions.at(-1)!.timestamp):'Not submitted yet'}</p><p>{count(today.hazards.length,'hazard')} · {count(computeFlags(today).length,'flag')} · {count(today.pendingTasks.length,'pending task')}</p></Card>}
  </div><PrimaryActionBar label={label} onClick={()=>go(submitted?'update':'step')}/></main>
}
// @screen Sign-up (3 pages, with Skip) | Sign-up | DD-03, DD-05, DD-22
function Signup({p,setP,done}:{p:number;setP:(n:number)=>void;done:()=>void}){const{profile,setProfile}=useFormStore();return <main className="final-signup ui"><p>You'll only enter this once. Daily reports use it automatically.</p><h1 data-screen-heading tabIndex={-1}>{p===0?'You':p===1?'Your role and trade':'Your sites'}</h1>{p===0&&<><TextField label="Full name" value={profile.fullName} onChange={fullName=>setProfile({...profile,fullName})}/><TextField label="Company" value={profile.company} onChange={company=>setProfile({...profile,company})}/><TextField label="Email" value={profile.email} onChange={email=>setProfile({...profile,email})}/><ActionButton onClick={done}>Skip, use demo profile</ActionButton></>}{p===1&&<OptionList options={['Field worker','Lead','Observer']} value={profile.role} onChange={role=>setProfile({...profile,role:role as typeof profile.role})}/>} {p===2&&<OptionList options={['Data Center Site A','Data Center Site B']} value={profile.defaultSites[0]} onChange={site=>setProfile({...profile,defaultSites:[site]})}/>}<BottomActionBar back="Back" label={p===2?'Finish':'Continue'} onBack={()=>setP(Math.max(0,p-1))} onNext={()=>p===2?done():setP(p+1)}/></main>}
// @screen Profile | Profile | DD-03, DD-20
function Profile(){const{profile,setProfile,resetDemo}=useFormStore();return <main className="final-content"><h1 data-screen-heading tabIndex={-1}>Profile</h1><Card><div className="final-stack"><TextField label="Full name" value={profile.fullName} onChange={fullName=>setProfile({...profile,fullName})}/><TextField label="Company" value={profile.company} onChange={company=>setProfile({...profile,company})}/><TextField label="Email" value={profile.email} onChange={email=>setProfile({...profile,email})}/><ActionButton onClick={resetDemo}>Reset demo</ActionButton></div></Card></main>}
export default function App(){return <FormStoreProvider><Shell/></FormStoreProvider>}
