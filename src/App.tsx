import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowLeftRight, Building2, Calculator, Camera, Car, Check, ChevronRight, CircleGauge, Download,
  FileSpreadsheet, Gauge, Home, Menu, Plus, Search, Settings as SettingsIcon, ShieldCheck, Upload,
  Wifi, WifiOff,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { db } from './database/db'
import { seedSettings } from './database/seed'
import {
  candidateStatuses, fitCategories, platformComfortCategories, salespersonQuestions, vinSchema, type CandidateStatus, type Dealership, type FitEvaluation,
  type FitItem, type FitResult, type IndividualVehicle, type PlatformComfortCategory, type SalespersonQuestionId, type TestDrive, type Vehicle,
} from './domain/models'
import {
  durabilityScore, evaluateRequirements, fitFailed, fitScore, mandatoryFailure, ownershipCost,
  platformFitScore, purchasingScore, validateWeights,
} from './domain/scoring'
import { compressPhoto } from './services/photos'
import { downloadJson, exportCsv, exportXlsx, parseBackup, previewSpreadsheet, type ImportPreview } from './services/importExport'

type Page = 'Dashboard' | 'Shortlist' | 'Evaluate' | 'Vehicles' | 'Compare' | 'Dealerships' | 'Costs' | 'Settings'
const pageOrder: Page[] = ['Dashboard', 'Shortlist', 'Evaluate', 'Vehicles', 'Compare']
const navIcons: Record<Page, LucideIcon> = {
  Dashboard: Home, Shortlist: Search, Evaluate: ShieldCheck, Vehicles: Car, Compare: ArrowLeftRight,
  Dealerships: Building2, Costs: Calculator, Settings: SettingsIcon,
}
const money = (value: number | null) => value == null ? 'Unknown' : `$${value.toLocaleString()}`
const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const button = (label: string, icon: LucideIcon, onClick: () => void, variant = '') => {
  const Icon = icon
  return <button className={`button ${variant}`} onClick={onClick}><Icon size={17} />{label}</button>
}

