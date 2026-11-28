/**
 * Video stage: renders the three walkthrough videos as a pure function of time, so a headless
 * browser can step through frames (see video/render.py). Open /film.html?v=1&lang=pt&t=12 in
 * `npm run dev` to inspect a frame. It is not an entry of the production build.
 */
import { CheckCircle2, Clock, Database, FileText, Lock, PhoneMissed, ShieldCheck, Upload } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { AskMock, CaseSheet, PhoneChat } from '../components/mock/Mocks';
import { STORY, type L, type Story } from '../data/story';
import { FILM_DUR, Film } from './story';
import '../styles/tokens.css';

const cl = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const rise = (t: number, at: number, d = 0.5): CSSProperties => {
  const e = ease((t - at) / d);
  return { opacity: e, transform: `translateY(${(1 - e) * 16}px)` };
};
const typed = (text: string, t: number, from: number, to: number) => text.slice(0, Math.round(text.length * cl((t - from) / (to - from))));

const TXT = {
  pt: {
    brand: 'Assistente de Sinistros', tag: 'Percurso guiado · dados fictícios', phone: 'Mediação Demo · Sinistros',
    sheet: { status: 'Pronto para o mediador', pending: 'Em conversa', collected: 'Dados recolhidos', clause: 'Cláusula da apólice citada', summary: 'Resumo', pdf: 'PDF', json: 'JSON', client: 'Cliente' },
    end: 'Experimente ao vivo', endNote: 'Projeto independente para o FRANK Hackathon. Clientes, apólices e seguradora fictícios.',
    v1: {
      title: '08:40. A {first} bate na traseira de outro carro.', sub: 'O que acontece a seguir decide a semana do mediador.',
      today: 'Hoje', with: 'Com o assistente', busy: 'Mediador · noutra chamada', seen: 'Enviada 08:52 · sem resposta',
      bits: [['Seg 08:52', 'Mensagem: "tive um acidente"'], ['Seg 15:10', 'Chamada perdida'], ['Ter 10:30', 'Matrícula do outro carro'], ['Qua 17:05', 'Fotos dos danos'], ['Qui 09:15', '"O que diz a minha apólice?"']],
      caps: [[5, 10, 'O cliente escreve. O mediador está noutra chamada.'], [10, 18, 'Os dados chegam aos bocados, ao longo de dias.'], [18.5, 30, 'Com o assistente, a resposta é imediata e guiada pela apólice do cliente.'], [30.5, 39, 'O mediador recebe um caso completo. A decisão continua a ser dele.']],
    },
    v2: {
      title: 'Da mensagem do cliente ao caso', trace: 'Passos do agente', live: 'Casos · ao vivo', isNew: 'novo',
      rows: [['FH-00003', 'Bruno Costa', 'Habitação', 'Em tratamento'], ['FH-00002', 'Emma Clarke', 'Habitação', 'Fechado']], type: 'Automóvel', ready: 'Pronto',
      caps: [[1, 6.6, 'O cliente escreve pelo WhatsApp, com as suas palavras.'], [6.6, 13.4, 'Primeiro a segurança. Depois, só o que falta.'], [13.4, 22, 'O assistente consulta a apólice deste cliente e cita a cláusula.'], [22, 27, 'Cada resposta fica guardada como dado estruturado.'], [27, 34, 'Pede as fotos pelo botão de envio. Podem chegar mais tarde.'], [34, 45.6, 'Resumo, confirmação do cliente e caso criado.'], [45.6, 52, 'No fim, os próximos passos, com as cláusulas da apólice.'], [52.4, 63, 'O caso aparece no painel do mediador, completo.']],
    },
    v3: {
      title: 'O painel do mediador', sub: 'Clientes, casos, isolamento e avaliações.',
      newClient: 'Novo cliente', name: 'Nome', tel: 'Telefone', contract: 'Contrato', ingest: ['A indexar…', 'Pronto'], ragMade: 'RAG do cliente criado',
      askClient: 'Pergunte às apólices do cliente', askCase: 'Pergunte ao caso',
      iso: 'Um RAG por cliente. Um RAG por caso.', session: 'Sessão', server: 'O servidor resolve o RAG', clientRag: 'RAG do cliente', model: 'O modelo só vê os excertos',
      canaryQ: 'Teste: perguntar ao RAG de {other} por "{canary}"', canaryA: 'Não encontrado', canaryNote: 'valor que só existe na apólice de {first}',
      traceT: 'Traço do agente', evalsT: 'Avaliações', evals: ['12 casos de teste, em português e inglês', 'Um cliente simulado conversa com o agente real', 'Regras automáticas e um modelo avaliador', 'Teste de isolamento entre clientes'],
      caps: [[4, 16, 'O mediador dá de alta o cliente com o telefone e o contrato.'], [16, 28, 'E pergunta às apólices desse cliente, com a fonte à vista.'], [28, 40, 'Cada cliente e cada caso têm a sua própria base. Sem cruzamentos.'], [40, 51, 'Cada passo do agente fica registado e é avaliado com casos de teste.']],
    },
  },
  en: {
    brand: 'Claims Assistant', tag: 'Guided walkthrough · fictitious data', phone: 'Demo Brokers · Claims',
    sheet: { status: 'Ready for the advisor', pending: 'In conversation', collected: 'Collected data', clause: 'Policy clause cited', summary: 'Summary', pdf: 'PDF', json: 'JSON', client: 'Client' },
    end: 'Try it live', endNote: 'Independent project for the FRANK Hackathon. Fictitious clients, policies and insurer.',
    v1: {
      title: '08:40. {first} hits the back of another car.', sub: "What happens next decides the advisor's week.",
      today: 'Today', with: 'With the assistant', busy: 'Advisor · on another call', seen: 'Sent 08:52 · no reply',
      bits: [['Mon 08:52', 'Message: "I had an accident"'], ['Mon 15:10', 'Missed call'], ['Tue 10:30', "The other car's plate"], ['Wed 17:05', 'Photos of the damage'], ['Thu 09:15', '"What does my policy say?"']],
      caps: [[5, 10, 'The client writes. The advisor is on another call.'], [10, 18, 'The details arrive in pieces, over several days.'], [18.5, 30, "With the assistant, the answer is immediate and guided by the client's policy."], [30.5, 39, 'The advisor receives a complete case. The decision is still theirs.']],
    },
    v2: {
      title: "From the client's message to the case", trace: 'Agent steps', live: 'Cases · live', isNew: 'new',
      rows: [['FH-00003', 'Bruno Costa', 'Home', 'In progress'], ['FH-00002', 'Emma Clarke', 'Home', 'Closed']], type: 'Motor', ready: 'Ready',
      caps: [[1, 6.6, 'The client writes on WhatsApp, in their own words.'], [6.6, 13.4, 'Safety first. Then only what is missing.'], [13.4, 22, "The assistant looks up this client's policy and cites the clause."], [22, 27, 'Every answer is stored as structured data.'], [27, 34, 'It asks for photos through the upload button. They can come later.'], [34, 45.6, 'Summary, client confirmation and the case is created.'], [45.6, 52, "Then the next steps, with the policy's clauses."], [52.4, 63, "The case shows up on the advisor's panel, complete."]],
    },
    v3: {
      title: 'The advisor panel', sub: 'Clients, cases, isolation and evaluations.',
      newClient: 'New client', name: 'Name', tel: 'Phone', contract: 'Contract', ingest: ['Indexing…', 'Ready'], ragMade: 'Client RAG created',
      askClient: "Ask the client's policies", askCase: 'Ask the case',
      iso: 'One RAG per client. One RAG per case.', session: 'Session', server: 'The server resolves the RAG', clientRag: 'Client RAG', model: 'The model only sees the excerpts',
      canaryQ: "Test: ask {other}'s RAG for \"{canary}\"", canaryA: 'Not found', canaryNote: "a value that only exists in {first}'s policy",
      traceT: 'Agent trace', evalsT: 'Evaluations', evals: ['12 test cases, in Portuguese and English', 'A simulated client talks to the real agent', 'Automatic rules and a judge model', 'Isolation test between clients'],
      caps: [[4, 16, 'The advisor adds the client with their phone number and contract.'], [16, 28, "And asks that client's policies, with the source in view."], [28, 40, 'Every client and every case has its own knowledge base. No crossover.'], [40, 51, 'Every agent step is logged and evaluated against test cases.']],
    },
  },
} as const;

