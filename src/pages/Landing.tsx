import {
  ArrowRight, Bot, Database, FileSearch, FileText, Github, LayoutDashboard, Lock, MessageSquare, PlayCircle, RefreshCw,
  ScrollText, ShieldCheck, Siren, UserCheck, Users, Workflow,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChatDemo } from '../components/ChatDemo';
import { EvalResults, useEvalReport } from '../components/EvalResults';
import { HeroChat } from '../components/HeroChat';
import { LangSwitch } from '../components/LangSwitch';
import { Videos } from '../components/Videos';
import { useI18n } from '../i18n';

const REPOS = [
  { name: 'frank-hackathon-front', url: 'https://github.com/FranDorrego/frank-hackathon-front' },
  { name: 'frank-hackathon-back', url: 'https://github.com/FranDorrego/frank-hackathon-back' },
  { name: 'frank-hackathon-n8n', url: 'https://github.com/FranDorrego/frank-hackathon-n8n' },
];

export function Landing() {
  const { t } = useI18n();
  const report = useEvalReport();
  return (
    <div className="min-h-screen">
      <Header />
      <Hero />
      <Section id="problem" kicker={t('problem.kicker')} title={t('problem.title')}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[t('problem.p1'), t('problem.p2'), t('problem.p3')].map((p, i) => (
            <p key={i} className="rounded-xl border bg-card p-6 text-[15px] leading-relaxed text-muted-foreground">{p}</p>
          ))}
        </div>
      </Section>

      <Section id="solution" kicker={t('solution.kicker')} title={t('solution.title')} muted>
        <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { icon: MessageSquare, title: t('solution.s1t'), d: t('solution.s1d') },
            { icon: Bot, title: t('solution.s2t'), d: t('solution.s2d') },
            { icon: UserCheck, title: t('solution.s3t'), d: t('solution.s3d') },
          ].map((s, i) => (
            <li key={i} className="relative rounded-xl border bg-card p-6">
              <span className="absolute right-5 top-5 font-mono text-sm text-muted-foreground">0{i + 1}</span>
              <s.icon className="mb-4 h-7 w-7 text-primary" />
              <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </Section>

      <section id="demo" className="scroll-mt-16 bg-ink py-20 text-ink-text sm:py-24">
        <div className="container">
          <SectionTitle kicker={t('demo.kicker')} title={t('demo.title')} dark />
          <p className="-mt-6 mb-10 max-w-2xl text-ink-mute">{t('demo.subtitle')}</p>
          <ChatDemo />
        </div>
      </section>

      <Section id="advisor" kicker={t('advisor.kicker')} title={t('advisor.title')}>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: LayoutDashboard, title: t('advisor.f1t'), d: t('advisor.f1d') },
            { icon: FileText, title: t('advisor.f2t'), d: t('advisor.f2d') },
            { icon: FileSearch, title: t('advisor.f3t'), d: t('advisor.f3d') },
            { icon: Users, title: t('advisor.f4t'), d: t('advisor.f4d') },
          ].map((f, i) => (
            <div key={i} className="rounded-xl border bg-card p-6">
              <f.icon className="mb-4 h-6 w-6 text-primary" />
              <h3 className="mb-2 font-semibold">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
        <Link to="/panel" className="mt-8 inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold hover:border-primary">
          {t('nav.panel')} <ArrowRight className="h-4 w-4" />
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">{t('panel.demoCreds')}</p>
      </Section>

      <Section id="isolation" kicker={t('isolation.kicker')} title={t('isolation.title')} muted>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
            <p>{t('isolation.p')}</p>
            <p className="rounded-lg border-l-4 border-primary bg-card p-4">{t('isolation.test')}</p>
          </div>
          <IsolationDiagram />
        </div>
      </Section>

      <Section id="before-after" kicker={t('beforeAfter.kicker')} title={t('beforeAfter.title')}>
        <BeforeAfter times={report?.summary?.intake_times_s} />
      </Section>

      <section id="engineering" className="scroll-mt-16 bg-ink py-20 text-ink-text sm:py-24">
        <div className="container">
          <SectionTitle kicker={t('engineering.kicker')} title={t('engineering.title')} dark />
          <Engineering />
        </div>
      </section>

      <Section id="evals" kicker={t('evals.kicker')} title={t('evals.title')}>
        <p className="-mt-6 mb-8 max-w-2xl text-muted-foreground">{t('evals.subtitle')}</p>
        <EvalResults report={report} />
        <a href="https://github.com/FranDorrego/frank-hackathon-back/tree/main/evals/reports" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" target="_blank" rel="noreferrer">
          {t('evals.repo')} <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </Section>

      <Section id="videos" kicker={t('videos.kicker')} title={t('videos.title')} muted>
        <Videos />
      </Section>

      <Footer />
    </div>
  );
}

