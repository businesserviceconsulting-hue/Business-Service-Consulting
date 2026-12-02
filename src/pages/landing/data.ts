import { HERO_IMAGES } from "../../lib/heroImages";

/* =========================================================
   CONTEÚDO DO SITE (textos mantidos da versão anterior)
========================================================= */

export const WHATSAPP_NUMBER = (
  import.meta.env.VITE_WHATSAPP_NUMBER || "258873041010"
).replace(/\D/g, "");

export const CONTACTS = {
  phones: ["+258 84 550 9956", "+258 82 600 1010"],
  email: "businesserviceconsulting@gmail.com",
  address: "Matola-Fomento, próximo ao Comando Provincial",
  city: "Matola · Moçambique",
};

export const NAV_SECTIONS = [
  { id: "about", label: "Sobre" },
  { id: "services", label: "Serviços" },
  { id: "simulador", label: "Simulador" },
  { id: "process", label: "Processo" },
  { id: "cases", label: "Casos" },
  { id: "team", label: "Equipa" },
];

export interface Service {
  title: string;
  /** Título partido em linhas para o hero; a última linha fica a laranja */
  display: string[];
  desc: string;
  /** Destaque curto (retirado da descrição) */
  includesLabel: string;
  includes: string;
  image: string;
}

export const SERVICES: Service[] = [
  {
    title: "Intermediação de Crédito Bancário",
    display: ["Intermediação", "de crédito", "bancário"],
    desc: "Análise do perfil, selecção do banco mais compatível entre os parceiros e acompanhamento do processo.",
    includesLabel: "Rede de parceiros",
    includes: "5 bancos",
    image:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=1600",
  },
  {
    title: "Legalização de Empresas",
    display: ["Legalização", "de empresas"],
    desc: "Constituição, licenciamento, NUIT, UFSA e organização das obrigações fiscais e laborais.",
    includesLabel: "Inclui",
    includes: "Constituição · NUIT · UFSA",
    image:
      "https://images.pexels.com/photos/36335769/pexels-photo-36335769.jpeg?auto=compress&cs=tinysrgb&w=1600",
  },
  {
    title: "Estruturação de Projectos",
    display: ["Estruturação", "de projectos"],
    desc: "Modelação de projectos empresariais e agrários, organização de requisitos e preparação para submissão.",
    includesLabel: "Áreas",
    includes: "Empresariais · Agrários",
    image:
      "https://images.pexels.com/photos/33516344/pexels-photo-33516344.jpeg?auto=compress&cs=tinysrgb&w=1600",
  },
  {
    title: "Planos, Dossiers e Propostas",
    display: ["Planos,", "dossiers e", "propostas"],
    desc: "Planos de negócio, dossiers empresariais, apresentações, cartas e memorandos.",
    includesLabel: "Entregáveis",
    includes: "Planos · Dossiers · Memorandos",
    image:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1600",
  },
  {
    title: "Diagnóstico Operacional",
    display: ["Diagnóstico", "operacional"],
    desc: "Leitura do contexto, mapeamento de gargalos, priorização e definição de um plano de correcção.",
    includesLabel: "Resultado",
    includes: "Plano de correcção",
    image:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1600",
  },
  {
    title: "Capacitação e Formação",
    display: ["Capacitação", "e formação"],
    desc: "Formação em secretariado executivo, empreendedorismo, liderança, produtividade e gestão de stock.",
    includesLabel: "Temas",
    includes: "Liderança · Produtividade · Stock",
    image:
      "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=1600",
  },
];

export const PARTNERS = ["Bayport", "FDH", "ABSA", "FCB", "Micro Banco Atlântico"];

export const STATS = [
  { value: 200, prefix: "+", suffix: "", label: "Processos de crédito acompanhados" },
  { value: 20, prefix: "+", suffix: "", label: "Empresas legalizadas" },
  { value: 5, prefix: "", suffix: "", label: "Bancos parceiros activos" },
  { value: 5, prefix: "", suffix: "+", label: "Anos de experiência no mercado local" },
];

export const PROBLEMAS = [
  "Tem uma ideia ou necessidade operacional, mas não sabe por onde começar.",
  "Precisa de organizar documentação, processo ou dossier para avançar.",
  "Perde tempo com pedidos mal estruturados e retrabalho.",
  "Precisa de crédito bancário mas não sabe qual banco serve o seu perfil.",
  "Opera informalmente e perde oportunidades por não estar legalizado.",
];

export const RESPOSTAS = [
  "Diagnóstico rápido do contexto e do objectivo.",
  "Análise do perfil e selecção do banco mais compatível.",
  "Estruturação do pedido, da informação e dos requisitos.",
  "Preparação de documentos, planos, dossiers e materiais de suporte.",
  "Acompanhamento técnico até à entrega ou próximo passo.",
];