type T = (typeof TXT)[L];
const fill = (s: string, st: Story) => s.replace('{first}', st.first).replace('{other}', st.other.client).replace('{canary}', st.other.canary);

function Frame({ x, t, caps, children }: { x: T; t: number; caps: readonly (readonly [number, number, string])[]; children: ReactNode }) {
  const cap = caps.find(([a, b]) => t >= a && t < b);
  return (
    <div className="paper relative overflow-hidden bg-ink font-sans text-ink-text" style={{ width: 1280, height: 720 }}>
      <div className="grid-bg absolute inset-0" />
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-primary/15 blur-[130px]" />
      <div className="absolute inset-x-0 top-0 flex h-[56px] items-center justify-between px-10">
        <span className="flex items-center gap-2 font-display text-[17px] font-semibold"><ShieldCheck className="h-5 w-5 text-primary" />{x.brand}</span>
        <span className="text-[13px] text-ink-mute">{x.tag}</span>
      </div>
      {children}
      {cap && (
        <div className="absolute inset-x-0 bottom-0 flex h-[104px] items-center justify-center bg-gradient-to-t from-white via-white/85 to-transparent px-24"
          style={{ opacity: ease((t - cap[0]) / 0.4) * (1 - ease((t - cap[1] + 0.35) / 0.35)) }}>
          <p className="text-center font-display text-[30px] font-medium leading-tight">{cap[2]}</p>
        </div>
      )}
    </div>
  );
}