function App() {
  const [page, setPage] = useState<Page>(() => (location.hash.slice(1) || 'Dashboard') as Page)
  const [online, setOnline] = useState(navigator.onLine)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState('')
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const individual = useLiveQuery(() => db.individualVehicles.toArray(), [], [])
  const evaluations = useLiveQuery(() => db.evaluations.toArray(), [], [])
  const drives = useLiveQuery(() => db.testDrives.toArray(), [], [])
  const visits = useLiveQuery(() => db.visits.toArray(), [], [])
  const dealerships = useLiveQuery(() => db.dealerships.toArray(), [], [])
  const settings = useLiveQuery(async () => (await db.settings.get('settings')) ?? seedSettings, [], seedSettings)
  const [compareIds, setCompareIds] = useState<string[]>([])

  useEffect(() => {
    const update = () => setPage((location.hash.slice(1) || 'Dashboard') as Page)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    const onlineHandler = () => setOnline(true)
    const offlineHandler = () => setOnline(false)
    window.addEventListener('online', onlineHandler); window.addEventListener('offline', offlineHandler)
    return () => { window.removeEventListener('online', onlineHandler); window.removeEventListener('offline', offlineHandler) }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const navigate = (next: Page) => { location.hash = next; setPage(next); setMenu(false) }
  const props = { vehicles, individual, evaluations, drives, visits, dealerships, settings, navigate, notify: setToast }

  return <div className="app-shell">
    <header className="topbar">
      <button className="icon-button" aria-label="Open menu" onClick={() => setMenu(!menu)}><Menu /></button>
      <a className="brand" href="#Dashboard"><span className="brand-mark"><Car size={20} /></span><span>AutoScout<small>Vehicle acquisition</small></span></a>
      <span className={`connection ${online ? '' : 'offline'}`}>{online ? <Wifi size={14} /> : <WifiOff size={14} />}{online ? 'Online' : 'Offline'}</span>
    </header>
    {menu && <div className="drawer">
      {Object.keys(navIcons).map((item) => {
        const Icon = navIcons[item as Page]
        return <button key={item} onClick={() => navigate(item as Page)}><Icon size={19} />{item}<ChevronRight size={16} /></button>
      })}
    </div>}
    <main className="content">
      {page === 'Dashboard' && <Dashboard {...props} />}
      {page === 'Shortlist' && <Shortlist {...props} compareIds={compareIds} setCompareIds={setCompareIds} />}
      {page === 'Evaluate' && <Evaluate {...props} />}
      {page === 'Vehicles' && <Vehicles {...props} />}
      {page === 'Compare' && <Compare {...props} ids={compareIds} />}
      {page === 'Dealerships' && <Dealerships {...props} />}
      {page === 'Costs' && <Costs {...props} />}
      {page === 'Settings' && <SettingsPage {...props} />}
    </main>
    <nav className="bottom-nav">
      {pageOrder.map((item) => {
        const Icon = navIcons[item]
        return <button key={item} className={page === item ? 'active' : ''} onClick={() => navigate(item)}><Icon size={20} /><span>{item}</span></button>
      })}
    </nav>
    {toast && <div role="status" className="toast"><Check size={17} />{toast}</div>}
  </div>
}

interface SharedProps {
  vehicles: Vehicle[]
  individual: IndividualVehicle[]
  evaluations: FitEvaluation[]
  drives: TestDrive[]
  visits: import('./domain/models').DealershipVisit[]
  dealerships: Dealership[]
  settings: import('./domain/models').Settings
  navigate: (page: Page) => void
  notify: (message: string) => void
}

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">AUTOSCOUT WORKSPACE</p><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}

function Dashboard(p: SharedProps) {
  const counts = Object.fromEntries(candidateStatuses.map((status) => [status, p.vehicles.filter((vehicle) => vehicle.status === status).length]))
  const overallRating = (vehicle: Vehicle) => purchasingScore(platformFitScore(vehicle, p.settings.driverFitWeights).score, durabilityScore(vehicle, p.settings.durabilityWeights).score, p.settings.decisionWeights).score
  const highest = [...p.vehicles].filter((vehicle) => vehicle.status !== 'Watchlist' && overallRating(vehicle) !== null)
    .sort((a, b) => (overallRating(b) ?? -1) - (overallRating(a) ?? -1)).slice(0, 3)
  const metrics = [
    ['Platforms', p.vehicles.length], ['Primary', counts.Primary], ['Reserve', counts.Reserve], ['Optional', counts.Optional],
    ['Watchlist', counts.Watchlist], ['Individual vehicles', p.individual.length], ['Visits', p.visits.length],
    ['Fit evaluations', p.evaluations.length], ['Test drives', p.drives.length], ['Finalists', counts.Finalist],
  ]
  return <>
    <PageHeading title="Dashboard" subtitle="Your vehicle research and acquisition command center." action={button('New evaluation', Plus, () => p.navigate('Evaluate'))} />
    <section className="quick-actions">
      {button('Add vehicle', Car, () => p.navigate('Vehicles'))}
      {button('View shortlist', Search, () => p.navigate('Shortlist'))}
      {button('Compare', ArrowLeftRight, () => p.navigate('Compare'))}
      {button('Import & backup', Upload, () => p.navigate('Settings'))}
    </section>
    <section className="metric-grid">{metrics.map(([label, value]) => <div className="metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-title"><h2>Highest-ranked research</h2><span className="pill warning">Provisional without actual fit</span></div>
        {highest.length ? highest.map((vehicle, index) => {
          const score = purchasingScore(platformFitScore(vehicle, p.settings.driverFitWeights).score, durabilityScore(vehicle, p.settings.durabilityWeights).score, p.settings.decisionWeights)
          return <div className="list-row" key={vehicle.id}><b className="rank">{index + 1}</b><div><strong>{vehicle.manufacturer} {vehicle.model}</strong><small>{vehicle.engine} · {vehicle.status}</small></div><span className="score">{score.score == null ? '—' : score.score.toFixed(0)}</span></div>
        }) : <Empty label="No ranked vehicles yet" />}
      </section>
      <section className="panel"><div className="panel-title"><h2>Outstanding work</h2><CircleGauge size={20} /></div>
        <div className="task-row"><span><b>Unknown purchase facts</b><small>Enter price and mileage before mandatory qualification</small></span><strong>{p.vehicles.filter((vehicle) => vehicle.price === null || vehicle.mileage === null).length}</strong></div>
        <div className="task-row"><span><b>Durability research</b><small>Qualitative assessments remain unknown</small></span><strong>{p.vehicles.filter((vehicle) => vehicle.certainty === 'Unknown').length}</strong></div>
        <div className="task-row"><span><b>Vehicles awaiting fit</b><small>Actual fit is a mandatory ranking gate</small></span><strong>{Math.max(0, p.individual.length - p.evaluations.length)}</strong></div>
      </section>
    </div>
  </>
}

function Shortlist(p: SharedProps & { compareIds: string[]; setCompareIds: (ids: string[]) => void }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [sort, setSort] = useState('Overall rating')
  const [editor, setEditor] = useState<Vehicle | null>(null)
  const rating = (vehicle: Vehicle) => purchasingScore(platformFitScore(vehicle, p.settings.driverFitWeights).score, durabilityScore(vehicle, p.settings.durabilityWeights).score, p.settings.decisionWeights).score
  const filtered = p.vehicles.filter((vehicle) => (status === 'All' || vehicle.status === status) &&
    `${vehicle.manufacturer} ${vehicle.model} ${vehicle.engine}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => sort === 'Overall rating'
      ? (rating(b) ?? -1) - (rating(a) ?? -1) || `${a.manufacturer} ${a.model}`.localeCompare(`${b.manufacturer} ${b.model}`)
      : `${a.manufacturer} ${a.model}`.localeCompare(`${b.manufacturer} ${b.model}`))
  const changeStatus = async (vehicle: Vehicle, next: CandidateStatus) => {
    await db.vehicles.put({ ...vehicle, status: next, eliminationReason: next === 'Eliminated' ? 'Add reason in research editor' : '', updatedAt: now() })
    p.notify(`Moved to ${next}`)
  }
  return <>
    <PageHeading title="Vehicle shortlist" subtitle="Research platforms, preserve history, and keep watchlist items separate." />
    <div className="filterbar"><label className="search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search make, model, or engine" /></label>
      <select value={status} onChange={(event) => setStatus(event.target.value)}><option>All</option>{candidateStatuses.map((item) => <option key={item}>{item}</option>)}</select>
      <select aria-label="Sort shortlist" value={sort} onChange={(event) => setSort(event.target.value)}><option>Overall rating</option><option>Name</option></select>
      {button('Add platform', Plus, () => setEditor(blankVehicle()))}
    </div>
    <div className="vehicle-grid">{filtered.map((vehicle) => {
      const durability = durabilityScore(vehicle, p.settings.durabilityWeights)
      const fit = platformFitScore(vehicle, p.settings.driverFitWeights)
      const overall = purchasingScore(fit.score, durability.score, p.settings.decisionWeights)
      const failed = mandatoryFailure(vehicle, p.settings.requirements)
      return <article className="vehicle-card" key={vehicle.id}>
        <div className="card-top"><span className={`status status-${vehicle.status.toLowerCase()}`}>{vehicle.status}</span><button className="text-button" onClick={() => setEditor(vehicle)}>Edit research</button></div>
        <h2>{[vehicle.years, vehicle.manufacturer, vehicle.model].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ')}</h2><p className="engine">{vehicle.engine}</p>
        <div className="spec-row"><span><small>Price</small><b>{money(vehicle.price)}</b></span><span><small>Mileage</small><b>{vehicle.mileage?.toLocaleString() ?? 'Unknown'}</b></span><span><small>Drivetrain</small><b>{vehicle.drivetrain}</b></span></div>
        <div className="score-strip"><span><small>Driver fit</small><b>{fit.score === null ? 'Unknown' : fit.score.toFixed(0)}{fit.score !== null && <em>{fit.source === 'research' ? `${Math.round(fit.completeness * 100)}% researched` : 'est.'}</em>}</b></span><span><small>Durability</small><b>{durability.score?.toFixed(0) ?? 'Unknown'}<em>{Math.round(durability.completeness * 100)}% rated</em></b></span><span><small>Overall</small><b>{overall.score?.toFixed(0) ?? '—'}</b></span></div>
        <div className={`qualification ${failed ? 'blocked' : ''}`}><ShieldCheck size={17} />{failed ? 'Does not qualify — mandatory requirements unknown or unmet' : 'Mandatory requirements met'}<button onClick={() => alert(evaluateRequirements(vehicle, p.settings.requirements).map((result) => `${result.outcome}: ${result.reason}`).join('\n'))}>Why?</button></div>
        <div className="card-actions"><select aria-label={`Status for ${vehicle.model}`} value={vehicle.status} onChange={(event) => void changeStatus(vehicle, event.target.value as CandidateStatus)}>{candidateStatuses.map((item) => <option key={item}>{item}</option>)}</select>
          <label className="checkbox-label"><input type="checkbox" checked={p.compareIds.includes(vehicle.id)} onChange={(event) => p.setCompareIds(event.target.checked ? [...p.compareIds, vehicle.id] : p.compareIds.filter((id) => id !== vehicle.id))} />Compare</label>
        </div>
      </article>
    })}</div>
    {editor && <VehicleEditor vehicle={editor} onClose={() => setEditor(null)} notify={p.notify} />}
  </>
}

function blankVehicle(): Vehicle {
  return { id: uid(), manufacturer: '', model: '', generation: '', years: '', trims: '', engine: 'Unknown', fuelType: 'Conventional gasoline', fuelGrade: 'Regular 87 octane', hybridStatus: 'Non-hybrid', displacement: null,
    targetTrim: '', transmission: 'Unknown', drivetrain: 'Unknown', mpg: null, legroom: null, headroom: null, cargo: null, groundClearance: null, price: null, targetLow: null, targetHigh: null, mileage: null,
    status: 'Optional', engineConfidence: 'Unknown', transmissionConfidence: 'Unknown', certainty: 'Unknown', estimatedFit: null, platformComfort: {},
    reportedDurability: null, reliabilityNotes: 'Unknown', concerns: 'Unknown', inspectionNotes: '', sources: '', notes: '', eliminationReason: '',
    lastVerified: null, createdAt: now(), updatedAt: now() }
}

function VehicleEditor({ vehicle, onClose, notify }: { vehicle: Vehicle; onClose: () => void; notify: (message: string) => void }) {
  const [form, setForm] = useState(vehicle)
  const number = (value: string) => value === '' ? null : Number(value)
  const updateComfort = (category: PlatformComfortCategory, field: 'score' | 'notes', value: number | null | string) => {
    const current = form.platformComfort?.[category] ?? { score: null, notes: '' }
    setForm({ ...form, platformComfort: { ...form.platformComfort, [category]: { ...current, [field]: value } } })
  }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.manufacturer.trim() || !form.model.trim()) { notify('Manufacturer and model are required.'); return }
    await db.vehicles.put({ ...form, updatedAt: now() }); notify('Vehicle research saved'); onClose()
  }
  return <Modal title="Vehicle research" onClose={onClose}><form className="form-grid" onSubmit={save}>
    <Field label="Manufacturer"><input value={form.manufacturer} onChange={(event) => setForm({ ...form, manufacturer: event.target.value })} required /></Field>
    <Field label="Model"><input value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} required /></Field>
    <Field label="Generation"><input value={form.generation} onChange={(event) => setForm({ ...form, generation: event.target.value })} /></Field>
    <Field label="Target model years"><input value={form.years} onChange={(event) => setForm({ ...form, years: event.target.value })} /></Field>
    <Field label="Target trim"><input value={form.targetTrim} onChange={(event) => setForm({ ...form, targetTrim: event.target.value })} /></Field>
    <Field label="Engine"><input value={form.engine} onChange={(event) => setForm({ ...form, engine: event.target.value })} /></Field>
    <Field label="Fuel type"><input value={form.fuelType} onChange={(event) => setForm({ ...form, fuelType: event.target.value })} /></Field>
    <Field label="Fuel grade"><input value={form.fuelGrade} onChange={(event) => setForm({ ...form, fuelGrade: event.target.value })} /></Field>
    <Field label="Hybrid status"><select value={form.hybridStatus} onChange={(event) => setForm({ ...form, hybridStatus: event.target.value as Vehicle['hybridStatus'] })}>{['Non-hybrid', 'Hybrid', 'Plug-in hybrid', 'Mild hybrid', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Displacement (L)"><input type="number" step="0.1" value={form.displacement ?? ''} onChange={(event) => setForm({ ...form, displacement: number(event.target.value) })} /></Field>
    <Field label="Transmission"><input value={form.transmission} onChange={(event) => setForm({ ...form, transmission: event.target.value })} /></Field>
    <Field label="Drivetrain"><input value={form.drivetrain} onChange={(event) => setForm({ ...form, drivetrain: event.target.value })} /></Field>
    <Field label="Combined MPG"><input type="number" value={form.mpg ?? ''} onChange={(event) => setForm({ ...form, mpg: number(event.target.value) })} /></Field>
    <Field label="Legroom (in)"><input type="number" step="0.1" value={form.legroom ?? ''} onChange={(event) => setForm({ ...form, legroom: number(event.target.value) })} /></Field>
    <Field label="Headroom (in)"><input type="number" step="0.1" value={form.headroom ?? ''} onChange={(event) => setForm({ ...form, headroom: number(event.target.value) })} /></Field>
    <Field label="Cargo capacity"><input type="number" value={form.cargo ?? ''} onChange={(event) => setForm({ ...form, cargo: number(event.target.value) })} /></Field>
    <Field label="Ground clearance (in)"><input type="number" step="0.1" value={form.groundClearance ?? ''} onChange={(event) => setForm({ ...form, groundClearance: number(event.target.value) })} /></Field>
    <Field label="Target low price"><input type="number" value={form.targetLow ?? ''} onChange={(event) => setForm({ ...form, targetLow: number(event.target.value) })} /></Field>
    <Field label="Target high price"><input type="number" value={form.targetHigh ?? ''} onChange={(event) => setForm({ ...form, targetHigh: number(event.target.value) })} /></Field>
    <Field label="Purchase price"><input type="number" value={form.price ?? ''} onChange={(event) => setForm({ ...form, price: number(event.target.value) })} /></Field>
    <Field label="Starting mileage"><input type="number" value={form.mileage ?? ''} onChange={(event) => setForm({ ...form, mileage: number(event.target.value) })} /></Field>
    <Field label="Candidate status"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as CandidateStatus })}>{candidateStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Estimated fit (1–10; research only)"><input type="number" min="1" max="10" step="0.1" value={form.estimatedFit ?? ''} onChange={(event) => setForm({ ...form, estimatedFit: number(event.target.value) })} /></Field>
    <details className="comfort-editor" data-wide open={Object.keys(form.platformComfort ?? {}).length > 0}>
      <summary><b>Tall-driver platform comfort research</b><span>Rate only what you know; unanswered areas stay unknown.</span></summary>
      <p className="muted">Use published dimensions, owner reports, and in-person platform testing. A sunroof, center console, seat shape, and pedal position can change practical fit even when headline room looks adequate.</p>
      {platformComfortCategories.map((category) => {
        const item = form.platformComfort?.[category]
        return <div className="platform-comfort-row" key={category}>
          <Field label={category}><input type="number" min="1" max="10" step="0.5" value={item?.score ?? ''} onChange={(event) => updateComfort(category, 'score', number(event.target.value))} placeholder="1–10" /></Field>
          <Field label={`${category} evidence / concerns`}><input value={item?.notes ?? ''} onChange={(event) => updateComfort(category, 'notes', event.target.value)} placeholder="Source, trim/seat caveat, or physical test note" /></Field>
        </div>
      })}
    </details>
    <Field label="Engine confidence"><select value={form.engineConfidence} onChange={(event) => setForm({ ...form, engineConfidence: event.target.value as Vehicle['engineConfidence'], reportedDurability: null })}>{['Very high', 'High', 'Moderate-high', 'Moderate', 'Moderate-low', 'Low', 'Very low', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Transmission confidence"><select value={form.transmissionConfidence} onChange={(event) => setForm({ ...form, transmissionConfidence: event.target.value as Vehicle['transmissionConfidence'], reportedDurability: null })}>{['Very high', 'High', 'Moderate-high', 'Moderate', 'Moderate-low', 'Low', 'Very low', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Long-term certainty"><select value={form.certainty} onChange={(event) => setForm({ ...form, certainty: event.target.value as Vehicle['certainty'], reportedDurability: null })}>{['Low', 'Low-moderate', 'Moderate', 'Moderate-high', 'High', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Reliability strengths and notes" wide><textarea value={form.reliabilityNotes} onChange={(event) => setForm({ ...form, reliabilityNotes: event.target.value })} /></Field>
    <Field label="Known concerns" wide><textarea value={form.concerns} onChange={(event) => setForm({ ...form, concerns: event.target.value })} /></Field>
    <Field label="Inspection recommendations" wide><textarea value={form.inspectionNotes} onChange={(event) => setForm({ ...form, inspectionNotes: event.target.value })} /></Field>
    <Field label="Sources / last verified evidence" wide><textarea value={form.sources} onChange={(event) => setForm({ ...form, sources: event.target.value })} /></Field>
    {form.status === 'Eliminated' && <Field label="Elimination reason" wide><textarea value={form.eliminationReason} onChange={(event) => setForm({ ...form, eliminationReason: event.target.value })} required /></Field>}
    <div className="form-actions" data-wide>{button('Cancel', ArrowLeftRight, onClose, 'secondary')}<button className="button" type="submit"><Check size={17} />Save research</button></div>
  </form></Modal>
}

function Vehicles(p: SharedProps) {
  const [editor, setEditor] = useState<IndividualVehicle | null>(null)
  const [query, setQuery] = useState('')
  const filtered = p.individual.filter((vehicle) => `${vehicle.vin} ${vehicle.year} ${vehicle.notes} ${p.vehicles.find((platform) => platform.id === vehicle.platformId)?.model}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <PageHeading title="Individual vehicles" subtitle="Track each VIN-specific opportunity without duplicating platform research." action={button('Add VIN record', Plus, () => setEditor(blankIndividual(p.vehicles[0]?.id ?? '')))} />
    <label className="search full"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search VIN, year, model, or notes" /></label>
    {filtered.length === 0 ? <Empty label="No individual vehicles recorded" action={() => setEditor(blankIndividual(p.vehicles[0]?.id ?? ''))} /> :
      <div className="list-cards">{filtered.map((vehicle) => {
        const platform = p.vehicles.find((item) => item.id === vehicle.platformId)
        const asked = Object.values(vehicle.salespersonResponses ?? {}).filter((item) => item.answer !== 'Not asked').length
        return <article className="panel individual-card" key={vehicle.id}><div className="card-top"><span className={`status ${vehicle.evaluationStatus === 'Eliminated' ? 'danger' : ''}`}>{vehicle.evaluationStatus}</span><button className="text-button" onClick={() => setEditor(vehicle)}>Edit</button></div>
          <h2>{vehicle.year} {platform?.manufacturer} {platform?.model}</h2><code className="vin">{vehicle.vin || 'VIN not yet available'}</code>
          <div className="spec-row"><span><small>Odometer</small><b>{vehicle.mileage?.toLocaleString() ?? 'Unknown'}</b></span><span><small>Advertised</small><b>{money(vehicle.advertisedPrice)}</b></span><span><small>Dealership</small><b>{p.dealerships.find((dealer) => dealer.id === vehicle.dealershipId)?.name ?? 'Unknown'}</b></span></div>
          <p className="question-progress"><ShieldCheck size={15} />Salesperson questions: {asked}/{salespersonQuestions.length} asked or answered</p>
          <div className="external-links">{vehicle.listingUrl && <a href={vehicle.listingUrl} target="_blank" rel="noreferrer">Original listing</a>}{vehicle.vin && <a href={`https://www.nhtsa.gov/recalls#vehicle`} target="_blank" rel="noreferrer">NHTSA recalls</a>}{vehicle.vin && <a href={`https://vpic.nhtsa.dot.gov/decoder/` } target="_blank" rel="noreferrer">Manual VIN decode</a>}</div>
        </article>
      })}</div>}
    {editor && <IndividualEditor record={editor} platforms={p.vehicles} dealerships={p.dealerships} records={p.individual} close={() => setEditor(null)} notify={p.notify} />}
  </>
}

function blankIndividual(platformId: string): IndividualVehicle {
  return { id: uid(), platformId, vin: '', year: new Date().getFullYear(), trim: '', mileage: null, advertisedPrice: null,
    negotiatedPrice: null, outTheDoorPrice: null, dealershipId: '', listingUrl: '', stockNumber: '', exteriorColor: '',
    interiorColor: '', availability: 'Unknown', historyStatus: 'Not checked', accidentHistory: 'Unknown', titleStatus: 'Unknown',
    owners: null, maintenanceHistory: '', inspectionStatus: 'Not inspected', notes: '', salespersonResponses: {}, evaluationStatus: 'New',
    purchaseStatus: 'Researching', createdAt: now(), updatedAt: now() }
}
function IndividualEditor({ record, platforms, dealerships, records, close, notify }: { record: IndividualVehicle; platforms: Vehicle[]; dealerships: Dealership[]; records: IndividualVehicle[]; close: () => void; notify: (text: string) => void }) {
  const [form, setForm] = useState(record)
  const num = (value: string) => value === '' ? null : Number(value)
  const updateQuestion = (id: SalespersonQuestionId, field: 'answer' | 'notes', value: string) => {
    const current = form.salespersonResponses?.[id] ?? { answer: 'Not asked' as const, notes: '' }
    setForm({ ...form, salespersonResponses: { ...form.salespersonResponses, [id]: { ...current, [field]: value } } })
  }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (form.vin && !vinSchema.safeParse(form.vin).success) { notify('VIN must contain exactly 17 valid characters.'); return }
    if (form.vin && records.some((item) => item.id !== form.id && item.vin.toUpperCase() === form.vin.toUpperCase())) { notify('This VIN already exists. Edit or merge the existing record.'); return }
    await db.individualVehicles.put({ ...form, vin: form.vin.toUpperCase(), updatedAt: now() }); notify('Vehicle record saved'); close()
  }
  return <Modal title="Individual vehicle" onClose={close}><form className="form-grid" onSubmit={save}>
    <Field label="Vehicle platform" wide><select value={form.platformId} onChange={(event) => setForm({ ...form, platformId: event.target.value })} required><option value="">Select platform</option>{platforms.map((item) => <option value={item.id} key={item.id}>{item.manufacturer} {item.model} · {item.engine}</option>)}</select></Field>
    <Field label="VIN (optional until known)"><input maxLength={17} value={form.vin} onChange={(event) => setForm({ ...form, vin: event.target.value.toUpperCase() })} /></Field>
    <Field label="Model year"><input type="number" value={form.year} onChange={(event) => setForm({ ...form, year: Number(event.target.value) })} /></Field>
    <Field label="Trim"><input value={form.trim} onChange={(event) => setForm({ ...form, trim: event.target.value })} /></Field>
    <Field label="Mileage"><input type="number" value={form.mileage ?? ''} onChange={(event) => setForm({ ...form, mileage: num(event.target.value) })} /></Field>
    <Field label="Advertised price"><input type="number" value={form.advertisedPrice ?? ''} onChange={(event) => setForm({ ...form, advertisedPrice: num(event.target.value) })} /></Field>
    <Field label="Negotiated price"><input type="number" value={form.negotiatedPrice ?? ''} onChange={(event) => setForm({ ...form, negotiatedPrice: num(event.target.value) })} /></Field>
    <Field label="Out-the-door price"><input type="number" value={form.outTheDoorPrice ?? ''} onChange={(event) => setForm({ ...form, outTheDoorPrice: num(event.target.value) })} /></Field>
    <Field label="Dealership"><select value={form.dealershipId} onChange={(event) => setForm({ ...form, dealershipId: event.target.value })}><option value="">Unknown / no visit</option>{dealerships.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
    <Field label="Listing URL"><input type="url" value={form.listingUrl} onChange={(event) => setForm({ ...form, listingUrl: event.target.value })} /></Field>
    <Field label="Stock number"><input value={form.stockNumber} onChange={(event) => setForm({ ...form, stockNumber: event.target.value })} /></Field>
    <Field label="Exterior color"><input value={form.exteriorColor} onChange={(event) => setForm({ ...form, exteriorColor: event.target.value })} /></Field>
    <Field label="Interior color"><input value={form.interiorColor} onChange={(event) => setForm({ ...form, interiorColor: event.target.value })} /></Field>
    <Field label="Availability"><select value={form.availability} onChange={(event) => setForm({ ...form, availability: event.target.value as IndividualVehicle['availability'] })}>{['Available', 'Pending', 'Sold', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="History report"><select value={form.historyStatus} onChange={(event) => setForm({ ...form, historyStatus: event.target.value as IndividualVehicle['historyStatus'] })}>{['Not checked', 'Clean', 'Concern', 'Unknown'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Accident history" wide><input value={form.accidentHistory} onChange={(event) => setForm({ ...form, accidentHistory: event.target.value })} /></Field>
    <Field label="Maintenance history" wide><textarea value={form.maintenanceHistory} onChange={(event) => setForm({ ...form, maintenanceHistory: event.target.value })} /></Field>
    <Field label="Inspection status"><input value={form.inspectionStatus} onChange={(event) => setForm({ ...form, inspectionStatus: event.target.value })} /></Field>
    <Field label="Evaluation status"><select value={form.evaluationStatus} onChange={(event) => setForm({ ...form, evaluationStatus: event.target.value as IndividualVehicle['evaluationStatus'] })}>{['New', 'Fit complete', 'Test driven', 'Qualified', 'Eliminated'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    <Field label="Notes" wide><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
    <details className="questionnaire" data-wide open={Object.keys(form.salespersonResponses ?? {}).length > 0}>
      <summary><b>Salesperson questionnaire</b><span>Vehicle-specific answers, documents, and follow-up notes</span></summary>
      <p className="muted">Ask before negotiating or purchasing. A “Yes” does not verify the claim; attach the report, maintenance record, recall proof, or inspection result when available.</p>
      {salespersonQuestions.map((item) => {
        const response = form.salespersonResponses?.[item.id]
        return <div className="sales-question" key={item.id}>
          <div className="sales-question-heading"><span>{item.question}</span><b className={`importance importance-${item.importance.toLowerCase().replaceAll(' ', '-')}`}>{item.importance}</b></div>
          <Field label="Response"><select value={response?.answer ?? 'Not asked'} onChange={(event) => updateQuestion(item.id, 'answer', event.target.value)}>{['Not asked', 'Yes', 'No', 'Unknown'].map((answer) => <option key={answer}>{answer}</option>)}</select></Field>
          <Field label="Answer / evidence / follow-up"><textarea value={response?.notes ?? ''} onChange={(event) => updateQuestion(item.id, 'notes', event.target.value)} placeholder="Record the exact answer, promised document, amount, or follow-up." /></Field>
        </div>
      })}
    </details>
    <div className="form-actions" data-wide>{button('Cancel', ArrowLeftRight, close, 'secondary')}<button className="button" type="submit"><Check size={17} />Save vehicle</button></div>
  </form></Modal>
}

function Evaluate(p: SharedProps) {
  const [selected, setSelected] = useState(p.individual[0]?.id ?? '')
  const [mode, setMode] = useState<'Quick' | 'Comprehensive'>('Quick')
  const [activeTab, setActiveTab] = useState<'Fit' | 'Drive' | 'Photos'>('Fit')
  const selectedId = selected || p.individual[0]?.id || ''
  const vehicle = p.individual.find((item) => item.id === selectedId)
  const existing = p.evaluations.find((item) => item.individualVehicleId === selectedId)
  return <>
    <PageHeading title="Field evaluation" subtitle="Fast, one-handed workflows optimized for use while safely parked." />
    {p.individual.length === 0 ? <Empty label="Record an individual vehicle before evaluating it" action={() => p.navigate('Vehicles')} /> : <>
      <Field label="Vehicle to evaluate"><select value={selectedId} onChange={(event) => setSelected(event.target.value)}>{p.individual.map((item) => { const platform = p.vehicles.find((platform) => platform.id === item.platformId); return <option value={item.id} key={item.id}>{item.year} {platform?.manufacturer} {platform?.model} · {item.vin || 'VIN pending'}</option> })}</select></Field>
      <div className="tabs">{(['Fit', 'Drive', 'Photos'] as const).map((item) => <button className={activeTab === item ? 'active' : ''} onClick={() => setActiveTab(item)} key={item}>{item}</button>)}</div>
      {activeTab === 'Fit' && vehicle && <FitForm key={`${selectedId}-${mode}`} evaluation={existing} vehicleId={selectedId} mode={mode} setMode={setMode} notify={p.notify} />}
      {activeTab === 'Drive' && vehicle && <DriveForm vehicleId={selectedId} drives={p.drives.filter((drive) => drive.individualVehicleId === selectedId)} notify={p.notify} />}
      {activeTab === 'Photos' && vehicle && <PhotoManager vehicleId={selectedId} notify={p.notify} />}
    </>}
  </>
}

function FitForm({ evaluation, vehicleId, mode, setMode, notify }: { evaluation?: FitEvaluation; vehicleId: string; mode: 'Quick' | 'Comprehensive'; setMode: (mode: 'Quick' | 'Comprehensive') => void; notify: (text: string) => void }) {
  const defaults = Object.fromEntries(fitCategories.map((category) => [category, { result: 'Not evaluated', score: null, note: '' }])) as Record<string, FitItem>
  const [form, setForm] = useState<FitEvaluation>(evaluation ?? { id: uid(), individualVehicleId: vehicleId, mode, date: now().slice(0, 10), items: defaults, complete: false, overrideFitGate: false, notes: '' })
  const settings = useLiveQuery(async () => (await db.settings.get('settings')) ?? seedSettings, [], seedSettings)
  const visible = mode === 'Quick' ? ['Headroom', 'Legroom', 'Right knee clearance', 'Left knee clearance', 'Seat travel', 'Entry and exit', 'Overall seating position', "Cargo space with driver's seat adjusted"] : fitCategories
  const result = fitScore(form, settings.driverFitWeights)
  const updateItem = (category: string, patch: Partial<FitItem>) => setForm({ ...form, items: { ...form.items, [category]: { ...form.items[category], ...patch } } })
  const save = async () => {
    const complete = visible.every((category) => form.items[category].result !== 'Not evaluated')
    await db.evaluations.put({ ...form, mode, complete, date: form.date })
    await db.individualVehicles.update(vehicleId, { evaluationStatus: 'Fit complete', updatedAt: now() })
    notify('Fit evaluation saved')
  }
  return <section className="panel fit-panel">
    <div className="panel-title"><div><h2>Driver fit</h2><p>Actual firsthand fit — never inferred as complete.</p></div><div className="segmented"><button className={mode === 'Quick' ? 'active' : ''} onClick={() => setMode('Quick')}>Quick</button><button className={mode === 'Comprehensive' ? 'active' : ''} onClick={() => setMode('Comprehensive')}>Detailed</button></div></div>
    <div className="fit-score"><Gauge /><div><small>Weighted comfort</small><strong>{result.score?.toFixed(1) ?? 'Not scored'}<span>{result.score === null ? '' : ' / 100'}</span></strong><p>{Math.round(result.completeness * 100)}% complete · unanswered categories are excluded</p></div>{fitFailed(form) && <span className="gate-fail">Mandatory fit gate failed</span>}</div>
    <div className="fit-list">{visible.map((category) => <div className="fit-item" key={category}>
      <label>{category}</label><div className="choice-row">{(['Pass', 'Marginal', 'Fail', 'Not evaluated'] as FitResult[]).map((value) => <button className={form.items[category].result === value ? `selected ${value.toLowerCase().replace(' ', '-')}` : ''} onClick={() => updateItem(category, { result: value })} key={value}>{value === 'Not evaluated' ? '—' : value}</button>)}</div>
      {mode === 'Comprehensive' && <div className="comfort-row"><span>Comfort 1–10</span><input type="range" min="1" max="10" value={form.items[category].score ?? 5} onChange={(event) => updateItem(category, { score: Number(event.target.value) })} /><b>{form.items[category].score ?? 'unset'}</b><button className="text-button" onClick={() => updateItem(category, { score: null })}>Clear</button></div>}
      <input className="category-note" placeholder="Optional note" value={form.items[category].note} onChange={(event) => updateItem(category, { note: event.target.value })} />
    </div>)}</div>
    <label className="checkbox-label gate-override"><input type="checkbox" checked={form.overrideFitGate} onChange={(event) => setForm({ ...form, overrideFitGate: event.target.checked })} />Explicitly override a failed driver-fit gate (document reason below)</label>
    <Field label="Evaluation notes" wide><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Document exceptions, seat settings, and comfort observations." /></Field>
    <button className="button wide-action" onClick={() => void save()}><Check size={18} />Save fit evaluation</button>
  </section>
}

function DriveForm({ vehicleId, drives, notify }: { vehicleId: string; drives: TestDrive[]; notify: (text: string) => void }) {
  const [form, setForm] = useState<TestDrive>({ id: uid(), individualVehicleId: vehicleId, date: now().slice(0, 10), durationMinutes: null, distanceMiles: null, roadConditions: '', rideQuality: 'Not evaluated', engineResponse: 'Not evaluated', transmission: 'Not evaluated', braking: 'Not evaluated', steering: 'Not evaluated', visibility: 'Not evaluated', longDistanceComfort: 'Not evaluated', noises: '', warningLights: '', observations: '', overall: 'Not evaluated' })
  const results = ['rideQuality', 'engineResponse', 'transmission', 'braking', 'steering', 'visibility', 'longDistanceComfort', 'overall'] as const
  const save = async () => { await db.testDrives.add(form); await db.individualVehicles.update(vehicleId, { evaluationStatus: 'Test driven', updatedAt: now() }); setForm({ ...form, id: uid() }); notify('Test drive saved') }
  return <div className="panel"><div className="panel-title"><h2>Record test drive</h2><span>{drives.length} previous drives</span></div>
    <div className="form-grid">
      <Field label="Date"><input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
      <Field label="Duration (minutes)"><input type="number" value={form.durationMinutes ?? ''} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value ? Number(event.target.value) : null })} /></Field>
      <Field label="Approx. distance (miles)"><input type="number" value={form.distanceMiles ?? ''} onChange={(event) => setForm({ ...form, distanceMiles: event.target.value ? Number(event.target.value) : null })} /></Field>
      <Field label="Road conditions"><input value={form.roadConditions} onChange={(event) => setForm({ ...form, roadConditions: event.target.value })} placeholder="City, highway, rough pavement..." /></Field>
      {results.map((field) => <Field label={field.replace(/([A-Z])/g, ' $1')} key={field}><select value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value as FitResult })}>{(['Pass', 'Marginal', 'Fail', 'Not evaluated'] as const).map((item) => <option key={item}>{item}</option>)}</select></Field>)}
      <Field label="Unusual noises / wind / road noise" wide><textarea value={form.noises} onChange={(event) => setForm({ ...form, noises: event.target.value })} /></Field>
      <Field label="Warning lights" wide><textarea value={form.warningLights} onChange={(event) => setForm({ ...form, warningLights: event.target.value })} /></Field>
      <Field label="Observations" wide><textarea value={form.observations} onChange={(event) => setForm({ ...form, observations: event.target.value })} /></Field>
    </div><button className="button wide-action" onClick={() => void save()}><Check size={18} />Save test drive</button>
  </div>
}

function PhotoManager({ vehicleId, notify }: { vehicleId: string; notify: (text: string) => void }) {
  const photos = useLiveQuery(() => db.photos.where('individualVehicleId').equals(vehicleId).toArray(), [vehicleId], [])
  const [category, setCategory] = useState('Driver seat')
  const upload = async (file?: File) => {
    if (!file) return
    await db.photos.add(await compressPhoto(file, vehicleId, category)); notify('Photo compressed and stored locally')
  }
  return <div className="panel"><h2>Vehicle documentation</h2><p className="muted">Photos remain on this device and are never uploaded automatically.</p>
    <div className="photo-controls"><Field label="Photo category"><select value={category} onChange={(event) => setCategory(event.target.value)}>{['VIN plate', 'Window sticker', 'Door jamb sticker', 'Instrument cluster', 'Driver seat', 'Driver footwell', 'Center console', 'Cargo area', 'Engine compartment', 'Tires', 'Exterior', 'Damage', 'Maintenance records', 'Salesperson business card', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></Field><label className="button"><Camera size={18} />Capture or upload<input hidden type="file" accept="image/*" capture="environment" onChange={(event) => void upload(event.target.files?.[0])} /></label></div>
    <div className="photo-grid">{photos.map((photo) => <div className="photo-card" key={photo.id}><img src={URL.createObjectURL(photo.blob)} alt={`${photo.category}: ${photo.name}`} /><span><b>{photo.category}</b><small>{Math.round(photo.blob.size / 1024)} KB</small></span><button className="text-button danger-text" onClick={() => void db.photos.delete(photo.id)}>Delete</button></div>)}</div>
    {!photos.length && <Empty label="No photos attached to this vehicle" />}
  </div>
}

function Compare(p: SharedProps & { ids: string[] }) {
  const selected = useMemo(() => p.vehicles.filter((vehicle) => p.ids.includes(vehicle.id)).slice(0, 4), [p.ids, p.vehicles])
  const [baseline, setBaseline] = useState(false)
  const rows: Array<[string, (vehicle: Vehicle) => React.ReactNode]> = [
    ['Engine', (vehicle) => vehicle.engine], ['Transmission', (vehicle) => vehicle.transmission], ['Drivetrain', (vehicle) => vehicle.drivetrain],
    ['Cargo capacity', (vehicle) => vehicle.cargo ?? 'Unknown'], ['Combined MPG', (vehicle) => vehicle.mpg ?? 'Unknown'],
    ['Ground clearance', (vehicle) => vehicle.groundClearance ?? 'Unknown'], ['Purchase price', (vehicle) => money(vehicle.price)],
    ['Starting mileage', (vehicle) => vehicle.mileage?.toLocaleString() ?? 'Unknown'],
    ['Tall-driver fit', (vehicle) => {
      const fit = platformFitScore(vehicle, p.settings.driverFitWeights)
      return fit.score === null ? 'Unknown' : `${(fit.score / 10).toFixed(1)}/10 · ${fit.source === 'research' ? `${Math.round(fit.completeness * 100)}% researched` : 'provisional estimate'}`
    }],
    ['Durability', (vehicle) => durabilityScore(vehicle, p.settings.durabilityWeights).score?.toFixed(0) ?? 'Unknown'],
    ['Reliability concerns', (vehicle) => vehicle.concerns], ['Maintenance / inspection', (vehicle) => vehicle.inspectionNotes || 'Unknown'],
  ]
  return <>
    <PageHeading title="Vehicle comparison" subtitle="Select up to four platforms from the shortlist. Watchlist vehicles are excluded from active rankings." />
    <label className="checkbox-label"><input type="checkbox" checked={baseline} onChange={(event) => setBaseline(event.target.checked)} />Include 2013 Ford Escape comfort baseline</label>
    {!selected.length ? <Empty label="Choose vehicles on the shortlist to compare" action={() => p.navigate('Shortlist')} /> :
      <div className={`comparison-scroll ${baseline ? 'with-baseline' : ''}`}><div className="comparison-grid" style={{ gridTemplateColumns: `160px repeat(${selected.length + (baseline ? 1 : 0)}, minmax(180px,1fr))` }}>
        <div className="comparison-label sticky"><b>Criteria</b></div>{selected.map((vehicle) => <div className="comparison-head" key={vehicle.id}><span className={`status status-${vehicle.status.toLowerCase()}`}>{vehicle.status}</span><h2>{vehicle.manufacturer}<br />{vehicle.model}</h2></div>)}{baseline && <div className="comparison-head baseline"><span className="status">Baseline</span><h2>2013 Ford<br />Escape</h2><small>Physical reference only</small></div>}
        {rows.map(([label, render]) => <div className="comparison-row-fragment" key={label}><div className="comparison-label sticky">{label}</div>{selected.map((vehicle) => <div className="comparison-cell" key={vehicle.id}>{render(vehicle)}</div>)}{baseline && <div className="comparison-cell baseline">Fit score: 5/10</div>}</div>)}
        <div className="comparison-row-fragment"><div className="comparison-label sticky">Overall purchasing score</div>{selected.map((vehicle) => {
          const fit = platformFitScore(vehicle, p.settings.driverFitWeights).score
          const result = purchasingScore(fit, durabilityScore(vehicle, p.settings.durabilityWeights).score, p.settings.decisionWeights)
          return <div className="comparison-cell score" key={vehicle.id}>{result.score?.toFixed(1) ?? '—'}<small>{result.completeness < 1 ? 'incomplete / provisional' : 'complete'}</small></div>
        })}{baseline && <div className="comparison-cell baseline">Reference</div>}</div>
      </div></div>}
    {p.individual.length > 0 && <section className="vin-rankings"><div className="panel-title"><div><h2>VIN-specific purchasing rankings</h2><p>Actual fit takes precedence; individual price and mileage are evaluated separately.</p></div></div>
      <div className="vehicle-grid">{p.individual.map((record) => {
        const platform = p.vehicles.find((item) => item.id === record.platformId)
        if (!platform) return null
        const evaluation = [...p.evaluations].reverse().find((item) => item.individualVehicleId === record.id) ?? null
        const actualFit = fitScore(evaluation, p.settings.driverFitWeights)
        const platformFit = platformFitScore(platform, p.settings.driverFitWeights)
        const fit = actualFit.score ?? platformFit.score
        const qualificationVehicle = { ...platform, price: record.advertisedPrice ?? record.outTheDoorPrice ?? platform.price, mileage: record.mileage ?? platform.mileage }
        const blocked = mandatoryFailure(qualificationVehicle, p.settings.requirements) || platform.status === 'Watchlist' || fitFailed(evaluation)
        const result = purchasingScore(fit, durabilityScore(platform, p.settings.durabilityWeights).score, p.settings.decisionWeights)
        return <article className="vehicle-card" key={record.id}><div className="card-top"><span className="status">{record.evaluationStatus}</span><code>{record.vin || 'VIN pending'}</code></div><h2>{record.year} {platform.manufacturer} {platform.model}</h2><div className="score-strip"><span><small>Driver fit</small><b>{fit?.toFixed(0) ?? 'Unknown'}{actualFit.score !== null ? <em>actual</em> : <em>{platformFit.source === 'research' ? 'platform research' : 'estimated'}</em>}</b></span><span><small>Overall</small><b>{result.score?.toFixed(0) ?? '—'}</b></span><span><small>Fit complete</small><b>{Math.round(actualFit.completeness * 100)}%</b></span></div><div className={`qualification ${blocked ? 'blocked' : ''}`}><ShieldCheck size={16} />{blocked ? 'Excluded from active ranking' : 'Qualified for active ranking'}</div></article>
      })}</div>
    </section>}
  </>
}

function Dealerships(p: SharedProps) {
  const [form, setForm] = useState<Dealership | null>(null)
  const [visitDealer, setVisitDealer] = useState('')
  const [visitNotes, setVisitNotes] = useState('')
  const blank = (): Dealership => ({ id: uid(), name: '', address: '', website: '', phone: '', contactName: '', contactPhone: '', contactEmail: '', notes: '' })
  const save = async (event: React.FormEvent) => { event.preventDefault(); if (form) { await db.dealerships.put(form); setForm(null); p.notify('Dealership saved') } }
  const visit = async () => { await db.visits.add({ id: uid(), dealershipId: visitDealer, date: now(), notes: visitNotes, vehicleIds: [] }); setVisitDealer(''); setVisitNotes(''); p.notify('Dealership visit recorded') }
  return <>
    <PageHeading title="Dealerships & visits" subtitle="Contacts stay on this device and can be used directly from the field." action={button('Add dealership', Plus, () => setForm(blank()))} />
    <div className="list-cards">{p.dealerships.map((dealer) => <article className="panel" key={dealer.id}><div className="card-top"><h2>{dealer.name}</h2><button className="text-button" onClick={() => setForm(dealer)}>Edit</button></div><p>{dealer.address || 'Address unknown'}</p><div className="contact-links">{dealer.phone && <a href={`tel:${dealer.phone}`}>Call</a>}{dealer.contactEmail && <a href={`mailto:${dealer.contactEmail}`}>Email contact</a>}{dealer.website && <a href={dealer.website} target="_blank" rel="noreferrer">Website</a>}{dealer.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dealer.address)}`} target="_blank" rel="noreferrer">Directions</a>}</div><small>{p.visits.filter((item) => item.dealershipId === dealer.id).length} visits · {p.individual.filter((item) => item.dealershipId === dealer.id).length} listings</small><button className="button secondary" onClick={() => setVisitDealer(dealer.id)}><Plus size={16} />Start visit</button></article>)}</div>
    {!p.dealerships.length && <Empty label="No dealerships recorded" action={() => setForm(blank())} />}
    {visitDealer && <Modal title="Record dealership visit" onClose={() => setVisitDealer('')}><Field label="Visit notes"><textarea value={visitNotes} onChange={(event) => setVisitNotes(event.target.value)} placeholder="Goals, contact, vehicles to inspect, and follow-up items." /></Field><p className="muted">Create individual vehicle records and associate this dealership to include multiple vehicles in a visit.</p><button className="button" onClick={() => void visit()}><Check size={17} />Save visit</button></Modal>}
    {form && <Modal title="Dealership" onClose={() => setForm(null)}><form className="form-grid" onSubmit={save}>{(['name', 'address', 'website', 'phone', 'contactName', 'contactPhone', 'contactEmail'] as const).map((field) => <Field label={field.replace(/([A-Z])/g, ' $1')} key={field}><input value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} required={field === 'name'} /></Field>)}<Field label="Notes" wide><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field><button className="button" type="submit">Save dealership</button></form></Modal>}
  </>
}

function Costs(p: SharedProps) {
  const [values, setValues] = useState({ mpg: 28, fuelPrice: p.settings.fuelPrice, years: p.settings.ownershipYears, annualMiles: p.settings.annualMiles, price: 28000, downPayment: 3000, interestRate: p.settings.interestRate, loanYears: 5 })
  const result = ownershipCost(values)
  return <>
    <PageHeading title="Ownership cost" subtitle="Planning assumptions, not verified actual expenses. Loan principal is not double-counted." />
    <div className="calculator-layout"><section className="panel"><h2>Assumptions</h2><div className="form-grid">{Object.entries(values).map(([key, value]) => <Field label={key.replace(/([A-Z])/g, ' $1')} key={key}><input type="number" step="0.1" value={value} onChange={(event) => setValues({ ...values, [key]: Number(event.target.value) })} /></Field>)}</div></section>
      <section className="cost-results">{[['Annual fuel', result.annualFuel], ['Monthly fuel', result.monthlyFuel], ['Fuel over ownership', result.durationFuel], ['Fuel per 100,000 miles', result.fuelPer100k], ['Projected ending mileage', result.endingMiles], ['Monthly loan payment', result.monthlyLoan], ['Total loan interest', result.loanInterest], ['Total cash outlay', result.cashOutlay]].map(([label, value]) => <div className="cost-card" key={label}><span>{label}</span><strong>{label === 'Projected ending mileage' ? Number(value).toLocaleString() : money(Number(value))}</strong></div>)}</section></div>
  </>
}

function SettingsPage(p: SharedProps) {
  const [settings, setSettings] = useState(p.settings)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [storage, setStorage] = useState<{ usage?: number; quota?: number }>({})
  useEffect(() => void navigator.storage?.estimate().then(setStorage), [])
  const saveSettings = async () => {
    if (!validateWeights(settings.driverFitWeights) || !validateWeights(settings.durabilityWeights) || !validateWeights(settings.decisionWeights)) { p.notify('Each set of scoring weights must total 100%.'); return }
    await db.settings.put(settings); p.notify('Settings and requirements saved')
  }
  const importFile = async (file?: File) => { if (file) setPreview(await previewSpreadsheet(file)) }
  const commitImport = async () => { if (!preview) return; await db.vehicles.bulkPut(preview.records); setPreview(null); p.notify(`Imported ${preview.records.length} valid records; duplicates skipped`) }
  const restore = async (file?: File) => { if (!file) return; await db.restore(parseBackup(await file.text()), confirm('Replace all existing data? Select Cancel to merge.')); p.notify('Backup restored') }
  const exportData = async () => downloadJson(await db.exportAll())
  return <>
    <PageHeading title="Settings & data" subtitle="Local-only privacy, configurable scoring, safe backup, and data integrity controls." />
    <section className="settings-grid">
      <div className="panel"><div className="panel-title"><h2>Scoring weights</h2><span>Must total 100%</span></div><h3>Driver comfort</h3>{Object.entries(settings.driverFitWeights).map(([key, value]) => <label className="weight-row" key={key}><span>{key}</span><input type="number" value={value} onChange={(event) => setSettings({ ...settings, driverFitWeights: { ...settings.driverFitWeights, [key]: Number(event.target.value) } })} /><b>%</b></label>)}
        <h3>Durability</h3>{Object.entries(settings.durabilityWeights).map(([key, value]) => <label className="weight-row" key={key}><span>{key}</span><input type="number" value={value} onChange={(event) => setSettings({ ...settings, durabilityWeights: { ...settings.durabilityWeights, [key]: Number(event.target.value) } })} /><b>%</b></label>)}
        <h3>Overall decision</h3>{Object.entries(settings.decisionWeights).map(([key, value]) => <label className="weight-row" key={key}><span>{key}</span><input type="number" value={value} onChange={(event) => setSettings({ ...settings, decisionWeights: { ...settings.decisionWeights, [key]: Number(event.target.value) } })} /><b>%</b></label>)}
        <button className="button" onClick={() => void saveSettings()}>Save configuration</button>
      </div>
      <div className="panel"><div className="panel-title"><h2>Planning assumptions</h2></div><div className="form-grid">
        <Field label="Fuel price / gallon"><input type="number" step="0.01" value={settings.fuelPrice} onChange={(event) => setSettings({ ...settings, fuelPrice: Number(event.target.value) })} /></Field>
        <Field label="Annual mileage"><input type="number" value={settings.annualMiles} onChange={(event) => setSettings({ ...settings, annualMiles: Number(event.target.value) })} /></Field>
        <Field label="Ownership years"><input type="number" value={settings.ownershipYears} onChange={(event) => setSettings({ ...settings, ownershipYears: Number(event.target.value) })} /></Field>
        <Field label="Interest rate %"><input type="number" step="0.1" value={settings.interestRate} onChange={(event) => setSettings({ ...settings, interestRate: Number(event.target.value) })} /></Field>
        <Field label="Theme"><select value={settings.theme} onChange={(event) => setSettings({ ...settings, theme: event.target.value as typeof settings.theme })}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></Field>
      </div><button className="button" onClick={() => void saveSettings()}>Save planning settings</button></div>
      <div className="panel requirement-panel"><div className="panel-title"><h2>Purchasing requirements</h2><span>{settings.requirements.filter((item) => item.mandatory).length} mandatory</span></div>
        {settings.requirements.map((requirement, index) => <div className="requirement-editor" key={requirement.id}>
          <label className="toggle-label"><input type="checkbox" checked={requirement.enabled} onChange={(event) => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, enabled: event.target.checked } : item) })} /><span>Enabled</span></label>
          <Field label="Requirement"><input value={requirement.label} onChange={(event) => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, label: event.target.value } : item) })} /></Field>
          <Field label="Field"><select value={requirement.field} onChange={(event) => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, field: event.target.value as typeof requirement.field } : item) })}>{['price', 'mileage', 'displacement', 'drivetrain', 'engine', 'fuel'].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Operator"><select value={requirement.operator} onChange={(event) => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, operator: event.target.value as typeof requirement.operator } : item) })}>{['<=', '>=', 'includes', 'excludes'].map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Value"><input value={requirement.value} onChange={(event) => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, value: ['<=', '>='].includes(item.operator) ? Number(event.target.value) : event.target.value } : item) })} /></Field>
          <button className={`pill ${requirement.mandatory ? 'danger' : 'warning'}`} onClick={() => setSettings({ ...settings, requirements: settings.requirements.map((item, i) => i === index ? { ...item, mandatory: !item.mandatory } : item) })}>{requirement.mandatory ? 'Mandatory' : 'Preferred'}</button>
        </div>)}
        <button className="button secondary" onClick={() => setSettings({ ...settings, requirements: [...settings.requirements, { id: uid(), label: 'New purchasing requirement', field: 'price', operator: '<=', value: 30000, enabled: true, mandatory: false }] })}><Plus size={16} />Add requirement</button>
      </div>
      <div className="panel"><h2>Import, export & backup</h2><div className="data-actions">
        <label className="button"><Upload size={17} />Import research XLSX<input hidden type="file" accept=".xlsx" onChange={(event) => void importFile(event.target.files?.[0])} /></label>
        <button className="button secondary" onClick={() => void exportData()}><Download size={17} />Export complete JSON</button>
        <button className="button secondary" onClick={() => exportCsv(p.vehicles.map(({ id: _id, ...vehicle }) => vehicle))}><FileSpreadsheet size={17} />Research CSV</button>
        <button className="button secondary" onClick={() => void exportXlsx(p.vehicles)}><FileSpreadsheet size={17} />Research XLSX</button>
        <label className="button secondary"><Upload size={17} />Restore JSON backup<input hidden type="file" accept=".json,application/json" onChange={(event) => void restore(event.target.files?.[0])} /></label>
      </div><p className="privacy-note"><ShieldCheck size={19} />Data is stored locally in IndexedDB. Browser storage is not encrypted by this app and may be cleared by the browser or user. Back up regularly. No user data is transmitted automatically.</p><p className="muted">Storage used: {Math.round((storage.usage ?? 0) / 1024 / 1024)} MB of {Math.round((storage.quota ?? 0) / 1024 / 1024)} MB.</p></div>
    </section>
    {preview && <Modal title="Excel import preview" onClose={() => setPreview(null)}><div className="import-summary"><span><b>{preview.sheets.join(', ')}</b> worksheets</span><span><b>{preview.columns.length}</b> detected columns</span><span><b>{preview.records.length}</b> valid records</span><span><b>{preview.errors.length}</b> invalid records</span><span><b>{preview.duplicateCount}</b> duplicates</span></div><h3>Proposed mappings</h3><div className="mapping-list">{Object.entries(preview.mapping).map(([field, column]) => <div key={field}><b>{field}</b><ChevronRight size={14} /><span>{column}</span></div>)}</div>{preview.errors.map((error) => <p className="import-error" key={error}>{error}</p>)}<p className="muted">Imported records are added without overwriting existing data. Fields with no mapping stay explicitly unknown.</p><button className="button" onClick={() => void commitImport()}><Check size={17} />Confirm import</button></Modal>}
  </>
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}>×</button></div>{children}</section></div>
}
function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`field ${wide ? 'wide' : ''}`}><span>{label}</span>{children}</label>
}
function Empty({ label, action }: { label: string; action?: () => void }) {
  return <div className="empty"><Car size={32} /><h2>{label}</h2><p>Add research or records to start building your comparison.</p>{action && <button className="button" onClick={action}><Plus size={17} />Get started</button>}</div>
}

export default App
