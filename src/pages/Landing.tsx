import { ArrowDown, ArrowRight, Bot, Database, ExternalLink, Github, LayoutDashboard, Lock, MessageSquare, MonitorSmartphone, PlayCircle, Server, ShieldCheck, Smartphone, Workflow, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChatDemo } from '../components/ChatDemo';
import { Deck, useDeck, type Slide } from '../components/Deck';
import { useEvalReport, type EvalReport } from '../components/EvalResults';
import { LangSwitch } from '../components/LangSwitch';
import { AskMock, CaseSheet, PhoneChat } from '../components/mock/Mocks';
import { TourProvider, useTour } from '../components/Tour';
import { FilmSlide } from '../components/Videos';
import { STORY } from '../data/story';
import { useI18n } from '../i18n';

const REPOS = [
  { name: 'frank-hackathon-front', url: 'https://github.com/FranDorrego/frank-hackathon-front' },
  { name: 'frank-hackathon-back', url: 'https://github.com/FranDorrego/frank-hackathon-back' },
  { name: 'frank-hackathon-n8n', url: 'https://github.com/FranDorrego/frank-hackathon-n8n' },
];

/** The landing is a presentation: one full-screen slide per section. */
export function Landing() {
  const report = useEvalReport();
  const slides: Slide[] = [
    { id: 'top', node: <Hero />, className: 'bg-ink' },
    { id: 'video', node: <Film />, className: 'bg-ink' },
    { id: 'demo', node: <Demo />, className: 'bg-ink' },
    { id: 'architecture', node: <Architecture />, className: 'bg-background' },
    { id: 'rag', node: <Rag report={report} />, className: 'bg-ink' },
    { id: 'panel-show', node: <PanelShow />, className: 'bg-background' },
    { id: 'results', node: <Results report={report} />, className: 'bg-ink' },
    { id: 'credits', node: <Credits />, className: 'bg-background' },
  ];
  return <div className="paper"><TourProvider><Stage slides={slides} /></TourProvider></div>;
}

function Stage({ slides }: { slides: Slide[] }) {
  const tour = useTour();
  return <Deck slides={slides} header={<><TourBridge /><Header /><PhoneQr /></>} onUserNav={tour.running ? tour.stop : undefined} />;
}

/** Gives the tour the deck's navigation. */
/** QR to the phone test: on the demo slide, and from there to the end while the page presents itself. */
function PhoneQr() {
  const { t } = useI18n();
  const { index } = useDeck();
  const tour = useTour();
  const DEMO = 2;
  if (index < DEMO || (!tour.running && index !== DEMO)) return null;
  const url = `${window.location.origin}/m`;
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={t('qr.label')}
      className="fixed right-3 top-[4.25rem] z-40 hidden items-center gap-3 rounded-2xl border bg-white p-2 pl-3 shadow-xl sm:flex xl:right-6">
      <span className="max-w-[9.5rem] text-right text-[13px] font-semibold leading-tight text-slate-900">{t('qr.label')}<span className="mt-0.5 block text-[11px] font-normal text-slate-500">{t('qr.hint')}</span></span>
      <QRCodeSVG value={url} size={84} marginSize={0} level="M" />
    </a>
  );
}

function TourBridge() {
  const { go } = useDeck();
  const { bind } = useTour();
  useEffect(() => bind(go), [bind, go]);
  return null;
}

function useStory() {
  const { lang, t } = useI18n();
  const sheetLabels = {
    status: t('sheet.status'), pending: t('sheet.pending'), collected: t('sheet.collected'), clause: t('sheet.clause'),
    summary: t('sheet.summary'), pdf: t('sheet.pdf'), json: t('sheet.json'), client: t('sheet.client'),
  };
  return { story: STORY[lang], sheetLabels };
}