/** A scene visible between a and b, cross-fading at both ends. */
function Scene({ t, a, b, children, className = '' }: { t: number; a: number; b: number; children: ReactNode; className?: string }) {
  if (t < a || t > b) return null;
  const o = ease((t - a) / 0.5) * (1 - ease((t - b + 0.45) / 0.45));
  return <div className={`absolute inset-x-0 top-[56px] h-[560px] ${className}`} style={{ opacity: o }}>{children}</div>;
}

function TitleCard({ title, sub, t, at }: { title: string; sub: string; t: number; at: number }) {
  return (
    <div className="flex h-full flex-col justify-center px-24">
      <h1 className="max-w-[980px] font-display text-[68px] font-semibold leading-[1.04] tracking-tight" style={rise(t, at)}>{title}</h1>
      <p className="mt-6 text-[26px] text-ink-mute" style={rise(t, at + 0.6)}>{sub}</p>
    </div>
  );
}

function EndCard({ x, t, at }: { x: T; t: number; at: number }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <p className="text-[26px] text-ink-mute" style={rise(t, at)}>{x.end}</p>
      <p className="mt-3 font-display text-[72px] font-semibold tracking-tight" style={rise(t, at + 0.3)}>frank.arducloud.com</p>
      <p className="mt-8 max-w-[760px] text-[18px] leading-relaxed text-ink-mute" style={rise(t, at + 0.8)}>{x.endNote}</p>
    </div>
  );
}

/** Plays story.chat against a schedule: returns the props for <PhoneChat/> at time t. */
function chatAt(st: Story, times: number[], t: number, upTo = st.chat.length) {
  const visible = st.chat.filter((_, i) => i < upTo && t >= times[i]);
  const next = visible.length < upTo ? st.chat[visible.length] : undefined;
  const at = times[visible.length];
  let draft = '';
  let typing = false;
  if (next && at !== undefined) {
    if (next.role === 'client') draft = typed(next.text, t, at - Math.min(2.2, 0.4 + next.text.length / 45), at - 0.25);
    if (next.role === 'agent' && t >= at - 1.1) typing = true;
  }
  return { items: visible, draft, typing, count: visible.length };
}