function Header() {
  const { t } = useI18n();
  const links = [
    ['problem', t('nav.problem')], ['solution', t('nav.solution')], ['demo', t('nav.demo')], ['engineering', t('nav.engineering')],
    ['evals', t('nav.evals')], ['videos', t('nav.videos')],
  ];
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-ink-line/60 bg-ink/80 backdrop-blur">
      <div className="container flex h-14 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2 text-sm font-semibold text-ink-text">
          <ShieldCheck className="h-5 w-5 text-primary" /> <span className="hidden sm:inline">Assistente de Sinistros</span>
        </a>
        <nav className="hidden items-center gap-5 text-sm text-ink-mute lg:flex">
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="hover:text-ink-text">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/panel" className="hidden text-sm text-ink-mute hover:text-ink-text sm:inline">{t('nav.panel')}</Link>
          <LangSwitch dark />
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const { t } = useI18n();
  return (
    <section id="top" className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-ink pt-14 text-ink-text">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <div className="pointer-events-none absolute -left-32 top-10 -z-10 h-[420px] w-[420px] animate-aurora rounded-full bg-primary/30 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 -z-10 h-[380px] w-[380px] animate-aurora rounded-full bg-logo-sky/25 blur-[110px]" style={{ animationDelay: '1.5s' }} />
      <div className="container grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-6 inline-flex rounded-full border border-ink-line bg-ink-soft px-3 py-1 text-xs text-ink-mute">{t('badge')}</p>
          <h1 className="title-gradient animate-gradient-x text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{t('hero.title')}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-mute">{t('hero.subtitle')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#demo" className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-3 text-sm font-semibold text-action-foreground shadow-lg shadow-primary/20 hover:brightness-110">
              {t('hero.cta')} <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#videos" className="inline-flex items-center gap-2 rounded-lg border border-ink-line px-5 py-3 text-sm font-semibold text-ink-text hover:border-ink-mute">
              <PlayCircle className="h-4 w-4" /> {t('hero.video')}
            </a>
          </div>
          <p className="mt-6 text-xs text-ink-mute">{t('hero.note')}</p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <HeroChat />
        </div>
      </div>
    </section>
  );
}

function SectionTitle({ kicker, title, dark = false }: { kicker: string; title: string; dark?: boolean }) {
  return (
    <div className="mb-12 max-w-3xl">
      <p className={`mb-3 text-sm font-semibold uppercase tracking-wider ${dark ? 'text-logo-sky' : 'text-primary'}`}>{kicker}</p>
      <h2 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
    </div>
  );
}

function Section({ id, kicker, title, muted = false, children }: { id: string; kicker: string; title: string; muted?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-16 py-20 sm:py-24 ${muted ? 'bg-muted/60' : ''}`}>
      <div className="container">
        <SectionTitle kicker={kicker} title={title} />
        {children}
      </div>
    </section>
  );
}

function IsolationDiagram() {
  const { t } = useI18n();
  const Box = ({ children, accent = false }: { children: ReactNode; accent?: boolean }) => (
    <div className={`rounded-lg border px-3 py-2 text-center text-sm font-medium ${accent ? 'border-primary bg-primary/10' : 'bg-card'}`}>{children}</div>
  );
  return (
    <figure className="rounded-xl border bg-card p-6" aria-label={t('isolation.title')}>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Box>{t('isolation.session')} · Ana</Box>
          <Box>{t('isolation.session')} · Bruno</Box>
        </div>
        <div className="text-center text-muted-foreground">↓</div>
        <Box accent><Lock className="mr-1 inline h-4 w-4" />{t('isolation.server')}</Box>
        <div className="text-center text-muted-foreground">↓</div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Box><Database className="mr-1 inline h-4 w-4" />{t('isolation.clientRag')} fh-client-1</Box>
            <Box><Database className="mr-1 inline h-4 w-4" />{t('isolation.caseRag')} fh-case-…</Box>
          </div>
          <div className="space-y-2">
            <Box><Database className="mr-1 inline h-4 w-4" />{t('isolation.clientRag')} fh-client-2</Box>
            <Box><Database className="mr-1 inline h-4 w-4" />{t('isolation.caseRag')} fh-case-…</Box>
          </div>
        </div>
        <div className="text-center text-muted-foreground">↓</div>
        <Box><Bot className="mr-1 inline h-4 w-4" />{t('isolation.model')}</Box>
      </div>
    </figure>
  );
}

function BeforeAfter({ times }: { times?: Record<string, number | null> }) {
  const { t } = useI18n();
  const measured = times ? Object.entries(times).filter(([, v]) => v != null) : [];
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-xl border bg-card p-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t('beforeAfter.before')}</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">{t('beforeAfter.beforeText')}</p>
      </div>
      <div className="rounded-xl border border-primary/40 bg-card p-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">{t('beforeAfter.after')}</p>
        {measured.length ? (
          <ul className="mb-3 space-y-1 font-mono text-sm">
            {measured.map(([id, s]) => (
              <li key={id}>{id}: <strong>{s} {t('beforeAfter.seconds')}</strong></li>
            ))}
          </ul>
        ) : (
          <p className="mb-3 text-sm font-medium">{t('beforeAfter.pending')}</p>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">{t('beforeAfter.afterText')}</p>
      </div>
    </div>
  );
}

function Engineering() {
  const { t } = useI18n();
  const tools = [
    ['consultar_poliza(pregunta)', 'RAG'],
    ['guardar_dato_caso(campo, valor)', 'schema'],
    ['pedir_documento(tipo, motivo)', 'UI'],
    ['crear_caso(resumen, urgencia, confirmado)', 'n8n'],
    ['escalar_a_asesor(motivo, urgencia)', 'n8n'],
  ];
  const cards = [
    { icon: ScrollText, title: t('engineering.memoryTitle'), d: t('engineering.memory') },
    { icon: RefreshCw, title: t('engineering.retryTitle'), d: t('engineering.retry') },
    { icon: Siren, title: t('engineering.guardTitle'), d: t('engineering.guard') },
    { icon: Workflow, title: t('engineering.traceTitle'), d: t('engineering.trace') },
  ];
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-ink-line bg-ink-soft p-6">
          <h3 className="mb-4 font-semibold">{t('engineering.loopTitle')}</h3>
          <ol className="space-y-3">
            {[t('engineering.loop1'), t('engineering.loop2'), t('engineering.loop3'), t('engineering.loop4')].map((s, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-ink-mute">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 font-mono text-xs text-ink-text">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border border-ink-line bg-ink-soft p-6">
          <h3 className="mb-4 font-semibold">{t('engineering.toolsTitle')}</h3>
          <ul className="space-y-2 font-mono text-[13px]">
            {tools.map(([sig, tag]) => (
              <li key={sig} className="flex items-center justify-between gap-3 rounded-md bg-ink px-3 py-2">
                <span className="min-w-0 truncate text-ink-text">{sig}</span>
                <span className="shrink-0 rounded bg-ink-line px-1.5 py-0.5 text-[10px] uppercase text-ink-mute">{tag}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.title} className="rounded-xl border border-ink-line bg-ink-soft p-5">
            <c.icon className="mb-3 h-5 w-5 text-logo-sky" />
            <h4 className="mb-2 font-semibold">{c.title}</h4>
            <p className="text-sm leading-relaxed text-ink-mute">{c.d}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-ink-line bg-ink-soft p-6">
        <h3 className="mb-4 font-semibold">{t('engineering.archTitle')}</h3>
        <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-ink-mute">{`Browser ──HTTPS──▶ nginx (frank.arducloud.com)
                    ├── /        → React SPA (Vite build)
                    └── /api     → Django + DRF (gunicorn)
                                   ├── agent loop ──▶ Anthropic Messages API (tools, streaming)
                                   ├── RAG client ──▶ ArduMaker RAG API (fh-client-{id}, fh-case-{id})
                                   ├── PostgreSQL (cases, messages, AgentRun trace)
                                   └── case.created ──▶ n8n ──▶ build case RAG · notify advisor`}</pre>
        <p className="mt-4 text-sm text-ink-mute">{t('engineering.n8n')}</p>
        <p className="mt-1 text-sm text-ink-mute">{t('engineering.stack')}</p>
      </div>
    </div>
  );
}

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-ink py-14 text-ink-mute">
      <div className="container grid gap-8 md:grid-cols-[2fr_1fr]">
        <div className="space-y-3 text-sm leading-relaxed">
          <p className="font-semibold text-ink-text">{t('footer.author')}</p>
          <p className="rounded-lg border border-ink-line bg-ink-soft p-4 text-ink-text">{t('footer.disclaimer')}</p>
          <p>{t('footer.privacy')}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-ink-text">{t('footer.repos')}</p>
          <ul className="space-y-2 text-sm">
            {REPOS.map((r) => (
              <li key={r.name}>
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-ink-text"><Github className="h-4 w-4" />{r.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
