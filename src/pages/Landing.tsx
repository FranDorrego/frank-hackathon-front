import {
  Bot, CheckCircle2, Database, FileSearch, FileText, Github, LayoutDashboard, Lock, MessageSquare, PlayCircle, RefreshCw,
  ScrollText, ShieldCheck, Siren, Users, Workflow,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChatDemo } from '../components/ChatDemo';
import { EvalResults, useEvalReport } from '../components/EvalResults';
import { AskMock, CaseSheet, PhoneChat } from '../components/mock/Mocks';
import { RichText } from '../components/RichText';
import { STORY, type ChatItem } from '../data/story';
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
    <div className="paper min-h-screen">
      <Header />
      <Hero />
      <Watch />
      <How />

      <section id="demo" className="scroll-mt-16 bg-ink py-20 text-ink-text sm:py-28">
        <div className="container">
          <SectionTitle title={t('demo.title')} lead={t('demo.subtitle')} dark />
          <ChatDemo />
        </div>
      </section>

      <PanelShow />

      <Section id="isolation" title={t('isolation.title')} muted>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="max-w-[62ch] space-y-4 text-[15px] leading-relaxed text-muted-foreground">
            <p>{t('isolation.p')}</p>
            <p className="rounded-lg border-l-4 border-primary bg-card p-4 text-foreground">{t('isolation.test')}</p>
          </div>
          <IsolationDiagram />
        </div>
      </Section>

      <section id="engineering" className="scroll-mt-16 bg-ink py-20 text-ink-text sm:py-28">
        <div className="container">
          <SectionTitle title={t('engineering.title')} dark />
          <Engineering />
        </div>
      </section>

      <Section id="evals" title={t('evals.title')} lead={t('evals.subtitle')}>
        <EvalResults report={report} />
        <a href="https://github.com/FranDorrego/frank-hackathon-back/tree/main/evals/reports" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" target="_blank" rel="noreferrer">
          {t('evals.repo')}
        </a>
        <h3 className="mb-5 mt-14 font-display text-2xl font-semibold tracking-tight">{t('beforeAfter.title')}</h3>
        <BeforeAfter times={report?.summary?.intake_times_s} />
      </Section>

      <Footer />
    </div>
  );
}

function useStory() {
  const { lang, t } = useI18n();
  const story = STORY[lang];
  const sheetLabels = {
    status: t('sheet.status'), pending: t('sheet.pending'), collected: t('sheet.collected'), clause: t('sheet.clause'),
    summary: t('sheet.summary'), pdf: t('sheet.pdf'), json: t('sheet.json'), client: t('sheet.client'),
  };
  return { story, sheetLabels };
}