function V1({ x, st, t }: { x: T; st: Story; t: number }) {
  const v = x.v1;
  // A short cut of the conversation: first message, safety, clause, summary, confirmation, case.
  const order = [0, 1, 2, 3, 4, 9, 10, 11];
  const short = { ...st, chat: order.map((i) => st.chat[i]) };
  const c = chatAt(short, [18.9, 20.2, 22.6, 23.4, 24.4, 26.0, 27.6, 28.6], t);
  return (
    <Frame x={x} t={t} caps={v.caps}>
      <Scene t={t} a={0} b={5}><TitleCard title={fill(v.title, st)} sub={v.sub} t={t} at={0.3} /></Scene>
      <Scene t={t} a={5} b={18.4} className="px-16 pt-4">
        <p className="mb-5 font-display text-[30px] font-semibold text-ink-mute">{v.today}</p>
        <div className="grid grid-cols-[320px_1fr] gap-12">
          <div>
            <PhoneChat story={st} items={[st.chat[0]]} label={x.phone} className="h-[250px]" />
            <p className="mt-3 text-right text-[14px] text-ink-mute" style={rise(t, 6.2)}>{v.seen}</p>
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-ink-line bg-ink-soft px-4 py-3 text-[17px]" style={rise(t, 7)}>
              <PhoneMissed className="h-5 w-5 text-logo-red" />{v.busy}
            </div>
          </div>
          <ol className="relative space-y-3 border-l-2 border-ink-line pl-8">
            {v.bits.map(([when, what], i) => (
              <li key={when} className="relative flex items-center gap-5 rounded-xl border border-ink-line bg-ink-soft px-5 py-3.5" style={rise(t, 10.2 + i * 1.35)}>
                <span className="absolute -left-[41px] h-4 w-4 rounded-full border-2 border-ink bg-ink-mute" />
                <span className="flex w-[120px] shrink-0 items-center gap-2 font-mono text-[15px] text-ink-mute"><Clock className="h-4 w-4" />{when}</span>
                <span className="text-[20px]">{what}</span>
              </li>
            ))}
          </ol>
        </div>
      </Scene>
      <Scene t={t} a={18.4} b={39.4} className="px-16 pt-4">
        <p className="mb-5 font-display text-[30px] font-semibold text-sky-300">{v.with}</p>
        <div className="grid grid-cols-[360px_1fr] items-start gap-10">
          <PhoneChat story={st} items={c.items} draft={c.draft} typing={c.typing} label={x.phone} className="h-[470px]" />
          {t >= 30.5 && <CaseSheet story={st} labels={x.sheet} style={rise(t, 30.6, 0.7)} className="mt-4" />}
        </div>
      </Scene>
      <Scene t={t} a={39.4} b={99}><EndCard x={x} t={t} at={39.7} /></Scene>
    </Frame>
  );
}

function V2({ x, st, t }: { x: T; st: Story; t: number }) {
  const v = x.v2;
  const times = [3.6, 7.0, 13.0, 14.6, 16.4, 23.0, 26.4, 27.4, 33.0, 36.4, 43.0, 44.6, 46.4];
  const c = chatAt(st, times, t);
  const last = c.count - 1;
  const shown = st.fields.filter(([, , at]) => at <= last).length;
  const steps: [number, string][] = [
    [5.9, 'llm  turn 1 · step 1'],
    [13.3, 'guardar_dato_caso(feridos · declaracao_amigavel · data_hora · local)'],
    [14.6, 'consultar_poliza(…) → [AUTO-2.2]'],
    [23.3, 'guardar_dato_caso(matricula · terceiros_dados · danos)'],
    [27.4, 'pedir_documento(fotos)'],
    [33.3, 'guardar_dato_caso(autoridades · veiculo_circula · contacto_preferido · fotos)'],
    [44.6, 'crear_caso(confirmado=true) → ' + st.caseRef],
  ];
  const visibleSteps = steps.filter(([at]) => t >= at).slice(-4);
  return (
    <Frame x={x} t={t} caps={v.caps}>
      <Scene t={t} a={0} b={52.4} className="px-12 pt-2">
        <div className="grid grid-cols-[380px_1fr] items-start gap-8">
          <PhoneChat story={st} items={c.items} draft={c.draft} typing={c.typing} label={x.phone} className="h-[540px]" />
          <div>
            <p className="mb-3 font-display text-[22px] font-semibold" style={rise(t, 0.8)}>{v.title}</p>
            <CaseSheet story={st} labels={x.sheet} shown={shown} ready={t >= 44.6} footer={false} style={rise(t, 1.2)} />
            <div className="mt-3 rounded-xl border border-ink-line bg-ink-soft px-4 py-3" style={rise(t, 5.6)}>
              <p className="mb-1.5 text-[12px] font-semibold text-ink-mute">{v.trace}</p>
              <div className="h-[94px] space-y-1 overflow-hidden font-mono text-[13px] leading-[20px] text-ink-text">
                {visibleSteps.map(([at, s]) => <p key={at} className="truncate" style={{ opacity: 0.45 + 0.55 * ease((t - at) / 0.4) }}><span className="text-logo-green">›</span> {s}</p>)}
              </div>
            </div>
          </div>
        </div>
      </Scene>
      <Scene t={t} a={52.4} b={63.4} className="flex items-center px-12">
        <div className="grid w-full grid-cols-[1fr_1.2fr] items-start gap-7">
          <div className="overflow-hidden rounded-2xl border bg-card text-foreground shadow-xl">
            <p className="flex items-center gap-2 border-b px-5 py-3.5 font-display text-[18px] font-semibold">{v.live}<span className="h-2 w-2 rounded-full bg-success" /></p>
            {t >= 53.8 && (
              <div className="flex items-center gap-3 border-b bg-primary/10 px-5 py-4 text-[15px]" style={rise(t, 53.8)}>
                <span className="font-mono font-semibold">{st.caseRef}</span><span className="font-medium">{st.client}</span>
                <span className="text-muted-foreground">{v.type}</span>
                <span className="ml-auto rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">{v.ready}</span>
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">{v.isNew}</span>
              </div>
            )}
            {v.rows.map((r) => (
              <div key={r[0]} className="flex items-center gap-3 border-b px-5 py-4 text-[15px] last:border-0">
                <span className="font-mono font-semibold">{r[0]}</span><span className="font-medium">{r[1]}</span>
                <span className="text-muted-foreground">{r[2]}</span>
                <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{r[3]}</span>
              </div>
            ))}
          </div>
          {t >= 55.6 && <CaseSheet story={st} labels={x.sheet} style={rise(t, 55.6, 0.7)} />}
        </div>
      </Scene>
      <Scene t={t} a={63.4} b={99}><EndCard x={x} t={t} at={63.7} /></Scene>
    </Frame>
  );
}

