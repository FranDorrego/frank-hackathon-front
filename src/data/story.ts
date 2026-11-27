/**
 * The walkthrough case used by the landing visuals and the videos. It mirrors the seeded demo data
 * (clients, policy numbers, clause references and excess values come from seed/policies in the
 * back repo) and eval case 01. Everything here is fictitious.
 */
export type L = 'pt' | 'en';

export type ChatItem =
  | { role: 'client' | 'agent'; text: string }
  | { role: 'tool'; text: string }
  | { role: 'photos'; text: string }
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
    caseRef: 'FH-00042',
    advisor: 'Marta Demo',
    chat: [
      { role: 'client', text: 'Olá, tive um pequeno acidente esta manhã. Bati na traseira de outro carro.' },
      { role: 'agent', text: 'Lamento, Ana. Antes de mais: há alguém ferido? Se houver, ligue já para o 112.' },
      { role: 'client', text: 'Não, estamos todos bem.' },
      { role: 'agent', text: 'Ainda bem. Onde e a que horas foi, e que danos há nos dois carros?' },
      { role: 'client', text: 'Às 08:40 na Avenida da Boavista, no Porto. O meu para-choques e um farol; o para-choques traseiro do Peugeot 208.' },
      { role: 'agent', text: 'Obrigado. Preencheram a Declaração Amigável? O seu Clio consegue circular?' },
      { role: 'client', text: 'Sim, assinámos os dois. O carro anda.' },
      { role: 'tool', text: 'consultar_poliza → AUTO-2.2' },
      { role: 'agent', text: 'Segundo a sua apólice, com a declaração assinada por ambos a regularização segue a convenção IDS [AUTO-2.2]. O seu mediador confirma. Pode enviar fotos dos danos?' },
      { role: 'photos', text: '2 fotos' },
      { role: 'agent', text: 'Recebido. Resumo: colisão traseira hoje às 08:40, Av. da Boavista, sem feridos, declaração assinada, o carro circula. Confirma que crie o caso?' },
      { role: 'client', text: 'Confirmo.' },
      { role: 'card', text: 'Caso FH-00042 criado · enviado ao seu mediador' },
    ],
    fields: [
      ['Tipo de sinistro', 'Automóvel', 0],
      ['Feridos', 'Não', 2],
      ['Data e hora', 'Hoje, 08:40', 4],
      ['Local', 'Av. da Boavista, Porto', 4],
      ['Danos', 'Para-choques e farol (Clio); para-choques traseiro (Peugeot 208)', 4],
      ['Terceiros', 'Sim · Peugeot 208', 4],
      ['Declaração amigável', 'Sim, assinada por ambos', 6],
      ['O veículo circula', 'Sim', 6],
      ['Cláusula citada', 'AUTO-2.2', 8],
      ['Fotos', '2 recebidas', 9],
    ],
    clause: {
      ref: 'AUTO-2.2',
      text: 'Nos acidentes entre dois veículos com Declaração Amigável assinada por ambos os condutores, a regularização dos danos materiais segue a convenção IDS.',
    },
    summary: 'Colisão traseira sem feridos, hoje às 08:40 na Av. da Boavista (Porto). Declaração amigável assinada. O veículo circula. 2 fotos anexadas.',
    excess: { q: 'Qual é a franquia de danos próprios?', a: '437 € por sinistro, a cargo do tomador.', ref: 'AUTO-3.2' },
    other: { client: 'Bruno Costa', rag: 'fh-client-2', canary: '437 €' },
    caseQ: { q: 'Houve terceiros envolvidos?', a: 'Sim: um Peugeot 208. A declaração amigável foi assinada pelos dois condutores.' },
  },
  en: {
    client: 'David Walsh',
    first: 'David',
    phone: '+351 910 000 004',
    car: 'VW Golf',
    plate: 'CC-22-DD',
    policy: 'AUT-2026-009931',
    insurer: 'Example Atlantic Insurance (fictitious)',
    caseRef: 'FH-00042',
    advisor: 'Marta Demo',
    chat: [
      { role: 'client', text: 'Hi, I had a small accident this morning. I hit the back of another car.' },
      { role: 'agent', text: "I'm sorry, David. First of all: is anyone hurt? If so, call 112 right now." },
      { role: 'client', text: "No, we're all fine." },
      { role: 'agent', text: 'Good. Where and when did it happen, and what is damaged on both cars?' },
      { role: 'client', text: 'At 08:40 on Avenida da Boavista, Porto. My front bumper and a headlight; the rear bumper of the Peugeot 208.' },
      { role: 'agent', text: 'Thanks. Did you both sign the accident statement? Can your Golf still be driven?' },
      { role: 'client', text: 'Yes, we both signed. The car drives.' },
      { role: 'tool', text: 'consultar_poliza → AUTO-2.2' },
      { role: 'agent', text: 'Under your policy, with the statement signed by both drivers the damage is settled under the direct settlement convention [AUTO-2.2]. Your advisor confirms. Can you send photos of the damage?' },
      { role: 'photos', text: '2 photos' },
      { role: 'agent', text: 'Got them. Summary: rear-end collision today at 08:40, Av. da Boavista, nobody hurt, statement signed, the car drives. Shall I create the case?' },
      { role: 'client', text: 'Yes, go ahead.' },
      { role: 'card', text: 'Case FH-00042 created · sent to your advisor' },
    ],
    fields: [
      ['Claim type', 'Motor', 0],
      ['Injured people', 'No', 2],
      ['Date and time', 'Today, 08:40', 4],
      ['Place', 'Av. da Boavista, Porto', 4],
      ['Damage', 'Front bumper and headlight (Golf); rear bumper (Peugeot 208)', 4],
      ['Third parties', 'Yes · Peugeot 208', 4],
      ['Accident statement', 'Yes, signed by both', 6],
      ['Car can be driven', 'Yes', 6],
      ['Clause cited', 'AUTO-2.2', 8],
      ['Photos', '2 received', 9],
    ],
    clause: {
      ref: 'AUTO-2.2',
      text: 'In accidents between two vehicles with an accident statement signed by both drivers, property damage is settled under the direct settlement convention.',
    },
    summary: 'Rear-end collision, nobody hurt, today at 08:40 on Av. da Boavista (Porto). Accident statement signed. The car drives. 2 photos attached.',
    excess: { q: 'What is the own-damage excess?', a: '€512 per claim, paid by the policyholder.', ref: 'AUTO-3.2' },
    other: { client: 'Emma Clarke', rag: 'fh-client-5', canary: '€512' },
    caseQ: { q: 'Were third parties involved?', a: 'Yes: a Peugeot 208. Both drivers signed the accident statement.' },
  },
};
