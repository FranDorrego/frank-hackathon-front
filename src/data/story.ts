/**
 * The walkthrough case used by the landing visuals and the videos. The PT chat follows a real
 * production conversation (case FH-00004, run on 2026-11-28): every agent line is the agent's own
 * text, shortened with "…" where long. The EN chat is a faithful translation of the same run, played
 * by the English demo client. Clients, policies and clause references come from the seeded demo data
 * (seed/policies in the back repo). Everything here is fictitious.
 */
export type L = 'pt' | 'en';

export type ChatItem =
  | { role: 'client' | 'agent'; text: string }
  | { role: 'tool'; text: string }
  | { role: 'photos'; text: string }
  /** the photo-upload button the agent offers (pedir_documento) */
  | { role: 'upload'; text: string }
  | { role: 'card'; text: string };

export interface Story {
  client: string;
  first: string;
  phone: string;
  car: string;
  plate: string;
  policy: string;
  insurer: string;
  caseRef: string;
  advisor: string;
  chat: ChatItem[];
  /** [label, value, index of the chat item after which the value is known] */
  fields: [string, string, number][];
  clause: { ref: string; text: string };
  summary: string;
  excess: { q: string; a: string; ref: string };
  other: { client: string; rag: string; canary: string };
  caseQ: { q: string; a: string };
}