function Header() {
  const { t } = useI18n();
  const { go } = useDeck();
  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <div className="container flex h-14 items-center justify-between gap-4">
        <button type="button" onClick={() => go(0)} className="flex items-center gap-2 font-display text-[15px] font-semibold text-ink-text">
          <ShieldCheck className="h-5 w-5 shrink-0 text-primary" /> <span className="whitespace-nowrap">Assistente de Sinistros</span>
        </button>
        <div className="flex items-center gap-3">
          <Link to="/panel" className="whitespace-nowrap rounded-md border border-ink-line bg-white/70 px-3 py-1.5 text-sm font-medium text-ink-text hover:border-ink-mute"><span className="sm:hidden">{t('panel.cases')}</span><span className="hidden sm:inline">{t('nav.panel')}</span></Link>
          <LangSwitch dark />
        </div>
      </div>
    </header>
  );
}

/** Slide body: fills the screen, centres its content and leaves room for the header. */
function Body({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`container flex min-h-[100svh] flex-col justify-center pb-14 pt-[4.5rem] ${className}`}>{children}</div>;
}

/** Tour choreography: `r(n)` reveals a block when sentence n starts, `hot(n)` spotlights it while n is spoken. */
function useSteps(id: string) {
  const tour = useTour();
  const n = tour.seg(id);
  const on = tour.running && Number.isFinite(n);
  const r = (at: number) => `transition-all duration-500 ease-out ${n >= at ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-8 scale-95 opacity-0'}`;
  const hot = (...at: number[]) => (on && at.includes(n) ? 'tour-hot' : '');
  const delay = (i: number) => (on ? { transitionDelay: `${i * 90}ms` } : undefined);
  return { n, on, r, hot, delay };
}

function Title({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-[clamp(1rem,3.5vh,2.5rem)] max-w-3xl">
      <h2 className="font-display text-[clamp(1.7rem,2.2vh+1.6vw,3rem)] font-semibold leading-[1.08] tracking-tight">{title}</h2>
      {lead && <p className="mt-3 max-w-2xl text-[clamp(0.95rem,0.6vh+0.7vw,1.15rem)] leading-relaxed text-muted-foreground">{lead}</p>}
    </div>
  );
}

function Hero() {
  const { t } = useI18n();
  const { go } = useDeck();
  const { story, sheetLabels } = useStory();
  const tour = useTour();
  const n = tour.seg('top');
  const show = (at: number) => `transition-all duration-500 ease-out ${n >= at ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-8 scale-95 opacity-0'}`;
  const chat = story.chat.filter((c) => c.role === 'client' || c.role === 'card').slice(0, 1).concat(story.chat.filter((c) => c.role === 'agent').slice(0, 1), story.chat.filter((c) => c.role === 'card'));
  return (
    <div className="relative isolate min-h-[100svh]">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <div className="pointer-events-none absolute -left-40 -top-20 -z-10 h-[520px] w-[520px] rounded-full bg-primary/15 blur-[130px]" />
      <Body>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className={`mb-5 text-sm font-medium text-ink-mute ${show(0)}`}>{t('badge')}</p>
            <h1 className={`font-display text-[clamp(2.3rem,4vh+2.4vw,4.6rem)] font-semibold leading-[1.02] tracking-tight ${show(1)}`}>{t('hero.title')}</h1>
            <p className={`mt-5 max-w-xl text-[clamp(1rem,0.8vh+0.7vw,1.2rem)] leading-relaxed text-ink-mute ${show(2)}`}>{t('hero.subtitle')}</p>
            <div className={`mt-8 flex flex-wrap gap-3 ${tour.running ? 'invisible' : ''}`}>
              <button type="button" onClick={tour.open} className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-3 text-[15px] font-semibold text-action-foreground shadow-lg shadow-primary/25 hover:brightness-110">
                <PlayCircle className="h-4 w-4" /> {t('hero.tour')}
              </button>
              <button type="button" onClick={() => go('demo')} className="inline-flex items-center gap-2 rounded-lg border border-ink-line bg-ink-soft px-5 py-3 text-[15px] font-semibold text-ink-text hover:border-ink-mute">
                <MessageSquare className="h-4 w-4" /> {t('hero.cta')}
              </button>
            </div>
          </div>
          <div className="relative mx-auto hidden h-[min(540px,64vh)] w-full max-w-[620px] sm:block" aria-hidden="true">
            <PhoneChat story={story} items={chat} label={t('phoneLabel')} className={`absolute left-0 top-0 h-full w-[300px] ${show(2)}`} />
            <CaseSheet story={story} labels={sheetLabels} compact className={`absolute bottom-2 right-0 w-[350px] ${show(3)}`} />
          </div>
        </div>
      </Body>
      <button type="button" onClick={() => go(1)} aria-label={t('hero.video')} className="absolute bottom-5 left-1/2 flex h-10 w-10 -translate-x-1/2 animate-bounce items-center justify-center rounded-full border border-ink-line bg-white/80 text-ink-mute">
        <ArrowDown className="h-4 w-4" />
      </button>
    </div>
  );
}