function Header() {
  const { t } = useI18n();
  const links = [
    ['watch', t('nav.watch')], ['how', t('nav.how')], ['demo', t('nav.demo')], ['panel-show', t('nav.panelSec')],
    ['engineering', t('nav.engineering')], ['evals', t('nav.evals')],
  ];
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-ink-line/60 bg-ink/85 backdrop-blur">
      <div className="container flex h-14 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2 font-display text-[15px] font-semibold text-ink-text">
          <ShieldCheck className="h-5 w-5 text-primary" /> <span className="hidden sm:inline">Assistente de Sinistros</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm text-ink-mute lg:flex">
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="hover:text-ink-text">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/panel" className="hidden rounded-md border border-ink-line px-3 py-1.5 text-sm font-medium text-ink-text hover:border-ink-mute sm:inline">{t('nav.panel')}</Link>
          <LangSwitch dark />
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const { t } = useI18n();
  const { story, sheetLabels } = useStory();
  const chat = [story.chat[0], story.chat[1], story.chat[6], story.chat[7], story.chat[8], story.chat[12]];
  return (
    <section id="top" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink pt-14 text-ink-text">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <div className="pointer-events-none absolute -left-40 -top-20 -z-10 h-[520px] w-[520px] rounded-full bg-primary/15 blur-[130px]" />
      <div className="container grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_1.08fr] lg:gap-8">
        <div>
          <p className="mb-6 text-sm text-ink-mute">{t('badge')}</p>
          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl xl:text-[4.4rem]">{t('hero.title')}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-mute">{t('hero.subtitle')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#demo" className="inline-flex items-center gap-2 rounded-lg bg-action px-5 py-3 text-[15px] font-semibold text-action-foreground shadow-lg shadow-primary/25 hover:brightness-110">
              <MessageSquare className="h-4 w-4" /> {t('hero.cta')}
            </a>
            <a href="#watch" className="inline-flex items-center gap-2 rounded-lg border border-ink-line bg-ink-soft px-5 py-3 text-[15px] font-semibold text-ink-text hover:border-ink-mute">
              <PlayCircle className="h-4 w-4" /> {t('hero.video')}
            </a>
          </div>
        </div>
        <div className="relative mx-auto h-[540px] w-full max-w-[620px]" aria-hidden="true">
          <PhoneChat story={story} items={chat} label={t('phoneLabel')} className="absolute left-0 top-0 h-[520px] w-[300px] sm:w-[320px]" />
          <CaseSheet story={story} labels={sheetLabels} compact className="absolute bottom-2 right-0 hidden w-[350px] sm:block" />
        </div>
      </div>
      <div className="border-t border-ink-line/70 bg-ink-soft/50">
        <ul className="container grid gap-x-8 gap-y-2 py-5 text-sm text-ink-text sm:grid-cols-3">
          {[t('heroFacts.f1'), t('heroFacts.f2'), t('heroFacts.f3')].map((f) => (
            <li key={f} className="flex items-center gap-2.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-logo-green" />{f}</li>
          ))}
        </ul>
        <p className="container pb-4 text-xs text-ink-mute">{t('hero.note')}</p>
      </div>
    </section>
  );
}

function Watch() {
  const { t } = useI18n();
  return (
    <Section id="watch" title={t('watch.title')} lead={t('watch.lead')}>
      <Videos />
    </Section>
  );
}

function How() {
  const { t } = useI18n();
  const { story } = useStory();
  const steps = [
    { title: t('how.s1t'), d: t('how.s1d'), items: [story.chat[0]] },
    { title: t('how.s2t'), d: t('how.s2d'), items: [story.chat[1], story.chat[2]] },
    { title: t('how.s3t'), d: t('how.s3d'), items: [story.chat[7], story.chat[8]] },
    { title: t('how.s4t'), d: t('how.s4d'), items: [story.chat[11], story.chat[12]] },
  ];
  return (
    <Section id="how" title={t('how.title')} lead={t('how.lead')} muted>
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr]">
        <div>
          <h3 className="mb-5 font-display text-xl font-semibold">{t('how.todayTitle')}</h3>
          <ul className="space-y-5 border-l-2 border-danger/40 pl-5 text-[15px] leading-relaxed text-muted-foreground">
            {[t('how.today1'), t('how.today2'), t('how.today3')].map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xl font-semibold">{t('how.withTitle')}</h3>
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={s.title} className="grid items-center gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-[1fr_1.05fr]">
                <div className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-white">{i + 1}</span>
                  <div>
                    <h4 className="font-semibold leading-snug">{s.title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
                  </div>
                </div>
                <div className="space-y-2 rounded-xl bg-ink p-3" aria-hidden="true">
                  {s.items.map((it, k) => <MiniBubble key={k} item={it} />)}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}

function MiniBubble({ item }: { item: ChatItem }) {
  if (item.role === 'card')
    return <div className="flex items-center gap-2 rounded-lg border border-success/50 bg-success/15 px-3 py-2 text-[12.5px] font-semibold text-ink-text"><CheckCircle2 className="h-4 w-4 text-logo-green" />{item.text}</div>;
  if (item.role === 'tool')
    return <div className="font-mono text-[11px] text-ink-mute">{item.text}</div>;
  const mine = item.role === 'client';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[92%] rounded-2xl px-3 py-2 text-[12.5px] leading-snug ${mine ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-ink-soft text-ink-text'}`}>
        <RichText text={item.text} />
      </div>
    </div>
  );
}

function PanelShow() {
  const { t } = useI18n();
  const { story, sheetLabels } = useStory();
  const notes = [
    { icon: LayoutDashboard, title: t('advisor.f1t'), d: t('advisor.f1d') },
    { icon: FileText, title: t('advisor.f2t'), d: t('advisor.f2d') },
    { icon: FileSearch, title: t('advisor.f3t'), d: t('advisor.f3d') },
    { icon: Users, title: t('advisor.f4t'), d: t('advisor.f4d') },
  ];
  return (
    <Section id="panel-show" title={t('panelShow.title')} lead={t('panelShow.lead')}>
      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl bg-muted p-4 sm:p-6" aria-hidden="true">
          <CaseSheet story={story} labels={sheetLabels} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <AskMock title={t('panelShow.askCase')} q={story.caseQ.q} a={story.caseQ.a} />
            <AskMock title={t('panelShow.askClient')} q={story.excess.q} a={story.excess.a} source={story.excess.ref} />
          </div>
        </div>
        <div>
          <dl className="space-y-6">
            {notes.map((n) => (
              <div key={n.title} className="flex gap-4">
                <n.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <dt className="font-semibold">{n.title}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{n.d}</dd>
                </div>
              </div>
            ))}
          </dl>
          <Link to="/panel" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-3 text-sm font-semibold text-background hover:opacity-90">
            <LayoutDashboard className="h-4 w-4" /> {t('panelShow.open')}
          </Link>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{t('panel.demoCreds')}</p>
        </div>
      </div>
    </Section>
  );
}

function SectionTitle({ title, lead, dark = false }: { title: string; lead?: string; dark?: boolean }) {
  return (
    <div className="mb-12 max-w-3xl">
      <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-tight sm:text-[2.75rem]">{title}</h2>
      {lead && <p className={`mt-4 max-w-2xl text-lg leading-relaxed ${dark ? 'text-ink-mute' : 'text-muted-foreground'}`}>{lead}</p>}
    </div>
  );
}

function Section({ id, title, lead, muted = false, children }: { id: string; title: string; lead?: string; muted?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`scroll-mt-16 py-20 sm:py-28 ${muted ? 'bg-muted/60' : ''}`}>
      <div className="container">
        <SectionTitle title={title} lead={lead} />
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
        <p className="mb-2 text-sm font-semibold text-muted-foreground">{t('beforeAfter.before')}</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">{t('beforeAfter.beforeText')}</p>
      </div>
      <div className="rounded-xl border border-primary/40 bg-card p-6">
        <p className="mb-2 text-sm font-semibold text-primary">{t('beforeAfter.after')}</p>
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
          <h3 className="mb-4 font-display text-lg font-semibold">{t('engineering.loopTitle')}</h3>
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
          <h3 className="mb-4 font-display text-lg font-semibold">{t('engineering.toolsTitle')}</h3>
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
        <h3 className="mb-4 font-display text-lg font-semibold">{t('engineering.archTitle')}</h3>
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