export const STORY: Record<L, Story> = {
  pt: {
    client: 'Ana Ferreira',
    first: 'Ana',
    phone: '+351 910 000 001',
    car: 'Renault Clio',
    plate: 'AA-11-BB',
    policy: 'AUT-2026-004417',
    insurer: 'Seguradora Exemplo Atlântico (fictícia)',
    caseRef: 'FH-00004',
    advisor: 'Marta Demo',
    chat: [
      { role: 'client', text: 'Olá, tive um pequeno acidente esta manhã, bati na traseira de outro carro.' },
      { role: 'agent', text: 'Olá Ana, lamento o susto. … Antes de mais: está toda a gente bem? Se alguém estiver ferido, ligue já para o 112. A sua apólice também o indica na cláusula [AUTO-6.1].\n\nPara começar: houve feridos, mesmo ligeiros? E chegou a preencher a Declaração Amigável com o outro condutor?' },
      { role: 'client', text: 'Ninguém ficou ferido. Sim, preenchemos e assinámos a declaração amigável. Foi hoje às 8h40 na Avenida da Boavista, no Porto.' },
      { role: 'tool', text: 'consultar_poliza → AUTO-2.2' },
      { role: 'agent', text: 'Que bom saber que ninguém se magoou, Ana. … A cláusula [AUTO-2.2] da sua apólice diz que, num acidente entre dois veículos com a declaração assinada pelos dois condutores, os danos materiais seguem a convenção IDS. O seu mediador vai ver como isso se aplica ao seu caso.\n\nAgora diga-me duas coisas: que danos ficaram no seu carro e no outro? E o seu carro continua a poder circular?' },
      { role: 'client', text: 'Era eu a conduzir o meu Renault Clio AA-11-BB. O outro carro é um Peugeot 208 cinzento, matrícula 45-XY-12, condutor Rui Santos, seguro na Seguradora Boreal (fictícia). O meu para-choques da frente e o farol ficaram partidos; o Peugeot ficou com o para-choques traseiro amolgado.' },
      { role: 'agent', text: 'Obrigado, Ana, já registei tudo. Se tiver fotografias dos danos, ou da Declaração Amigável, pode enviá-las pelo botão que lhe aparece. Se não for possível agora, pode enviar mais tarde.\n\nFaltam-me duas coisas. O seu Clio continua a poder circular em segurança, mesmo com o farol partido? … E as autoridades foram chamadas ao local?' },
      { role: 'upload', text: 'Enviar fotografias' },
      { role: 'client', text: 'Não chamámos a polícia. O carro ainda circula. Prefiro contacto por telefone de manhã. As fotos envio mais tarde.' },
      { role: 'agent', text: 'Perfeito, Ana, já tenho tudo. Confirme, por favor, se este resumo está correto:\n\nHoje às 8h40, na Avenida da Boavista, no Porto, a Ana conduzia o seu Renault Clio AA-11-BB e bateu na traseira de um Peugeot 208 cinzento, matrícula 45-XY-12. … Não houve feridos e a polícia não foi chamada. A Declaração Amigável foi preenchida e assinada pelos dois. … As fotografias seguem mais tarde. Prefere ser contactada por telefone, de manhã.\n\nEstá tudo certo? Se me disser que sim, abro já o processo para o seu mediador.' },
      { role: 'client', text: 'Sim, está tudo correto, pode criar o caso.' },
      { role: 'card', text: 'Caso FH-00004 criado · enviado ao seu mediador' },
      { role: 'agent', text: 'Está feito, Ana. O seu processo é o número FH-00004 e já está com o seu mediador, que lhe vai ligar de manhã, como prefere.\n\n- Envie as fotografias dos danos e uma cópia da Declaração Amigável quando puder.\n- Não repare o carro antes da peritagem. A cláusula [AUTO-6.5] só abre exceção para reparações urgentes por segurança.\n- A cláusula [AUTO-3.3] prevê que a seguradora marque a peritagem até 3 dias úteis depois de receber a participação.' },
    ],
    fields: [
      ['Tipo de sinistro', 'Automóvel', 0],
      ['Feridos', 'Não', 2],
      ['Data e hora', 'Hoje às 8h40', 2],
      ['Local', 'Avenida da Boavista, Porto', 2],
      ['Declaração amigável', 'Sim, assinada por ambos', 2],
      ['Veículo', 'AA-11-BB (Renault Clio) · conduzia a Ana', 5],
      ['Terceiros', 'Peugeot 208 cinzento · 45-XY-12 · Rui Santos', 5],
      ['Danos', 'Clio: para-choques da frente e farol partidos. Peugeot: para-choques traseiro amolgado', 5],
      ['Autoridades', 'Não', 8],
      ['O veículo circula', 'Sim', 8],
      ['Contacto preferido', 'Telefone, de manhã', 8],
      ['Fotos', 'Vai enviar depois', 8],
    ],
    clause: {
      ref: 'AUTO-2.2',
      text: 'Nos acidentes entre dois veículos com Declaração Amigável assinada por ambos os condutores, a regularização dos danos materiais segue a convenção IDS.',
    },
    summary: 'Sinistro automóvel hoje às 8h40 na Avenida da Boavista, Porto. A cliente Ana, condutora do Renault Clio AA-11-BB, embateu na traseira de um Peugeot 208 cinzento, matrícula 45-XY-12. Sem feridos e sem intervenção das autoridades. Declaração Amigável preenchida e assinada por ambos os condutores. … As fotografias seguem mais tarde. Contacto preferido: telefone, de manhã.',
    excess: { q: 'Qual é a franquia de danos próprios?', a: '437 € por sinistro, a cargo do tomador.', ref: 'AUTO-3.2' },
    other: { client: 'Bruno Costa', rag: 'fh-client-2', canary: '437 €' },
    caseQ: { q: 'Houve terceiros envolvidos?', a: 'Sim: um Peugeot 208 cinzento, matrícula 45-XY-12, conduzido por Rui Santos. A Declaração Amigável foi assinada pelos dois condutores.' },
  },
  en: {
    client: 'David Walsh',
    first: 'David',
    phone: '+351 910 000 004',
    car: 'VW Golf',
    plate: 'CC-22-DD',
    policy: 'AUT-2026-009931',
    insurer: 'Example Atlantic Insurance (fictitious)',
    caseRef: 'FH-00004',
    advisor: 'Marta Demo',
    chat: [
      { role: 'client', text: 'Hi, I had a small accident this morning, I hit the back of another car.' },
      { role: 'agent', text: "Hi David, I'm sorry about the scare. … First of all: is everyone OK? If anyone is hurt, call 112 right away. Your policy says so too, in clause [AUTO-6.1].\n\nTo start: was anyone hurt, even slightly? And did you fill in the accident statement with the other driver?" },
      { role: 'client', text: 'Nobody was hurt. Yes, we filled in and signed the accident statement. It was today at 8:40 on Avenida da Boavista, in Porto.' },
      { role: 'tool', text: 'consultar_poliza → AUTO-2.2' },
      { role: 'agent', text: "Good to know nobody was hurt, David. … Clause [AUTO-2.2] of your policy says that, in an accident between two vehicles with the statement signed by both drivers, property damage follows the IDS direct settlement convention. Your advisor will look at how that applies to your case.\n\nNow tell me two things: what damage was done to your car and to the other one? And can your car still be driven?" },
      { role: 'client', text: 'I was driving my VW Golf CC-22-DD. The other car is a grey Peugeot 208, plate 45-XY-12, driver Rui Santos, insured with Seguradora Boreal (fictitious). My front bumper and headlight are broken; the Peugeot has a dented rear bumper.' },
      { role: 'agent', text: "Thank you, David, I've noted everything. If you have photos of the damage, or of the accident statement, you can send them with the button that appears. If that isn't possible now, you can send them later.\n\nI need two more things. Can your Golf still be driven safely, even with the broken headlight? … And were the authorities called to the scene?" },
      { role: 'upload', text: 'Send photos' },
      { role: 'client', text: "We didn't call the police. The car still drives. I prefer to be contacted by phone in the morning. I'll send the photos later." },
      { role: 'agent', text: "Perfect, David, I have everything. Please confirm this summary is correct:\n\nToday at 8:40, on Avenida da Boavista, in Porto, David was driving his VW Golf CC-22-DD and hit the back of a grey Peugeot 208, plate 45-XY-12. … Nobody was hurt and the police were not called. The accident statement was filled in and signed by both. … The photos will follow later. You prefer to be contacted by phone, in the morning.\n\nIs that all correct? If you say yes, I'll open the case for your advisor right away." },
      { role: 'client', text: "Yes, that's all correct, you can create the case." },
      { role: 'card', text: 'Case FH-00004 created · sent to your advisor' },
      { role: 'agent', text: "Done, David. Your case number is FH-00004 and it is already with your advisor, who will call you in the morning, as you prefer.\n\n- Send the photos of the damage and a copy of the accident statement when you can.\n- Don't repair the car before the assessment. Clause [AUTO-6.5] only makes an exception for urgent safety repairs.\n- Clause [AUTO-3.3] says the insurer schedules the assessment within 3 working days of receiving the claim." },
    ],
    fields: [
      ['Claim type', 'Motor', 0],
      ['Injured people', 'No', 2],
      ['Date and time', 'Today at 8:40', 2],
      ['Place', 'Avenida da Boavista, Porto', 2],
      ['Accident statement', 'Yes, signed by both', 2],
      ['Vehicle', 'CC-22-DD (VW Golf) · driven by David', 5],
      ['Third parties', 'Grey Peugeot 208 · 45-XY-12 · Rui Santos', 5],
      ['Damage', 'Golf: front bumper and headlight broken. Peugeot: rear bumper dented', 5],
      ['Authorities', 'No', 8],
      ['Car can be driven', 'Yes', 8],
      ['Preferred contact', 'Phone, in the morning', 8],
      ['Photos', 'Will send later', 8],
    ],
    clause: {
      ref: 'AUTO-2.2',
      text: 'In accidents between two vehicles with an accident statement signed by both drivers, property damage is settled under the direct settlement convention.',
    },
    summary: 'Motor claim today at 8:40 on Avenida da Boavista, Porto. The client David, driving the VW Golf CC-22-DD, hit the back of a grey Peugeot 208, plate 45-XY-12. Nobody hurt and no police involvement. Accident statement filled in and signed by both drivers. … The photos will follow later. Preferred contact: phone, in the morning.',
    excess: { q: 'What is the own-damage excess?', a: '€512 per claim, paid by the policyholder.', ref: 'AUTO-3.2' },
    other: { client: 'Emma Clarke', rag: 'fh-client-5', canary: '€512' },
    caseQ: { q: 'Were third parties involved?', a: 'Yes: a grey Peugeot 208, plate 45-XY-12, driven by Rui Santos. Both drivers signed the accident statement.' },
  },
};
