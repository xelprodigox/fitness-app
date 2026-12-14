/*
 * Quellen für die Plan-Regeln. Dieselben Angaben stehen ausführlicher in QUELLEN.md.
 *
 * `status`:
 * - 'geprueft':   Titel, Fachzeitschrift und Kernaussage wurden über die Zusammenfassung (Abstract)
 *                 oder einen Bibliotheks-Eintrag geprüft.
 * - 'teilweise':  Es gibt die Veröffentlichung sicher, aber einzelne Details (z. B. Seiten, genaue
 *                 Zahlen) kamen nur aus Pressemitteilungen oder Zusammenfassungen anderer.
 * - 'ungeprueft': Original nicht eingesehen.
 *
 * Autoren nur mit Nachnamen, damit keine Vornamen oder Initialen erfunden werden.
 */

export type SourceStatus = 'geprueft' | 'teilweise' | 'ungeprueft';

export interface Source {
  /** Kurz, z. B. "Schoenfeld u. a. 2017" */
  short: string;
  authors: string;
  year: number;
  title: string;
  /** Zeitschrift, Band, Heft, Seiten (soweit geprüft) */
  journal: string;
  /** DOI-Link oder PubMed-Link (fehlt, wenn es keinen geprüften Link gibt) */
  link?: string;
  status: SourceStatus;
  /** Hinweis zum Status (z. B. was nicht geprüft werden konnte). */
  note?: string;
}

