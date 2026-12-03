/**
 * "Explain it to me" library. Written by people (not AI), reviewed against primary sources listed
 * per article. Spanish is written natively, not machine-translated.
 */
import type { Locale } from "@/i18n/config";

export interface Explainer {
  slug: string;
  icon: "landmark" | "scale" | "users" | "gavel" | "timer" | "calculator";
  minutes: number;
  reviewed: string;
  sources: { label: string; url: string }[];
  related: string[];
  content: Record<Locale, { title: string; question: string; definition: string; why: string; example: string }>;
}

export const EXPLAINERS: Explainer[] = [
  {
    slug: "filibuster",
    icon: "timer",
    minutes: 2,
    reviewed: "2026-12-01",
    sources: [
      { label: "U.S. Senate: Filibuster and Cloture", url: "https://www.senate.gov/about/powers-procedures/filibusters-cloture.htm" },
      { label: "Senate Rule XXII", url: "https://www.rules.senate.gov/rules-of-the-senate" },
    ],
    related: ["house-vs-senate", "reconciliation"],
    content: {
      en: {
        title: "The filibuster",
        question: "What is a filibuster?",
        definition:
          "In the Senate, debate on most bills can continue until senators vote to end it. That vote — called cloture — needs three-fifths of the Senate, which is 60 of 100 senators. A filibuster is when a group of senators uses that rule to keep debate going and block a final vote.",
        why: "In practice, it means most bills need 60 votes to get through the Senate, not a simple majority of 51. Today a filibuster rarely involves anyone talking for hours: the threat of one is usually enough, and leaders simply schedule a cloture vote.",
        example:
          "The 60-vote rule doesn't apply to everything. In 2013 the Senate changed its rules so most presidential nominations need only a simple majority to end debate, and in 2017 it did the same for Supreme Court nominations. Budget reconciliation bills are also exempt by law.",
      },
      es: {
        title: "El filibusterismo",
        question: "¿Qué es el filibusterismo?",
        definition:
          "En el Senado, el debate sobre la mayoría de los proyectos de ley puede seguir hasta que los senadores voten para terminarlo. Esa votación —llamada «cloture» o cierre del debate— necesita tres quintas partes del Senado: 60 de 100 senadores. El filibusterismo ocurre cuando un grupo de senadores usa esa regla para alargar el debate e impedir la votación final.",
        why: "En la práctica, la mayoría de los proyectos necesitan 60 votos para avanzar en el Senado, no una mayoría simple de 51. Hoy casi nunca alguien habla durante horas: basta con la amenaza, y los líderes programan directamente una votación de cierre del debate.",
        example:
          "La regla de los 60 votos no se aplica a todo. En 2013 el Senado cambió sus normas para que la mayoría de los nombramientos presidenciales solo necesiten mayoría simple para cerrar el debate, y en 2017 hizo lo mismo con los nombramientos a la Corte Suprema. Los proyectos de reconciliación presupuestaria también están exentos por ley.",
      },
    },
  },
  {
    slug: "after-the-house-passes-a-bill",
    icon: "landmark",
    minutes: 3,
    reviewed: "2026-12-01",
    sources: [
      { label: "Congress.gov: The Legislative Process", url: "https://www.congress.gov/legislative-process" },
      { label: "H.R. 5376 (117th Congress) on Congress.gov", url: "https://www.congress.gov/bill/117th-congress/house-bill/5376/all-actions" },
    ],
    related: ["veto", "house-vs-senate", "congressional-committees"],
    content: {
      en: {
        title: "After a bill passes the House",
        question: "What happens after a bill passes the House?",
        definition:
          "It goes to the Senate, which can pass the exact same text, change it, or never take it up. Both chambers must pass identical text before a bill can go to the President. If their versions differ, they work it out — either by sending amendments back and forth or by forming a temporary conference committee.",
        why: "“Passed the House” is a real milestone, but it's only halfway. Most bills that pass one chamber never pass the other. Once both agree, the President has 10 days (not counting Sundays) to sign or veto it.",
        example:
          "The Inflation Reduction Act started as H.R. 5376, which the House passed in November 2021. In August 2022 the Senate replaced its text with a narrower version and passed it; the House then agreed to the Senate's changes, and the President signed it on August 16, 2022.",
      },
      es: {
        title: "Después de que la Cámara aprueba un proyecto",
        question: "¿Qué pasa después de que la Cámara aprueba un proyecto de ley?",
        definition:
          "Pasa al Senado, que puede aprobar exactamente el mismo texto, modificarlo o no considerarlo nunca. Ambas cámaras deben aprobar un texto idéntico antes de que el proyecto llegue al presidente. Si sus versiones son distintas, buscan un acuerdo: ya sea enviándose enmiendas de una cámara a otra o formando un comité de conferencia temporal.",
        why: "«Aprobado por la Cámara» es un hito importante, pero es solo la mitad del camino. La mayoría de los proyectos que aprueba una cámara nunca los aprueba la otra. Cuando ambas coinciden, el presidente tiene 10 días (sin contar domingos) para firmarlo o vetarlo.",
        example:
          "La Ley de Reducción de la Inflación comenzó como H.R. 5376, que la Cámara aprobó en noviembre de 2021. En agosto de 2022 el Senado reemplazó el texto por una versión más limitada y la aprobó; luego la Cámara aceptó los cambios del Senado y el presidente la firmó el 16 de agosto de 2022.",
      },
    },
  },
  {
    slug: "congressional-committees",
    icon: "users",
    minutes: 2,
    reviewed: "2026-12-01",
    sources: [
      { label: "U.S. House: Committees", url: "https://www.house.gov/committees" },
      { label: "U.S. Senate: Committees", url: "https://www.senate.gov/committees/index.htm" },
    ],
    related: ["after-the-house-passes-a-bill", "house-vs-senate"],
    content: {
      en: {
        title: "Congressional committees",
        question: "What is a congressional committee?",
        definition:
          "A committee is a smaller group of members who focus on one policy area, like agriculture, armed services, or taxes. Almost every bill is “referred” to a committee first. The committee can hold hearings, rewrite the bill in a meeting called a markup, vote to send (“report”) it to the full chamber — or simply never act on it.",
        why: "Committees are where most of the real work — and most of the stopping — happens. The large majority of bills introduced never leave committee, so “referred to committee” often means a bill is waiting, not moving.",
        example:
          "Under the Constitution, bills that raise revenue must start in the House. In practice, tax bills there go to the Committee on Ways and Means; in the Senate, they go to the Committee on Finance.",
      },
      es: {
        title: "Los comités del Congreso",
        question: "¿Qué es un comité del Congreso?",
        definition:
          "Un comité es un grupo más pequeño de legisladores que se especializa en un tema, como agricultura, fuerzas armadas o impuestos. Casi todos los proyectos se envían primero a un comité. El comité puede celebrar audiencias, reescribir el proyecto en una sesión llamada «markup», votar para enviarlo al pleno o, simplemente, no hacer nada.",
        why: "En los comités ocurre la mayor parte del trabajo… y también la mayoría de los frenos. La gran mayoría de los proyectos presentados nunca salen del comité, así que «enviado a comité» suele significar que un proyecto está en espera, no avanzando.",
        example:
          "Según la Constitución, los proyectos que recaudan ingresos deben comenzar en la Cámara de Representantes. Allí, los proyectos de impuestos van al Comité de Medios y Arbitrios (Ways and Means); en el Senado, al Comité de Finanzas.",
      },
    },
  },
  {
    slug: "house-vs-senate",
    icon: "scale",
    minutes: 2,
    reviewed: "2026-12-01",
    sources: [
      { label: "U.S. Constitution, Article I", url: "https://constitution.congress.gov/constitution/article-1/" },
      { label: "U.S. Census Bureau: 2020 Apportionment", url: "https://www.census.gov/data/tables/2020/dec/2020-apportionment-data.html" },
    ],
    related: ["filibuster", "congressional-committees"],
    content: {
      en: {
        title: "House vs. Senate",
        question: "What's the difference between the House and the Senate?",
        definition:
          "The House has 435 voting members, divided among the states by population, and every seat is up for election every two years. (D.C. and five territories each also send a delegate who can't vote on final passage.) The Senate has 100 members — two per state, no matter its size — serving six-year terms, with about a third elected every two years.",
        why: "Each chamber has its own powers. Only the House can start tax bills and impeach officials. Only the Senate confirms nominees like judges and cabinet members, approves treaties, and holds impeachment trials. And Senate rules like the filibuster mean it often moves more slowly.",
        example: "After the 2020 Census, California has 52 House members and Wyoming has 1 — but each state has exactly 2 senators.",
      },
      es: {
        title: "La Cámara y el Senado",
        question: "¿Cuál es la diferencia entre la Cámara de Representantes y el Senado?",
        definition:
          "La Cámara tiene 435 miembros con voto, repartidos entre los estados según su población, y todos los escaños se eligen cada dos años. (D.C. y cinco territorios envían además un delegado que no puede votar en la aprobación final). El Senado tiene 100 miembros —dos por estado, sin importar su tamaño— con mandatos de seis años; cada dos años se elige aproximadamente un tercio.",
        why: "Cada cámara tiene sus propios poderes. Solo la Cámara puede iniciar proyectos de impuestos y acusar a funcionarios en un juicio político. Solo el Senado confirma nombramientos como jueces y miembros del gabinete, aprueba tratados y celebra los juicios políticos. Además, reglas del Senado como el filibusterismo hacen que suela avanzar más despacio.",
        example: "Después del Censo de 2020, California tiene 52 miembros en la Cámara y Wyoming tiene 1, pero cada estado tiene exactamente 2 senadores.",
      },
    },
  },
  {
    slug: "veto",
    icon: "gavel",
    minutes: 2,
    reviewed: "2026-12-01",
    sources: [
      { label: "U.S. Senate: Vetoes", url: "https://www.senate.gov/legislative/vetoes/vetoCounts.htm" },
      { label: "U.S. Constitution, Article I, Section 7", url: "https://constitution.congress.gov/browse/article-1/section-7/" },
    ],
    related: ["after-the-house-passes-a-bill", "house-vs-senate"],
    content: {
      en: {
        title: "The veto",
        question: "What does a veto mean?",
        definition:
          "A veto is the President's refusal to sign a bill that Congress passed. The President sends it back with objections, and it doesn't become law — unless two-thirds of both the House and the Senate vote to override the veto.",
        why: "Overrides are rare because two-thirds is a high bar, so the threat of a veto shapes what Congress sends. There's also a “pocket veto”: if Congress adjourns and the President doesn't sign a bill within 10 days, it dies without a chance to override.",
        example:
          "In December 2020 the President vetoed the annual defense authorization bill. The House voted 322–87 and the Senate 81–13 to override, and it became law on January 1, 2021.",
      },
      es: {
        title: "El veto",
        question: "¿Qué significa un veto?",
        definition:
          "Un veto es cuando el presidente se niega a firmar un proyecto que aprobó el Congreso. Lo devuelve con sus objeciones y no se convierte en ley, a menos que dos tercios de la Cámara y del Senado voten para anular el veto.",
        why: "Las anulaciones son poco frecuentes porque dos tercios es un umbral alto, así que la sola amenaza de un veto influye en lo que el Congreso aprueba. También existe el «veto de bolsillo»: si el Congreso levanta sus sesiones y el presidente no firma un proyecto en 10 días, este muere sin posibilidad de anulación.",
        example:
          "En diciembre de 2020, el presidente vetó la ley anual de autorización de defensa. La Cámara votó 322 a 87 y el Senado 81 a 13 para anular el veto, y se convirtió en ley el 1 de enero de 2021.",
      },
    },
  },
  {
    slug: "reconciliation",
    icon: "calculator",
    minutes: 3,
    reviewed: "2026-12-01",
    sources: [
      { label: "Congressional Research Service: The Budget Reconciliation Process", url: "https://crsreports.congress.gov/product/pdf/R/R44058" },
      { label: "H.R. 1 (119th Congress) on Congress.gov", url: "https://www.congress.gov/bill/119th-congress/house-bill/1" },
    ],
    related: ["filibuster", "house-vs-senate"],
    content: {
      en: {
        title: "Budget reconciliation",
        question: "How does reconciliation work?",
        definition:
          "Reconciliation is a special process for bills that change federal spending, taxes, or the debt limit. First, Congress passes a budget resolution that instructs committees to make specific changes. The bill that follows can pass the Senate with a simple majority, because debate is capped at 20 hours — so it can't be filibustered.",
        why: "It's one of the few ways to pass major legislation in the Senate without 60 votes, which is why both parties have used it for big priorities. The trade-off: under the “Byrd rule,” everything in the bill must mainly affect the budget, so many policy ideas get removed.",
        example:
          "Reconciliation was used for the Tax Cuts and Jobs Act in 2017, the American Rescue Plan Act in 2021, and H.R. 1 of the 119th Congress, which became law on July 4, 2025.",
      },
      es: {
        title: "La reconciliación presupuestaria",
        question: "¿Cómo funciona la reconciliación?",
        definition:
          "La reconciliación es un procedimiento especial para proyectos que cambian el gasto federal, los impuestos o el límite de deuda. Primero, el Congreso aprueba una resolución presupuestaria que indica a los comités qué cambios hacer. El proyecto que resulta puede aprobarse en el Senado por mayoría simple, porque el debate está limitado a 20 horas y, por eso, no se puede bloquear con el filibusterismo.",
        why: "Es una de las pocas maneras de aprobar leyes importantes en el Senado sin 60 votos, y por eso ambos partidos la han usado para sus grandes prioridades. La contrapartida: según la «regla Byrd», todo lo que incluya el proyecto debe afectar principalmente al presupuesto, así que muchas propuestas quedan fuera.",
        example:
          "Se usó la reconciliación para la Ley de Recortes de Impuestos y Empleos de 2017, el Plan de Rescate Estadounidense de 2021 y el H.R. 1 del 119.º Congreso, que se convirtió en ley el 4 de julio de 2025.",
      },
    },
  },
];

export const getExplainer = (slug: string) => EXPLAINERS.find((e) => e.slug === slug);