function Film() {
  const { active } = useDeck();
  const tour = useTour();
  return <div className="h-full"><FilmSlide active={active('video')} tour={tour.running} paused={tour.paused} onEnded={tour.filmEnded} /></div>;
}

function Demo() {
  const { t } = useI18n();
  const { r, hot } = useSteps('demo');
  return (
    <Body>
      <Title title={t('demo.title')} lead={t('demo.channelNote')} />
      <div className={`rounded-3xl ${r(0)} ${hot(1)}`}><ChatDemo /></div>
    </Body>
  );
}

/** Animated architecture: the six steps light up in turn while the slide is on screen. */
function Architecture() {
  const { t } = useI18n();
  const { active } = useDeck();
  const on = active('architecture');
  const tour = useTour();
  const told = tour.seg('architecture');
  const [auto, setStep] = useState(0);
  const step = tour.running ? told - 1 : auto;
  useEffect(() => {
    if (!on || tour.running) { setStep(0); return; }
    const id = setInterval(() => setStep((s) => (s + 1) % 6), 2400);
    return () => clearInterval(id);
  }, [on, tour.running]);
  const top = [
    { icon: Smartphone, t: t('arch.n1t'), d: t('arch.n1d'), steps: [0] },
    { icon: Workflow, t: t('arch.n2t'), d: t('arch.n2d'), steps: [0] },
    { icon: Server, t: t('arch.n3t'), d: t('arch.n3d'), steps: [0, 1, 2, 3] },
    { icon: MonitorSmartphone, t: t('arch.n4t'), d: t('arch.n4d'), steps: [5] },
  ];
  const below = [
    { icon: Bot, t: t('arch.m1t'), d: t('arch.m1d'), steps: [2] },
    { icon: Database, t: t('arch.m2t'), d: t('arch.m2d'), steps: [1, 2] },
    { icon: Database, t: t('arch.m3t'), d: t('arch.m3d'), steps: [2, 3] },
    { icon: Workflow, t: t('arch.m4t'), d: t('arch.m4d'), steps: [4] },
  ];
  const Node = ({ n, small = false }: { n: (typeof top)[number]; small?: boolean }) => {
    const hot = on && n.steps.includes(step);
    return (
      <div className={`flex items-center gap-3 rounded-2xl border-2 bg-card p-3 transition-all duration-500 sm:p-4 ${hot ? 'z-10 scale-[1.06] border-primary shadow-xl shadow-primary/30' : 'border-border'}`}>
        <span className={`flex shrink-0 items-center justify-center rounded-xl transition-colors duration-500 ${small ? 'h-10 w-10' : 'h-12 w-12'} ${hot ? 'bg-primary text-white' : 'bg-muted text-slate-600'}`}><n.icon className={small ? 'h-5 w-5' : 'h-6 w-6'} /></span>
        <span className="min-w-0 leading-tight"><span className="block font-semibold">{n.t}</span><span className="text-[13px] text-muted-foreground">{n.d}</span></span>
      </div>
    );
  };
  return (
    <Body>
      <Title title={t('arch.title')} lead={t('arch.lead')} />
      <div className="grid gap-5">
        <div>
          <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
            {top.map((n, i) => (
              <div key={n.t} className="contents">
                {i > 0 && <ArrowRight className="mx-auto hidden h-5 w-5 text-muted-foreground sm:block" />}
                <Node n={n} />
              </div>
            ))}
          </div>
          <div className="mx-auto my-2 h-6 w-px bg-border" />
          <div className="rounded-3xl border border-dashed border-slate-300 bg-muted/60 p-3 sm:p-4">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{below.map((n) => <Node key={n.t} n={n} small />)}</div>
            <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground"><Server className="h-4 w-4 shrink-0" />{t('arch.vps')}</p>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{t('arch.wa')}</p>
        </div>
        <ol className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => {
            const hot = on && step === n - 1;
            return (
              <li key={n} className={`flex items-start gap-3 rounded-xl px-3 py-2 transition-all duration-300 ${hot ? 'scale-[1.04] bg-primary/10' : ''}`}>
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold transition-colors duration-500 ${hot ? 'bg-primary text-white' : 'bg-muted text-slate-600'}`}>{n}</span>
                <span className={`text-[14px] leading-snug ${hot ? 'font-medium' : 'text-muted-foreground'}`}>{t(`arch.s${n}`)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </Body>
  );
}

function Rag({ report }: { report: EvalReport | null }) {
  const { t } = useI18n();
  const iso = report?.summary?.isolation;
  const clients = ['Ana', 'Bruno', 'Clara', 'David', 'Emma'];
  const { r, hot, delay } = useSteps('rag');
  return (
    <Body>
      <Title title={t('rag.title')} lead={t('rag.lead')} />
      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {clients.map((c, i) => (
              <div key={c} style={delay(i)} className={`flex flex-col items-center gap-1.5 rounded-2xl border bg-card p-3 text-center ${r(0)}`}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-semibold text-white" style={{ background: ['#e0457b', '#f5a524', '#6d4fc4', '#2f855a', '#0a6cff'][i] }}>{c[0]}</span>
                <span className="text-sm font-semibold">{c}</span>
                <Database className="h-7 w-7 text-primary" />
                <span className="font-mono text-[11px] text-muted-foreground">fh-client-{i + 1}</span>
                <Lock className="h-3.5 w-3.5 text-slate-500" />
              </div>
            ))}
          </div>
          <div style={delay(5)} className={`mt-3 flex items-center gap-3 rounded-2xl border border-dashed bg-card/70 p-3 text-sm text-muted-foreground ${r(0)}`}>
            <Database className="h-6 w-6 shrink-0 text-emerald-600" /><span><strong className="text-foreground">{t('rag.caseRag')}</strong> · <span className="font-mono">fh-case-…</span></span>
          </div>
          {iso && (
            <div className={`mt-4 rounded-2xl border-l-4 border-emerald-600 bg-card p-4 ${r(2)} ${hot(2)}`}>
              <p className="text-sm font-semibold text-muted-foreground">{t('rag.test')}</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-6 gap-y-1">
                <span><span className="font-display text-4xl font-semibold">{iso.cross_queries}</span> <span className="text-muted-foreground">{t('rag.cross')}</span></span>
                <span><span className="font-display text-4xl font-semibold text-emerald-600">{iso.leaks}</span> <span className="text-muted-foreground">{t('rag.leaks')}</span></span>
              </p>
            </div>
          )}
        </div>
        <dl className={`space-y-5 rounded-2xl ${hot(1)}`}>
          {[1, 2, 3].map((n) => (
            <div key={n} style={delay(n - 1)} className={r(1)}>
              <dt className="font-semibold">{t(`rag.p${n}t`)}</dt>
              <dd className="mt-1 max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">{t(`rag.p${n}d`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Body>
  );
}

function PanelShow() {
  const { t } = useI18n();
  const { story, sheetLabels } = useStory();
  const { r, hot, delay } = useSteps('panel-show');
  return (
    <Body>
      <Title title={t('panelShow.title')} lead={t('panelShow.lead')} />
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl bg-muted p-3 sm:p-5" aria-hidden="true">
          <div className={`rounded-2xl ${r(0)} ${hot(0)}`}><CaseSheet story={story} labels={sheetLabels} footer={false} /></div>
          <div className={`mt-3 grid gap-3 rounded-2xl sm:grid-cols-2 ${r(1)} ${hot(1)}`}>
            <AskMock title={t('panelShow.askCase')} q={story.caseQ.q} a={story.caseQ.a} />
            <AskMock title={t('panelShow.askClient')} q={story.excess.q} a={story.excess.a} source={story.excess.ref} />
          </div>
        </div>
        <div>
          <dl className="space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} style={delay(n - 1)} className={r(n <= 2 ? 0 : n === 3 ? 1 : 2)}>
                <dt className="font-semibold">{t(`advisor.f${n}t`)}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{t(`advisor.f${n}d`)}</dd>
              </div>
            ))}
          </dl>
          <Link to="/panel" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-3 text-sm font-semibold text-background hover:opacity-90">
            <LayoutDashboard className="h-4 w-4" /> {t('panelShow.open')}
          </Link>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{t('panel.demoCreds')}</p>
        </div>
      </div>
    </Body>
  );
}

interface LiveEvals { running: boolean; total?: number; done?: number; passed?: number; current?: { id: string; title: string } | null }

/** Progress of a test run in flight, polled while the slide is on screen. */
function useLiveEvals(on: boolean) {
  const [live, setLive] = useState<LiveEvals>({ running: false });
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const load = () => fetch('/api/evals/live').then((x) => (x.ok ? x.json() : { running: false })).then((d) => { if (alive) setLive(d); }).catch(() => undefined);
    load();
    const id = setInterval(load, 3000);
    return () => { alive = false; clearInterval(id); };
  }, [on]);
  return live;
}

function Results({ report }: { report: EvalReport | null }) {
  const { t, lang } = useI18n();
  const { active } = useDeck();
  const s = report?.summary;
  if (!report?.available || !s || !report.results) return <Body><Title title={t('results.title')} lead={t('evals.none')} /></Body>;
  const times = Object.values(s.intake_times_s).filter((v): v is number => v != null);
  const failed = report.results.filter((x) => !x.passed);
  const { r, hot, delay } = useSteps('results');
  const live = useLiveEvals(active('results'));
  return (
    <Body>
      <Title title={t('results.title')} lead={t('results.lead')} />
      {live.running && (live.total ?? 0) > 0 && (
        <div className="mb-4 rounded-2xl border-2 border-emerald-500/50 bg-card p-4">
          <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 font-semibold"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>{lang === 'pt' ? 'Testes a correr agora mesmo' : 'Tests running right now'}</span>
            <span className="font-display text-xl font-semibold">{live.done}/{live.total} <span className="text-sm font-normal text-emerald-600">{live.passed} {lang === 'pt' ? 'aprovados' : 'passed'}</span></span>
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700" style={{ width: `${Math.round(((live.done ?? 0) / (live.total ?? 1)) * 100)}%` }} /></div>
          {live.current && <p className="mt-2 truncate text-sm text-muted-foreground">{live.current.id} · {live.current.title}</p>}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <div style={delay(0)} className={`rounded-3xl border bg-card p-6 ${r(0)}`}>
          <p className="font-display text-[clamp(2.6rem,6vh,4.2rem)] font-semibold leading-none">{s.passed}<span className="text-muted-foreground">/{s.cases}</span></p>
          <p className="mt-2 text-muted-foreground">{t('results.passed')}</p>
        </div>
        <div style={delay(2)} className={`rounded-3xl border bg-card p-6 ${r(0)}`}>
          <p className="font-display text-[clamp(2.6rem,6vh,4.2rem)] font-semibold leading-none text-emerald-600">{s.isolation.leaks}</p>
          <p className="mt-2 text-muted-foreground">{t('results.isolation', { n: s.isolation.cross_queries })}</p>
        </div>
        {times.length > 0 && (
          <div style={delay(4)} className={`rounded-3xl border bg-card p-6 ${r(0)}`}>
            <p className="font-display text-[clamp(2.6rem,6vh,4.2rem)] font-semibold leading-none">{Math.min(...times)}–{Math.max(...times)}<span className="text-2xl text-muted-foreground"> s</span></p>
            <p className="mt-2 text-muted-foreground">{t('results.time')}</p>
          </div>
        )}
      </div>
      <div className={`mt-5 grid gap-6 rounded-2xl lg:grid-cols-[1.2fr_1fr] ${r(1)} ${hot(1)}`}>
        {failed.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{t('results.failed')}</p>
            <ul className="space-y-1.5">
              {failed.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-start gap-2 rounded-xl border bg-card px-3 py-2 text-sm">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" /><span className="min-w-0">{r.title} <span className="font-mono text-xs text-muted-foreground">{r.failed_checks.join(', ')}</span></span>
                </li>
              ))}
              {failed.length > 5 && <li className="px-3 text-sm text-muted-foreground">+{failed.length - 5}</li>}
            </ul>
          </div>
        )}
        <div className="text-sm leading-relaxed text-muted-foreground">
          <p>{t('results.timeNote')}</p>
          <p className="mt-3 text-xs">{t('evals.meta', { model: s.model, prompt: s.prompt_version, git: s.git, date: s.date })}</p>
          <a href="https://github.com/FranDorrego/frank-hackathon-back/tree/main/evals/reports" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 font-medium text-primary hover:underline">{t('results.report')} <ExternalLink className="h-3.5 w-3.5" /></a>
        </div>
      </div>
    </Body>
  );
}

function Credits() {
  const { t } = useI18n();
  const Card = ({ href, title, sub, icon: Icon }: { href: string; title: string; sub: string; icon: typeof Github }) => (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted"><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 leading-tight"><span className="block font-semibold">{title}</span><span className="text-sm text-muted-foreground">{sub}</span></span>
      <ExternalLink className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
    </a>
  );
  const { r, hot } = useSteps('credits');
  return (
    <Body>
      <div className={`mb-[clamp(1rem,3.5vh,2.5rem)] flex items-center gap-5 rounded-3xl ${r(0)} ${hot(0)}`}>
        <a href="https://francodorrego.com" target="_blank" rel="noreferrer" className="shrink-0">
          <img src="/franco.jpg" alt={t('credits.photoAlt')} width={112} height={112} onError={(e) => { const i = e.currentTarget; if (!i.dataset.fallback) { i.dataset.fallback = '1'; i.src = 'https://avatars.githubusercontent.com/u/135841706?v=4'; } }}
            className="h-[clamp(72px,14vh,112px)] w-[clamp(72px,14vh,112px)] rounded-full border-4 border-white object-cover shadow-xl" />
        </a>
        <div>
          <h2 className="font-display text-[clamp(1.7rem,2.2vh+1.6vw,3rem)] font-semibold leading-[1.08] tracking-tight">{t('credits.title')}</h2>
          <p className="mt-2 text-[clamp(0.95rem,0.6vh+0.7vw,1.15rem)] text-muted-foreground">{t('credits.lead')} <a href="https://francodorrego.com" target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">francodorrego.com</a></p>
        </div>
      </div>
      <div className={`grid gap-8 rounded-3xl lg:grid-cols-2 ${r(1)} ${hot(1)}`}>
        <div className="space-y-3">
          <Card href="https://francodorrego.com" title="francodorrego.com" sub={t('credits.portfolio')} icon={ExternalLink} />
          <Card href="https://ardumaker.com" title="ardumaker.com" sub={t('credits.company')} icon={Server} />
          <p className="flex items-center gap-2 pt-2 text-[15px]"><Bot className="h-5 w-5 text-primary" />{t('credits.claude')}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-muted-foreground">{t('credits.repos')}</p>
          <div className="space-y-3">{REPOS.map((r) => <Card key={r.name} href={r.url} title={r.name} sub="github.com/FranDorrego" icon={Github} />)}</div>
        </div>
      </div>
      <p className="mt-8 max-w-3xl rounded-xl border bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">{t('footer.disclaimer')} {t('footer.privacy')}</p>
    </Body>
  );
}