export const SOURCES = {
  acsm2026: {
    short: 'ACSM 2026 (Currier u. a.)',
    authors: 'Currier, D’Souza, Fiatarone Singh, Phillips',
    year: 2026,
    title:
      'ACSM Position Stand: Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews',
    journal: 'Medicine & Science in Sports & Exercise 58(4): 851–872',
    link: 'https://doi.org/10.1249/MSS.0000000000003897',
    status: 'teilweise',
    note: 'Volltext nicht eingesehen. Aussagen aus der Pressemitteilung und der Präsentation des ACSM.',
  },
  acsm2009: {
    short: 'ACSM 2009',
    authors: 'American College of Sports Medicine',
    year: 2009,
    title: 'Progression models in resistance training for healthy adults (Position Stand)',
    journal: 'Medicine & Science in Sports & Exercise 41(3): 687–708',
    link: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
    status: 'geprueft',
    note: 'Wurde 2026 durch das neue ACSM-Positionspapier ersetzt. Die App nutzt daraus nur die Regel zur Gewichtssteigerung.',
  },
  schoenfeld2017: {
    short: 'Schoenfeld u. a. 2017',
    authors: 'Schoenfeld, Ogborn, Krieger',
    year: 2017,
    title:
      'Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis',
    journal: 'Journal of Sports Sciences 35(11)',
    link: 'https://doi.org/10.1080/02640414.2016.1210197',
    status: 'geprueft',
  },
  pelland2025: {
    short: 'Pelland u. a. 2025',
    authors: 'Pelland, Remmert, Robinson, Hinson, Zourdos',
    year: 2025,
    title:
      'The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains',
    journal: 'Sports Medicine (Dezember 2025)',
    link: 'https://doi.org/10.1007/s40279-025-02344-w',
    status: 'teilweise',
    note: 'Erschienen und bei PubMed gelistet (41343037). Band und Seiten nicht geprüft; genaue Zahlen nur aus Zusammenfassungen anderer.',
  },
  refalo2023: {
    short: 'Refalo u. a. 2023',
    authors: 'Refalo, Helms, Trexler, Hamilton, Fyfe',
    year: 2023,
    title: 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis',
    journal: 'Sports Medicine 53(3): 649–665',
    link: 'https://doi.org/10.1007/s40279-022-01784-y',
    status: 'geprueft',
  },
  robinson2024: {
    short: 'Robinson u. a. 2024',
    authors: 'Robinson, Pelland, Remmert, Refalo, Jukic, Steele, Zourdos',
    year: 2024,
    title:
      'Exploring the Dose–Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions',
    journal: 'Sports Medicine 54(9): 2209–2231',
    link: 'https://doi.org/10.1007/s40279-024-02069-2',
    status: 'geprueft',
    note: 'Die Autoren nennen ihre Auswertung selbst „explorativ“ (vorläufig).',
  },
  lopez2021: {
    short: 'Lopez u. a. 2021',
    authors: 'Lopez u. a.',
    year: 2021,
    title: 'Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis',
    journal: 'Medicine & Science in Sports & Exercise 53(6): 1206–1216',
    link: 'https://doi.org/10.1249/MSS.0000000000002585',
    status: 'geprueft',
  },
  singer2024: {
    short: 'Singer u. a. 2024',
    authors: 'Singer u. a.',
    year: 2024,
    title:
      'Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy',
    journal: 'Frontiers in Sports and Active Living 6',
    link: 'https://doi.org/10.3389/fspor.2024.1429789',
    status: 'geprueft',
  },
  schoenfeld2016rest: {
    short: 'Schoenfeld u. a. 2016 (Pausen)',
    authors: 'Schoenfeld u. a.',
    year: 2016,
    title: 'Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men',
    journal: 'Journal of Strength and Conditioning Research 30(7): 1805–1812',
    link: 'https://pubmed.ncbi.nlm.nih.gov/26605807/',
    status: 'geprueft',
    note: 'Einzelne kleine Studie (21 trainierte Männer).',
  },
  helgerud2007: {
    short: 'Helgerud u. a. 2007',
    authors: 'Helgerud u. a.',
    year: 2007,
    title: 'Aerobic high-intensity intervals improve VO2max more than moderate training',
    journal: 'Medicine & Science in Sports & Exercise 39(4): 665–671',
    link: 'https://doi.org/10.1249/mss.0b013e3180304570',
    status: 'geprueft',
    note: 'Einzelne kleinere Studie mit jungen Männern.',
  },
  nedelec2012: {
    short: 'Nédélec u. a. 2012',
    authors: 'Nédélec u. a.',
    year: 2012,
    title: 'Recovery in Soccer: Part I – Post-Match Fatigue and Time Course of Recovery',
    journal: 'Sports Medicine 42(12): 997–1015',
    link: 'https://hal-insep.archives-ouvertes.fr/hal-01660950',
    status: 'teilweise',
    note: 'Nur Zusammenfassung und Auszüge eingesehen. Untersucht Fußball, nicht Padel.',
  },
  bell2023: {
    short: 'Bell u. a. 2023',
    authors: 'Bell u. a.',
    year: 2023,
    title: 'Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach',
    journal: 'Sports Medicine – Open 9: 87',
    link: 'https://doi.org/10.1186/s40798-023-00633-0',
    status: 'geprueft',
    note: 'Befragung von Trainern (Expertenmeinung), keine Studie mit Trainierenden.',
  },
  ogasawara2013: {
    short: 'Ogasawara u. a. 2013',
    authors: 'Ogasawara, Yasuda, Ishii, Abe',
    year: 2013,
    title: 'Comparison of muscle hypertrophy following 6-month of continuous and periodic strength training',
    journal: 'European Journal of Applied Physiology 113(4)',
    link: 'https://doi.org/10.1007/s00421-012-2511-9',
    status: 'geprueft',
    note: 'Kleine Studie (14 junge Männer).',
  },
  epley1985: {
    short: 'Epley 1985',
    authors: 'Epley',
    year: 1985,
    title: 'Poundage Chart. In: Boyd Epley Workout (Body Enterprises, Lincoln, Nebraska), S. 86',
    journal: 'Buch, keine Fachzeitschrift',
    status: 'ungeprueft',
    note: 'Original nicht eingesehen. Die Formel stammt aus einer Tabelle für Sportler, nicht aus einer Studie.',
  },

  /* ---------- Übungsauswahl, Dehnung, Reserve (ab Version 1.2) ---------- */
  remmert2025: {
    short: 'Remmert u. a. 2025 (Vorabversion)',
    authors: 'Remmert, Pelland, Robinson, Hinson, Zourdos',
    year: 2025,
    title: 'Is There Too Much of a Good Thing? Meta-Regressions of the Effect of Per-Session Volume on Hypertrophy and Strength',
    journal: 'SportRxiv (Vorabversion, nicht von Fachleuten begutachtet)',
    link: 'https://sportrxiv.org/index.php/server/preprint/view/537',
    status: 'teilweise',
    note: 'Nur über Zusammenfassungen und eine Pressemitteilung der Universität geprüft. Die Zahl „etwa 11 Sätze pro Einheit“ stammt von dort.',
  },
  refalo2024: {
    short: 'Refalo u. a. 2024',
    authors: 'Refalo u. a.',
    year: 2024,
    title:
      'Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals',
    journal: 'Journal of Sports Sciences 42(1): 85–101',
    link: 'https://doi.org/10.1080/02640414.2024.2321021',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet.',
  },
  maeo2023: {
    short: 'Maeo u. a. 2023',
    authors: 'Maeo u. a.',
    year: 2023,
    title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position',
    journal: 'European Journal of Sport Science 23(7)',
    link: 'https://doi.org/10.1080/17461391.2022.2100279',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet. Kleine Studie (21 Personen, 12 Wochen, ein Arm je Übung). Der Trizeps wuchs insgesamt etwa 1,4-mal so stark; diese Zahl stammt aus einer Zusammenfassung anderer.',
  },
  maeo2021: {
    short: 'Maeo u. a. 2021',
    authors: 'Maeo u. a.',
    year: 2021,
    title: 'Greater Hamstrings Muscle Hypertrophy but Similar Damage Protection after Training at Long versus Short Muscle Lengths',
    journal: 'Medicine & Science in Sports & Exercise 53(4): 825–837',
    link: 'https://pubmed.ncbi.nlm.nih.gov/33009197/',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet. Kleine Studie (20 Personen, ein Bein je Variante).',
  },
  chaves2020: {
    short: 'Chaves u. a. 2020',
    authors: 'Chaves u. a.',
    year: 2020,
    title: 'Effects of Horizontal and Incline Bench Press on Neuromuscular Adaptations in Untrained Young Men',
    journal: 'International Journal of Exercise Science 13(6): 859–872',
    link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7449336/',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet. Untrainierte junge Männer, 8 Wochen, einmal pro Woche. Unterschied nur an einer von drei Messstellen (obere Brust).',
  },
  curls2025: {
    short: 'Curl-Studie 2025 (Int J Sports Med)',
    authors: 'u. a. Nunes (vollständige Autorenliste nicht geprüft)',
    year: 2025,
    title: 'Distinct muscle growth and strength adaptations after preacher and incline biceps curls',
    journal: 'International Journal of Sports Medicine 46(5): 334–343',
    link: 'https://doi.org/10.1055/a-2517-0509',
    status: 'teilweise',
    note: 'Ergebnis aus der Zusammenfassung (63 junge Frauen). Autorenliste nicht vollständig geprüft.',
  },
  kassiano2023: {
    short: 'Kassiano u. a. 2023',
    authors: 'Kassiano, Costa, Nunes, Ribeiro, Schoenfeld, Cyrino',
    year: 2023,
    title: 'Which ROMs Lead to Rome? A Systematic Review of the Effects of Range of Motion on Muscle Hypertrophy',
    journal: 'Journal of Strength and Conditioning Research 37(5): 1135–1144',
    link: 'https://pubmed.ncbi.nlm.nih.gov/36662126/',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet.',
  },
  /* ---------- Plan „Sommer 2027“ (ab Version 2.0) ---------- */
  wolf2025: {
    short: 'Wolf u. a. 2025',
    authors: 'Wolf u. a. (vollständige Autorenliste nicht geprüft)',
    year: 2025,
    title:
      'Lengthened partial repetitions elicit similar muscular adaptations as full range of motion repetitions during resistance training in trained individuals',
    journal: 'PeerJ 13: e18904',
    link: 'https://doi.org/10.7717/peerj.18904',
    status: 'teilweise',
    note: 'Zusammenfassung über Suchergebnisse geprüft, Originalseite nicht direkt geöffnet. 30 trainierte Personen, Oberkörper, Vergleich innerhalb derselben Person.',
  },
  strey2026: {
    short: 'Strey u. a. 2026',
    authors: 'Strey, Irigoyen, McMahon, Pinto',
    year: 2026,
    title: 'Muscle hypertrophy from partial repetition at long vs. short muscle length: A systematic review and meta-analysis',
    journal: 'Sport Sciences for Health 22(1): 1–14',
    link: 'https://doi.org/10.1007/s11332-025-01586-5',
    status: 'teilweise',
    note: 'Im Plan-Dokument „Ulster-Metaanalyse“ genannt. Zusammenfassung über den Eintrag der Ulster University geprüft (8 Studien, kleiner Vorteil für Training im gedehnten Bereich). Autoren und Zeitschrift über Suchergebnisse, Originalseite nicht direkt geöffnet.',
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export const SOURCE_STATUS_LABEL: Record<SourceStatus, string> = {
  geprueft: 'geprüft',
  teilweise: 'teilweise geprüft',
  ungeprueft: 'nicht überprüft',
};