export const PROCESS_STEPS = [
  { title: "Diagnóstico", desc: "Compreensão do contexto, objectivo e ponto de bloqueio." },
  { title: "Estruturação", desc: "Organização da informação, documentos e prioridades." },
  { title: "Planeamento", desc: "Definição da solução, escopo, entregáveis e cronograma." },
  { title: "Execução assistida", desc: "Preparação técnica, revisão, ajustes e acompanhamento." },
  { title: "Entrega", desc: "Consolidação final, submissão e orientação para o passo seguinte." },
];

export const CASES = [
  {
    tag: "Crédito Bancário",
    title: "Funcionário público com crédito recusado",
    desc: "Cliente com processo recusado por documentação incompleta. A BSC reorganizou o dossier, identificou uma alternativa compatível com o perfil e acompanhou a nova submissão.",
    image: SERVICES[0].image,
  },
  {
    tag: "Legalização",
    title: "Empresa informal em processo de formalização",
    desc: "Negócio a operar há 3 anos sem registo. A BSC tratou da constituição, NUIT, cadastro UFSA e organização da documentação necessária à formalização.",
    image: SERVICES[1].image,
  },
  {
    tag: "Projecto Agrário",
    title: "Estruturação de projecto para financiamento",
    desc: "Apoio na estruturação documental, diagnóstico de campo e preparação dos requisitos necessários para apresentação do projecto a financiamento.",
    image: SERVICES[2].image,
  },
  {
    tag: "Capacitação",
    title: "Formação em contexto empresarial",
    desc: "Acção formativa em secretariado executivo e empreendedorismo para equipa de PME, com foco na organização dos processos internos.",
    image: SERVICES[5].image,
  },
];

export const VISION =
  "Ajudar empresas e profissionais a ganhar capacidade de execução, produtividade e formalização.";
export const MISSION =
  "Transformar necessidades empresariais em soluções claras, estruturadas e accionáveis, com acompanhamento próximo e responsabilidade de entrega.";

export const VALUES = [
  "Confiança",
  "Discrição",
  "Transparência",
  "Cooperação",
  "Disciplina",
  "Foco no resultado prático",
];

export const WHY_BSC = [
  { title: "Intermediário neutro", desc: "Trabalhamos com vários bancos parceiros e analisamos qual deles é mais compatível com o perfil apresentado." },
  { title: "Clareza operacional", desc: "Transformamos pedidos difusos em etapas compreensíveis e executáveis." },
  { title: "Força documental", desc: "Organizamos planos, dossiers, propostas e materiais de suporte com rigor." },
  { title: "Acompanhamento contínuo", desc: "O trabalho não termina no aconselhamento. Acompanhamos a execução do processo." },
  { title: "Discrição e confiança", desc: "Competência técnica, comunicação clara e tratamento responsável da informação do cliente." },
];

export const LEADER = {
  name: "Augusta Guirrugo Matuele",
  role: "PCA",
  desc: "Gestão estratégica e liderança operacional da BSC.",
};

export const TEAM = [
  { name: "Ertnia Joaquim Sitoe", role: "Assistente", desc: "Apoio operacional e acompanhamento de processos." },
  { name: "Lídia Juvenal Muiambo", role: "Secretária", desc: "Organização documental e atendimento ao cliente." },
  { name: "Custodio Massinga Junior", role: "Designer Gráfico", desc: "Comunicação visual, branding e materiais de campanha." },
  { name: "Célio da Conceição", role: "Consultor Ambiental", desc: "Consultoria técnica em projectos agrários e ambientais." },
];

export const FAQS = [
  {
    q: "Quanto tempo demora um processo de crédito bancário?",
    a: "O prazo depende do banco, do tipo de operação e da documentação apresentada. Um dossier bem estruturado tende a reduzir atrasos e retrabalho.",
  },
  {
    q: "A legalização da minha empresa começa do zero?",
    a: "Sim. Podemos acompanhar o processo desde a constituição e NUIT até ao licenciamento e organização das obrigações necessárias.",
  },
  {
    q: "Com que bancos trabalham?",
    a: "A BSC trabalha actualmente com Bayport, FDH, ABSA, FCB e Micro Banco Atlântico, analisando a compatibilidade de cada solução com o perfil do cliente.",
  },
  {
    q: "Como começo?",
    a: "Preencha o formulário ou fale directamente connosco pelo WhatsApp. A partir das informações iniciais, fazemos uma leitura do seu caso e indicamos o próximo passo.",
  },
];

export const ABOUT_BANNER = HERO_IMAGES[2];
export const ABOUT_PHOTO = HERO_IMAGES[0];

export function whatsappLink(service?: string) {
  const text = service
    ? `Olá BSC, gostaria de informações sobre ${service}`
    : "Olá BSC, gostaria de mais informações.";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