function Box({ children, accent = false, style }: { children: ReactNode; accent?: boolean; style?: CSSProperties }) {
  return <div style={style} className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center text-[17px] font-medium ${accent ? 'border-primary bg-primary/20' : 'border-ink-line bg-ink-soft'}`}>{children}</div>;
}

function V3({ x, st, t }: { x: T; st: Story; t: number }) {
  const v = x.v3;
  const trace = ['llm  turn 2 · step 1', 'tool  consultar_poliza → [AUTO-2.2]', 'tool  guardar_dato_caso → ok', 'llm  turn 5 · step 1', 'tool  crear_caso → ' + st.caseRef];
  return (
    <Frame x={x} t={t} caps={v.caps}>
      <Scene t={t} a={0} b={4}><TitleCard title={v.title} sub={v.sub} t={t} at={0.3} /></Scene>
      <Scene t={t} a={4} b={16} className="flex items-center justify-center">
        <div style={{ zoom: 1.3 }} className="w-[820px] rounded-2xl border bg-card p-8 text-foreground shadow-xl">
          <p className="mb-6 font-display text-[26px] font-semibold">{v.newClient}</p>
          <div className="grid grid-cols-2 gap-5 text-[18px]">
            <label className="block"><span className="mb-1.5 block text-[14px] text-muted-foreground">{v.name}</span><span className="block h-[52px] rounded-lg border px-4 py-3">{typed(st.client, t, 4.8, 6.4)}</span></label>
            <label className="block"><span className="mb-1.5 block text-[14px] text-muted-foreground">{v.tel}</span><span className="block h-[52px] rounded-lg border px-4 py-3 font-mono">{typed(st.phone, t, 6.6, 8.2)}</span></label>
          </div>
          {t >= 8.8 && (
            <div className="mt-6 flex items-center gap-4 rounded-xl border px-5 py-4 text-[18px]" style={rise(t, 8.8)}>
              <FileText className="h-6 w-6 text-primary" />
              <span><span className="block text-[14px] text-muted-foreground">{v.contract}</span><span className="font-mono">{st.policy}.pdf</span></span>
              <span className={`ml-auto rounded-full px-3 py-1 text-[15px] font-semibold ${t >= 11.4 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}`}>
                {t >= 11.4 ? v.ingest[1] : v.ingest[0]}
              </span>
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          {t >= 12 && (
            <p className="mt-5 flex items-center gap-2 text-[18px] font-medium text-success" style={rise(t, 12)}>
              <CheckCircle2 className="h-5 w-5" />{v.ragMade}<span className="ml-1 font-mono text-foreground">fh-client-6</span>
            </p>
          )}
        </div>
      </Scene>
      <Scene t={t} a={16} b={28} className="flex items-center justify-center">
        <div style={{ zoom: 1.55 }} className="grid w-[740px] grid-cols-2 items-start gap-5">
          <AskMock title={v.askClient} q={typed(st.excess.q, t, 16.8, 18.6)} a={t >= 19.6 ? st.excess.a : undefined} source={st.excess.ref} />
          <div style={rise(t, 21.6)}>
            <AskMock title={v.askCase} q={typed(st.caseQ.q, t, 22.2, 23.8)} a={t >= 24.8 ? st.caseQ.a : undefined} />
          </div>
        </div>
      </Scene>
      <Scene t={t} a={28} b={40} className="flex flex-col items-center justify-center">
        <p className="mb-6 text-center font-display text-[38px] font-semibold">{v.iso}</p>
        <div style={{ zoom: 1.16 }} className="grid w-[900px] gap-3">
          <div className="grid grid-cols-2 gap-4"><Box>{v.session} · {st.first}</Box><Box>{v.session} · {st.other.client.split(' ')[0]}</Box></div>
          <Box accent style={rise(t, 29.4)}><Lock className="h-5 w-5" />{v.server}</Box>
          <div className="grid grid-cols-2 gap-4" style={rise(t, 30.4)}>
            <Box><Database className="h-5 w-5" />{v.clientRag} · fh-client-1</Box><Box><Database className="h-5 w-5" />{v.clientRag} · {st.other.rag}</Box>
          </div>
          <Box style={rise(t, 31.4)}>{v.model}</Box>
          {t >= 33 && (
            <div className="mt-3 flex items-center gap-4 rounded-xl border border-logo-green/60 bg-success/15 px-6 py-4" style={rise(t, 33)}>
              <div>
                <p className="text-[20px] font-medium">{fill(v.canaryQ, st)}</p>
                <p className="text-[15px] text-ink-mute">{fill(v.canaryNote, st)}</p>
              </div>
              {t >= 35 && <p className="ml-auto flex items-center gap-2 text-[22px] font-semibold text-logo-green" style={rise(t, 35)}><CheckCircle2 className="h-6 w-6" />{v.canaryA}</p>}
            </div>
          )}
        </div>
      </Scene>
      <Scene t={t} a={40} b={51} className="flex items-center justify-center">
        <div style={{ zoom: 1.2 }} className="grid w-[980px] grid-cols-2 gap-6">
          <div className="rounded-2xl border border-ink-line bg-ink-soft p-7">
            <p className="mb-4 font-display text-[24px] font-semibold">{v.traceT}</p>
            <div className="space-y-2.5 font-mono text-[17px]">
              {trace.map((s, i) => <p key={s} style={rise(t, 40.8 + i * 0.7)}><span className="text-logo-green">›</span> {s}</p>)}
            </div>
          </div>
          <div className="rounded-2xl border border-ink-line bg-ink-soft p-7" style={rise(t, 44.5)}>
            <p className="mb-4 font-display text-[24px] font-semibold">{v.evalsT}</p>
            <ul className="space-y-3 text-[19px]">
              {v.evals.map((s, i) => <li key={s} className="flex items-start gap-3" style={rise(t, 45.2 + i * 0.7)}><CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-sky-300" />{s}</li>)}
            </ul>
          </div>
        </div>
      </Scene>
      <Scene t={t} a={51} b={99}><EndCard x={x} t={t} at={51.3} /></Scene>
    </Frame>
  );
}

const DUR: Record<string, number> = { film: FILM_DUR, '1': 44, '2': 68, '3': 56 };
const q = new URLSearchParams(location.search);
const vid = q.get('v') ?? '1';
const lang = (q.get('lang') === 'en' ? 'en' : 'pt') as L;
const root = createRoot(document.getElementById('stage')!);
const draw = (t: number) =>
  flushSync(() => {
    const p = { x: TXT[lang] as T, st: STORY[lang], t };
    root.render(vid === 'film' ? <Film lang={lang} st={STORY[lang]} t={t} /> : vid === '2' ? <V2 {...p} /> : vid === '3' ? <V3 {...p} /> : <V1 {...p} />);
  });
Object.assign(window, { __setT: draw, __dur: DUR[vid] });
draw(Number(q.get('t') ?? 0));
