/**
 * All portfolio content lives here. UI components and canvas code only read it.
 *
 * Filled from amal's CV and GitHub (2026-12-17). Anything still marked TODO(amal)
 * needs a detail only amal knows.
 */

/* ------------------------------------------------------------------ */
/* Schemas                                                             */
/* ------------------------------------------------------------------ */

export type PillarId = "ai" | "security" | "creative";

export interface ProfileLinks {
  /** Path or URL to the CV PDF, e.g. "/cv.pdf" (file goes in /public). */
  cv: string;
  github: string;
  linkedin: string;
  email: string;
}

export interface Profile {
  name: string;
  role: string;
  focus: readonly string[];
  headline: string;
  summary: string;
  location: string;
  availability: string;
  links: ProfileLinks;
}

export interface ProjectLinks {
  repo?: string;
  demo?: string;
  caseStudy?: string;
}

/** The long version of a project, shown on its own page at /projects/<id>. */
export interface CaseStudy {
  role: string;
  /** e.g. "6 weeks" or "Sep - Dec 2025". */
  duration?: string;
  team?: string;
  /** The problem in two or three sentences: who had it and why it mattered. */
  problem: string;
  approach: readonly string[];
  /** Outcomes, with numbers where you have them. */
  results: readonly string[];
  learned: readonly string[];
}

export interface Project {
  id: string;
  title: string;
  pillar: PillarId;
  /** One line a recruiter can scan in two seconds. */
  summary: string;
  highlights: readonly string[];
  stack: readonly string[];
  year?: string;
  links: ProjectLinks;
  /** Add one to give the project its own case study page. */
  caseStudy?: CaseStudy;
}

export interface SkillGroup {
  label: string;
  items: readonly string[];
}

export interface TechnicalPillar {
  id: PillarId;
  title: string;
  blurb: string;
  groups: readonly SkillGroup[];
}

/** One stop on the journey: a degree, a job, an internship, a club role. */
export interface TimelineEntry {
  id: string;
  kind: "education" | "experience" | "community";
  title: string;
  org: string;
  place?: string;
  /** Free text, e.g. "2023" or "Sep 2023". Leave out if unknown. */
  start?: string;
  /** Leave empty for "Present". */
  end?: string;
  points: readonly string[];
}

/** A certification, award or competition result. */
export interface Credential {
  id: string;
  kind: "certification" | "award" | "competition";
  title: string;
  issuer: string;
  /** Leave out if unknown. */
  year?: string;
  /** Link to the credential or result, if there is one. */
  url?: string;
}

/** A post, talk or CTF write-up. */
export interface Writing {
  id: string;
  title: string;
  /** e.g. "CTF write-up", "Article", "Talk". */
  kind: string;
  date: string;
  url: string;
  blurb: string;
}

/** A short recommendation from a teacher, teammate or manager (with their permission). */
export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  url?: string;
}

export interface SpokenLanguage {
  name: string;
  level: string;
}

/** Site-wide facts used for search engines and link previews. */
export interface SiteMeta {
  /** The address the site is published at (no trailing slash). */
  url: string;
  /** Short line shown on the link preview image. */
  tagline: string;
  keywords: readonly string[];
}

/** A rectangle in the diorama's 320x180 logical pixel space. */
export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type HotspotAction =
  | { type: "scroll"; targetId: string }
  | { type: "tooltip" }
  | { type: "purr" }
  | { type: "audio" }
  | { type: "theme" }
  /** Flip to the next record in the crate by the turntable. */
  | { type: "flip" }
  /** Sit on the desk chair (in the game) and spin it. */
  | { type: "sit" };

export interface DioramaHotspot {
  id: string;
  label: string;
  tooltip: string;
  /** Extra line shown while the hotspot's toggle is on (e.g. audio playing). */
  activeTooltip?: string;
  ariaLabel: string;
  rect: PixelRect;
  action: HotspotAction;
  /** Lines shown in the in-game dialogue box when the object is used. */
  dialogue?: readonly string[];
}

export interface DialogueScript {
  speaker: string;
  lines: readonly string[];
}

/**
 * Scene layers, back to front. Leave `src` empty to use the built-in
 * procedural placeholder; set it (e.g. "/assets/diorama/desk.png", a 640x360
 * transparent PNG) to draw your own art instead.
 */
export type DioramaLayerId =
  | "room"
  | "botanical"
  | "terrarium"
  | "desk"
  | "turntable"
  | "cat"
  | "decor";

/** Pieces of amal's own pixel art drawn into the room (PNG, 1 image pixel = 1 canvas pixel). */
export type DecorArtId = "poster" | "crest" | "album" | "cat" | "treat" | "plush" | "sword" | "crate" | "turtle";

export interface DioramaLayer {
  id: DioramaLayerId;
  src?: string;
}

/**
 * Your playable avatar. Leave `src` empty to use the grey placeholder figure.
 *
 * Sprite sheet layout (PNG in /public/assets/diorama/, drawn at the canvas's
 * 640x360 resolution):
 * - each frame is frameW x frameH pixels (default 32x48), feet at the bottom centre
 * - rows, top to bottom: facing down, left, right, up
 * - column 0 is standing still, columns 1..walkFrames are the walk cycle
 */
export interface AvatarConfig {
  src?: string;
  frameW: number;
  frameH: number;
  walkFrames: number;
  /** Starting position of the avatar's feet. */
  spawn: { x: number; y: number };
}

export interface DioramaConfig {
  width: 320;
  height: 180;
  caption: string;
  avatar: AvatarConfig;
  layers: readonly DioramaLayer[];
  /**
   * amal's pixel art, by slot. Sizes in real pixels (the canvas is 640x360):
   * poster 44x38 (face crop; poster-full.png is the whole image), crest 25x36 (crest-full.png is 50x72),
   * album 29x29, sleeping cat about 28x20, treat about 33x19.
   * Remove an entry to fall back to the procedural placeholder.
   */
  art: Partial<Record<DecorArtId, string>>;
  hotspots: readonly DioramaHotspot[];
  /**
   * The record crate: one song per record, in the same order as the covers in art.crate.
   * Each entry is a Spotify track id (the part after open.spotify.com/track/). The song
   * plays through Spotify's official embedded player, only after the visitor presses play.
   */
  records: readonly string[];
  /** Shown once every hotspot has been discovered. */
  completion: DialogueScript;
  /** Shown when the secret code (up up down down left right left right B A) is entered. */
  secret: DialogueScript;
}

export interface SectionCopy {
  eyebrow: string;
  title: string;
  intro: string;
}

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

export const profile: Profile = {
  name: "Amal Bouden",
  role: "Applied Computer Engineering student · ENISO",
  focus: ["Cybersecurity", "AI", "Full-stack"],
  headline: "I build secure, intelligent software, and I learn fast.",
  summary:
    "Second-year engineering student in Applied Computer Science at ENISO (Sousse), into cybersecurity and smart, connected systems: AI, IoT and full-stack development. Treasurer of the ENISO CyberGuards security club, I'm preparing for CompTIA Security+ (exam planned March 2027) and I design software with security built in: JWT authentication, role-based access control and zoned network architecture.",
  location: "Tunisia · open to remote & on-site",
  availability: "Open to internships",
  links: {
    cv: "/cv-en.pdf", // French version: /cv.pdf (used on /fr)
    github: "https://github.com/amal-bouden",
    // TODO(amal): paste your LinkedIn profile URL (the CV only links to linkedin.com).
    linkedin: "https://www.linkedin.com/",
    email: "amal.bouden@eniso.u-sousse.tn",
  },
};

export const sections = {
  projects: {
    eyebrow: "Rec. 01 / Work",
    title: "Featured Engineering Work",
    intro: "Selected projects across AI, security and creative development.",
  },
  pillars: {
    eyebrow: "Rec. 03 / Skills",
    title: "Technical Pillars",
    intro: "Three disciplines, one engineering mindset.",
  },
  journey: {
    eyebrow: "Rec. 02 / Journey",
    title: "Experience & Education",
    intro: "Where I've studied, worked and practised, plus the certificates to back it up.",
  },
  contact: {
    eyebrow: "Rec. 04 / Contact",
    title: "Let's build something.",
    intro:
      "Recruiting for an internship or junior role? My inbox is open and I reply quickly.",
  },
} satisfies Record<string, SectionCopy>;

/** LinkedIn buttons stay hidden until links.linkedin is a real profile URL (not the bare linkedin.com). */
export const hasLinkedIn = !/linkedin\.com\/?$/.test(profile.links.linkedin);

/**
 * TODO(amal): replace the site address once you have a domain (used for search engines and
 * link previews when someone shares your portfolio).
 */
export const site: SiteMeta = {
  url: "https://amal-bouden-portfolio-six.vercel.app",
  tagline: "Cybersecurity · AI · Full-stack",
  keywords: ["Amal Bouden", "portfolio", "computer engineering", "AI", "machine learning", "cybersecurity", "full-stack", "ENISO", "Security+", "internship"],
};

/**
 * Experience and education, newest first.
 * From amal's CV. TODO(amal): add the year you joined CyberGuards (start).
 */
export const timeline: readonly TimelineEntry[] = [
  {
    id: "consomed",
    kind: "experience",
    title: "Engineering intern",
    org: "CONSOMED (medical supplies)",
    place: "Tunisia",
    start: "Summer 2026",
    end: "Summer 2026",
    points: [
      "Built InstaMaintenance, a full-stack app that digitizes maintenance work: FastAPI backend with JWT and 4-role access control, React dashboard, PDF work orders; 164 real machines imported",
      "Built InstaProcure, a production-grade Python backend that automates equipment purchase decisions: PDF extraction, weighted multi-criteria scoring, Excel export",
      "Wrote the internship report in LaTeX",
    ],
  },
  {
    id: "eniso",
    kind: "education",
    title: "Engineering degree, Applied Computer Science (2nd year)",
    org: "École Nationale d'Ingénieurs de Sousse (ENISO)",
    place: "Sousse",
    start: "2025",
    points: ["Cybersecurity, networks, AI and software engineering projects"],
  },
  {
    id: "cyberguards",
    kind: "community",
    title: "Treasurer",
    org: "ENISO CyberGuards (cybersecurity club)",
    points: ["Also active in IEEE ENISO Student Branch, ACM ENISO Chapter, ENISO Team Robotics and Orange Digital Center"],
  },
  {
    id: "ipeib",
    kind: "education",
    title: "Preparatory classes, Mathematics-Physics (MP)",
    org: "Institut Préparatoire aux Études d'Ingénieurs de Bizerte (IPEIB)",
    place: "Bizerte",
    start: "2023",
    end: "2025",
    points: ["Two years of intensive maths and physics before engineering school"],
  },
];

/**
 * Certifications, awards and competition results.
 * From amal's CV. TODO(amal): add the year of each one (and a link to verify it, if there is one).
 */
export const credentials: readonly Credential[] = [
  { id: "secplus", kind: "certification", title: "CompTIA Security+ (in preparation, exam planned March 2027)", issuer: "CompTIA" },
  { id: "gomycode", kind: "certification", title: "Cybersecurity certificate", issuer: "GoMyCode" },
  { id: "nvidia-dli", kind: "certification", title: "Fundamentals of Deep Learning", issuer: "NVIDIA Deep Learning Institute" },
  { id: "midnight-ai", kind: "competition", title: "Midnight AI Hackathon: 4th place", issuer: "Midnight AI" },
  { id: "udemy-java", kind: "certification", title: "Java programming fundamentals", issuer: "Udemy" },
];

/**
 * The short "about" block under the hero.
 * From amal's CV; "learning" is a guess (TODO(amal)).
 */
export const about = {
  now: [
    "Second year of engineering school at ENISO, Applied Computer Science",
    "Treasurer of ENISO CyberGuards, the school's cybersecurity club",
    "Looking for my next internship in security, AI or full-stack",
  ],
  // TODO(amal): what you're learning right now
  learning: ["Network security and ISO 27001", "Multi-agent AI systems", "Android with Kotlin & Jetpack Compose"],
  languages: [
    { name: "Arabic", level: "Native" },
    { name: "English", level: "C1" },
    { name: "French", level: "B2" },
  ] satisfies SpokenLanguage[],
};

/**
 * Posts, talks and CTF write-ups. The section stays hidden while this list is empty.
 * Example: { id: "ctf-1", title: "...", kind: "CTF write-up", date: "2026", url: "https://...", blurb: "..." }
 */
export const writing: readonly Writing[] = [];

/**
 * Recommendations. The section stays hidden while this list is empty. Only add quotes
 * people agreed to share, with their real name and role.
 */
export const testimonials: readonly Testimonial[] = [];

export const pillarLabels: Record<PillarId, string> = {
  ai: "AI",
  security: "Cybersecurity",
  creative: "Full-stack",
};

export const projects: readonly Project[] = [
  {
    id: "instamaintenance",
    title: "InstaMaintenance",
    pillar: "security",
    summary: "Full-stack maintenance management app built for CONSOMED during my internship.",
    highlights: [
      "FastAPI backend with JWT auth and access control for 4 roles",
      "Breakdown lifecycle: declare, diagnose, log and close interventions",
      "React dashboard with Chart.js, PDF work orders and Excel import/export; 164 real machines imported",
    ],
    stack: ["FastAPI", "Python", "React", "Vite", "Tailwind CSS", "Chart.js"],
    year: "2026",
    links: { repo: "https://github.com/amal-bouden/InstaMaintenance" },
    caseStudy: {
      role: "Engineering intern: backend, frontend and data import",
      duration: "Summer 2026 internship",
      problem:
        "CONSOMED tracked machine breakdowns on paper and spreadsheets, so nobody had a live view of what was broken, who was on it and how long repairs took.",
      approach: [
        "Designed a FastAPI + SQLModel backend with JWT authentication and role-based access for 4 roles",
        "Modelled the full intervention lifecycle: declaration, troubleshooting, diagnostic log and closing",
        "Built a React/Vite/Tailwind frontend with role-based routing and a Chart.js dashboard",
        "Generated PDF work orders and imported the real machine list from the company's Excel tracking file",
      ],
      results: ["164 real machines imported", "Maintenance requests tracked end to end in one place"],
      learned: ["Designing access control around real job roles", "Turning messy spreadsheets into clean data"],
    },
  },
  {
    id: "datasheet-agents",
    title: "Datasheet Multi-Agent System",
    pillar: "ai",
    summary: "Agents that search for product datasheets, extract their data and grade the results.",
    highlights: [
      "Multiple cooperating agents: search, extraction and quality evaluation",
      "Works for any type of product",
      "Built as a two-person team on GitHub",
    ],
    stack: ["Python", "LLM agents"],
    year: "2026",
    links: {},
  },
  {
    id: "agriscan",
    title: "AgriScan",
    pillar: "ai",
    summary: "Cross-platform app that detects plant diseases in real time for early diagnosis.",
    highlights: [
      "Computer-vision model running behind a mobile app",
      "Real-time detection from the phone camera",
      "Python backend serving the predictions",
    ],
    stack: ["Flutter", "Computer vision", "Python"],
    year: "2026",
    links: { repo: "https://github.com/amal-bouden/AgriScanFinal" },
  },
  {
    id: "multi-zone-network",
    title: "Multi-Zone Network Infrastructure",
    pillar: "security",
    summary: "A segmented network: Internet perimeter, DMZ and a protected LAN.",
    highlights: [
      "Zone design separating public services from the internal network",
      "Addressing plan and routing tables",
      "Full topology diagram",
    ],
    stack: ["Network security", "DMZ", "Routing"],
    year: "2026",
    links: {},
  },
  {
    id: "wingit",
    title: "Wingit",
    pillar: "creative",
    summary: "Offline-first Android budgeting app: budget so you don't wing it.",
    highlights: [
      "Monthly budgets, bills with reminders and savings goals",
      "Offline first with Room, synced to the cloud with Supabase",
      "English, French and Arabic (right-to-left), light and dark mode",
    ],
    stack: ["Kotlin", "Jetpack Compose", "Room", "Supabase"],
    year: "2026",
    links: { repo: "https://github.com/amal-bouden/wingit" },
    caseStudy: {
      role: "Solo: design and development",
      problem:
        "Most budgeting apps feel like spreadsheets. Wingit aims to make keeping a budget quick, a little playful, and usable without a connection.",
      approach: [
        "Native Android with Kotlin and Jetpack Compose",
        "Offline first: Room on the device, synced to Supabase in the cloud",
        "Plan tab with category limits, bills with reminder notifications and savings goals with automatic monthly saving",
        "History with search, filters, editing, swipe to delete and CSV export; stats by day, week and month",
        "Playful touches: a spending 'vibe check' and an 'ant of the week' mascot",
      ],
      results: ["Three languages including Arabic right-to-left", "Light and dark mode and a reduce-motion option"],
      learned: ["Designing for offline first and sync", "Localizing for right-to-left layouts"],
    },
  },
  {
    id: "revelio",
    title: "REVELIO",
    pillar: "creative",
    summary: "Cinematic driver-assistance (ADAS) dashboard with a 360° radar and live telemetry.",
    highlights: [
      "360° radar showing four ultrasonic sensors in real time",
      "WebSocket telemetry from a Node.js physics simulator",
      "Steering advisor with voice guidance and parking detection",
    ],
    stack: ["React", "Vite", "Node.js", "WebSockets", "Framer Motion"],
    year: "2026",
    links: { repo: "https://github.com/amal-bouden/REVELIO" },
  },
  {
    id: "eniso-cyberguards",
    title: "ENISO CyberGuards website",
    pillar: "security",
    summary: "The website of my school's cybersecurity club.",
    highlights: ["Built with Next.js and TypeScript", "Deployed on Vercel"],
    stack: ["Next.js", "TypeScript"],
    year: "2026",
    links: { demo: "https://eniso-cyberguards.vercel.app" },
  },
  {
    id: "smart-bag",
    title: "Smart Bag",
    pillar: "creative",
    summary: "IoT prototype: a connected bag with sensors and a mobile app for real-time tracking.",
    highlights: ["Sensors and wireless link between hardware and app", "Flutter mobile app with live tracking"],
    stack: ["Embedded systems", "Flutter", "IoT"],
    links: {},
  },
];

export const pillars: readonly TechnicalPillar[] = [
  {
    id: "security",
    title: "Cybersecurity",
    blurb: "Security built in from the first line, not bolted on.",
    groups: [
      { label: "Certificates", items: ["GoMyCode Cybersecurity", "CompTIA Security+ (in preparation)"] },
      { label: "Practice", items: ["Network zoning & DMZ", "JWT", "RBAC", "ISO 27001 basics"] },
      { label: "Systems", items: ["Linux (Kali, Ubuntu)", "Windows", "Git"] },
    ],
  },
  {
    id: "ai",
    title: "AI & Data",
    blurb: "Smart systems that see, read and decide.",
    groups: [
      { label: "Languages", items: ["Python", "C", "Java"] },
      { label: "Work", items: ["Multi-agent systems", "Computer vision", "Deep learning (NVIDIA DLI)"] },
      { label: "Databases", items: ["PostgreSQL", "MongoDB", "Firebase Realtime DB"] },
    ],
  },
  {
    id: "creative",
    title: "Full-stack & Mobile",
    blurb: "Interfaces with craft, backed by solid APIs.",
    groups: [
      { label: "Web", items: ["React", "Tailwind CSS", "JavaScript", "HTML/CSS", "Next.js"] },
      { label: "Backend", items: ["FastAPI", "Django", "Node.js"] },
      { label: "Mobile & IoT", items: ["Flutter", "Kotlin", "Embedded systems"] },
    ],
  },
];

export const diorama: DioramaConfig = {
  width: 320,
  height: 180,
  caption: "or click anything in the room behind this page",
  avatar: {
    /** amal's avatar: curly hair, glasses, charcoal zip jacket. Rows: down, left, right, up; columns: idle + 2 walk frames. */
    src: "/assets/diorama/avatar/amal.png",
    frameW: 24,
    frameH: 36,
    walkFrames: 2,
    spawn: { x: 112, y: 110 },
  },
  layers: [
    { id: "room" },
    { id: "botanical" },
    { id: "terrarium" },
    { id: "desk" },
    { id: "turntable" },
    { id: "cat" },
    { id: "decor" },
  ],
  art: {
    poster: "/assets/diorama/decor/poster.png",
    crest: "/assets/diorama/decor/crest.png",
    album: "/assets/diorama/decor/album.png",
    cat: "/assets/diorama/decor/cat.png",
    treat: "/assets/diorama/decor/treat.png",
    plush: "/assets/diorama/decor/plush.png",
    turtle: "/assets/diorama/decor/turtle.png",
    sword: "/assets/diorama/decor/sword.png",
    /** Record crate: amal's fifteen pixel covers side by side, 22x22 px each (two artists). */
    crate: "/assets/diorama/decor/crate.png",
  },
  // amal picked the most popular song of each album (2026-12-16), in cover order.
  records: [
    "5SkRLpaGtvYPhw02vZhQQ9",
    "1PS1QMdUqOal0ai3Gt7sDQ",
    "0j2T0R9dR9qdJYsB7ciXhf",
    "4EWCNWgDS8707fNSZ1oaA5",
    "2gZUPNdnz5Y45eiGxpHGSc",
    "3sNVsP50132BTNlImLx70i",
    "4KW1lqgSr8TKrvBII0Brf8",
    "3qnoOm4fwZPBS116f5hpgF",
    "4RVbK6cV0VqWdpCDcx3hiT",
    "4f8Mh5wuWHOsfXtzjrJB3t",
    "6jbYpRPTEFl1HFKHk1IC0m",
    "04QTBqa3IA4ZAKEuqRPzEH",
    "4bEcoz1OcfMgUbp2ft8ieQ",
    "3EG9FJ0ToLfgnc1IG2Z1wz",
    "2CnrJj6Jz4vSe5E1hsWtpg",
  ],
  hotspots: [
    {
      id: "plushie",
      label: "Plushie",
      tooltip: "Blue hair, red eyes, zero expression.",
      ariaLabel: "A small plushie with blue hair sitting on the shelf",
      rect: { x: 40, y: 32, w: 11, h: 17 },
      action: { type: "tooltip" },
      dialogue: [
        "A small plushie with blue hair and a perfectly calm face.",
        "Whatever happens, it does not react. Some people find that comforting.",
        "Whoever owns it has a soft spot for very serious stories about very large robots.",
      ],
    },
    {
      id: "toy-sword",
      label: "Toy sword",
      tooltip: "Purple, blocky, suspiciously sharp for a toy.",
      ariaLabel: "A blocky purple toy sword leaning against the shelf",
      rect: { x: 50, y: 42, w: 9, h: 10 },
      action: { type: "tooltip" },
      dialogue: [
        "A purple sword made of perfect little cubes.",
        "Some worlds are built one block at a time. This one came from a very deep mine.",
      ],
    },
    {
      id: "anime-poster",
      label: "Poster",
      tooltip: "She looks annoyed. She has her reasons.",
      ariaLabel: "Small poster of a dark-haired girl pulling a face",
      rect: { x: 26, y: 13, w: 13, h: 44 },
      action: { type: "tooltip" },
      dialogue: [
        "A small poster, half in shadow. Arms crossed, tongue out.",
        "Whoever pinned it here has watched her story more than once.",
        "Someone in this room cares a lot about how a scene is shot.",
      ],
    },
    {
      id: "football-scarf",
      label: "Crest",
      tooltip: "White, gold, a crown on top.",
      ariaLabel: "A white and gold crest with a crown, hanging on the wall",
      rect: { x: 59, y: 12, w: 11, h: 40 },
      action: { type: "tooltip" },
      dialogue: [
        "A crowned crest, white and gold, a little faded at the edges.",
        "On certain weeknights this room gets very, very loud.",
        "Those nights never get double-booked.",
      ],
    },
    {
      id: "football",
      label: "Ball",
      tooltip: "Scuffed. Not from indoors. Probably.",
      ariaLabel: "A scuffed ball on the floor",
      rect: { x: 62, y: 48, w: 13, h: 13 },
      action: { type: "tooltip" },
      dialogue: [
        "A scuffed ball. Strictly nothing near the monitors.",
        "...Mostly.",
      ],
    },
    {
      id: "cake-stand",
      label: "Treat on the desk",
      tooltip: "Still warm. Nobody bought this.",
      ariaLabel: "A layered chocolate treat on a plate at the corner of the desk",
      rect: { x: 120, y: 48, w: 22, h: 15 },
      action: { type: "tooltip" },
      dialogue: [
        "Layers of chocolate and cream, a little uneven. That's how you know.",
        "There's flour on the edge of the table. And on the keyboard.",
        "Somewhere in this room, a jar of dough is slowly rising.",
      ],
    },
    {
      id: "hiking-gear",
      label: "Boots",
      tooltip: "The mud hasn't dried yet.",
      ariaLabel: "Muddy boots and a backpack by the wall",
      rect: { x: 25, y: 145, w: 22, h: 25 },
      action: { type: "tooltip" },
      dialogue: [
        "Muddy boots and a half-packed bag.",
        "The mud is from somewhere far up, with no signal at all.",
        "Hard problems get carried out there. They come back solved.",
      ],
    },
    {
      id: "window",
      label: "Window",
      tooltip: "Open the curtains and let the day in.",
      activeTooltip: "Daylight. Draw the curtains to bring the night back.",
      ariaLabel: "Window: switch between day and night",
      rect: { x: 72, y: 8, w: 46, h: 42 },
      action: { type: "theme" },
    },
    {
      id: "floor-lamp",
      label: "Floor lamp",
      tooltip: "It only bothers to glow after sunset.",
      ariaLabel: "Floor lamp",
      rect: { x: 44, y: 126, w: 28, h: 42 },
      action: { type: "tooltip" },
      dialogue: [
        "A floor lamp with very strong opinions about daylight.",
        "It clocks in at sunset and naps all day. Try the window.",
      ],
    },
    {
      id: "desk-workstation",
      label: "Work monitor",
      tooltip: "One pane writes code, the other pokes holes in it.",
      ariaLabel: "Work monitor with a code editor and a terminal: open projects",
      rect: { x: 116, y: 22, w: 50, h: 47 },
      action: { type: "scroll", targetId: "projects" },
      dialogue: [
        "A code editor on one side, a dark terminal on the other. Something is always running.",
        "Pulling up the project archive...",
      ],
    },
    {
      id: "desk-chair",
      label: "Desk chair",
      tooltip: "It spins. Of course it spins.",
      activeTooltip: "◀ ▶ spin · Space big push · E stand up",
      ariaLabel: "Desk chair: sit down and spin",
      rect: { x: 155, y: 70, w: 20, h: 16 },
      action: { type: "sit" },
    },
    {
      id: "gaming-monitor",
      label: "Second monitor",
      tooltip: "Paused mid-round. The headset is still warm.",
      ariaLabel: "Second monitor with a paused game and a voice chat",
      rect: { x: 166, y: 22, w: 48, h: 47 },
      action: { type: "tooltip" },
      dialogue: [
        "A round paused at the worst possible moment. A voice chat blinks in the corner.",
        "The left screen is for work. This one trains reflexes. That counts too.",
      ],
    },
    {
      id: "turtle-terrarium",
      label: "Terrarium",
      tooltip: "Resident Turtle: Head of QA & Patience",
      ariaLabel: "Turtle terrarium: Resident Turtle, Head of QA and Patience",
      rect: { x: 28, y: 61, w: 54, h: 35 },
      action: { type: "tooltip" },
      dialogue: [
        "The Resident Turtle inspects you slowly. Very slowly.",
        "Head of QA & Patience. Nothing ships until the turtle approves.",
      ],
    },
    {
      id: "sleeping-cat",
      label: "Sleeping cat",
      tooltip: "Tower Familiar: Senior Bug Hunter",
      ariaLabel: "Sleeping cat: Tower Familiar, Senior Bug Hunter. Activate to hear a purr.",
      rect: { x: 146, y: 118, w: 32, h: 22 },
      action: { type: "purr" },
      dialogue: ["Prrrrr... The Tower Familiar, Senior Bug Hunter, refuses to wake up."],
    },
    {
      id: "botanical-shelf",
      label: "Shelf",
      tooltip: "Lilies, pothos and a purple stone that hums.",
      ariaLabel: "Shelf with lilies, pothos and a purple geode",
      rect: { x: 212, y: 6, w: 84, h: 42 },
      action: { type: "tooltip" },
      dialogue: [
        "Lilies, glowing softly in the dark. Someone waters these very carefully.",
        "In the middle, a purple geode. It hums when the code compiles first try.",
        "The pothos runs on low light and coffee.",
      ],
    },
    {
      id: "record-crate",
      label: "Record crate",
      tooltip: "Fifteen records, two artists, every mood in between. Press E to dig in.",
      ariaLabel: "A crate of records next to the turntable: flip through them and play one",
      rect: { x: 260, y: 126, w: 14, h: 25 },
      action: { type: "flip" },
    },
    {
      id: "turntable",
      label: "Turntable",
      tooltip: "A record waits on the platter. Click to play a lo-fi loop (muted by default).",
      activeTooltip: "Spinning a soft lo-fi loop. Click again to stop.",
      ariaLabel: "Turntable: toggle ambient audio, off by default",
      rect: { x: 232, y: 90, w: 58, h: 36 },
      action: { type: "audio" },
    },
  ],
  completion: {
    speaker: "The Study",
    lines: [
      "Every corner of the study has been explored.",
      "The lilies bloom in your honour. Thanks for visiting!",
    ],
  },
  secret: {
    speaker: "???",
    lines: [
      "The Tower Familiar opens one eye... then the other.",
      "It has decided you are worth following.",
    ],
  },
};

/** Interface labels (buttons, nav, accessibility text). */
/** Command palette (Ctrl+K / Cmd+K): quick navigation for anyone in a hurry. */
export type CommandAction =
  | { type: "scroll"; targetId: string }
  | { type: "link"; href: string; external?: boolean }
  | { type: "play" }
  | { type: "theme" };

export interface Command {
  id: string;
  label: string;
  group: string;
  hint?: string;
  /** Extra search words. */
  keywords?: string;
  action: CommandAction;
}

export const commands: readonly Command[] = [
  { id: "go-projects", group: "Go to", label: "Featured projects", keywords: "work portfolio case studies", action: { type: "scroll", targetId: "projects" } },
  { id: "go-journey", group: "Go to", label: "Experience & education", keywords: "journey timeline school internship certifications awards", action: { type: "scroll", targetId: "journey" } },
  { id: "go-about", group: "Go to", label: "About", keywords: "now learning languages", action: { type: "scroll", targetId: "about" } },
  { id: "go-skills", group: "Go to", label: "Technical pillars", keywords: "skills stack tech languages", action: { type: "scroll", targetId: "skills" } },
  { id: "go-contact", group: "Go to", label: "Contact", keywords: "email hire reach", action: { type: "scroll", targetId: "contact" } },
  { id: "cv", group: "Links", label: "Download CV", hint: "PDF", keywords: "resume", action: { type: "link", href: profile.links.cv } },
  { id: "github", group: "Links", label: "GitHub", action: { type: "link", href: profile.links.github, external: true } },
  ...(hasLinkedIn ? [{ id: "linkedin", group: "Links", label: "LinkedIn", action: { type: "link", href: profile.links.linkedin, external: true } } as const] : []),
  { id: "email", group: "Links", label: "Send an email", hint: profile.links.email, action: { type: "link", href: `mailto:${profile.links.email}` } },
  { id: "play", group: "Fun", label: "Play the pixel study", hint: "arrows + space", keywords: "game avatar diorama", action: { type: "play" } },
  { id: "theme", group: "Fun", label: "Switch day / night", hint: "the window", keywords: "theme day night light dark sun moon window", action: { type: "theme" } },
];

/**
 * "Dream-archive" framing: the page reads like a record recovered from a
 * neighbouring timeline. Edit freely; every string here is decorative except
 * where noted, and the real info above stays plain and readable.
 */
export const archive = {
  /** Thin status line above the hero. */
  banner: ["Recovered archive", "Timeline B-07", "Signal 98%"],
  /** Footer stamp: dates that are almost right. */
  footer: "Filed in timeline B-07 · last synced: tomorrow, 03:61",
};

export const ui = {
  skipToContent: "Skip to content",
  nav: { projects: "Projects", journey: "Journey", skills: "Skills", contact: "Contact" },
  journey: {
    kinds: { education: "Education", experience: "Experience", community: "Community" },
    present: "Present",
    credentials: "Certifications & awards",
    credentialKinds: { certification: "Certification", award: "Award", competition: "Competition" },
    verify: "View",
  },
  contactBox: {
    copy: "Copy email",
    copied: "Copied!",
    reply: "Usually replies within a day.",
    print: "Print / save as PDF",
  },
  notFound: {
    code: "Error 404",
    title: "This room doesn't exist in timeline B-07.",
    body: "The door you opened leads nowhere. Maybe it was never built, or it's still loading in another timeline.",
    home: "Back to the study",
  },
  cta: { cv: "Download CV", github: "GitHub", linkedin: "LinkedIn", cvShort: "CV" },
  projectLinks: { repo: "Code", demo: "Live demo", caseStudy: "Case study" },
  filter: { label: "Filter projects", all: "All" },
  about: { title: "About", now: "Right now", learning: "Learning", languages: "Languages" },
  writing: { eyebrow: "Rec. 05 / Writing", title: "Writing & write-ups", intro: "Notes from things I broke, built or solved.", read: "Read" },
  testimonials: { eyebrow: "Rec. 06 / Kind words", title: "Recommendations", intro: "From people I've studied and worked with." },
  backToTop: "Back to top",
  caseStudy: {
    back: "All projects",
    role: "Role",
    duration: "Duration",
    team: "Team",
    stack: "Stack",
    problem: "The problem",
    approach: "Approach",
    results: "Results",
    learned: "What I learned",
    next: "Next project",
  },
  a11y: {
    availability: "Availability",
    location: "Location",
    stack: "Tech stack",
    hotspots: "Diorama hotspots",
  },
  sound: { on: "sound: on", off: "sound: off" },
  theme: { toLight: "Switch to day", toDark: "Switch to night" },
  palette: {
    open: "Search",
    shortcut: "Ctrl K",
    placeholder: "Jump to a section, link or action...",
    empty: "Nothing found.",
    label: "Command palette",
  },
  /** The game layer: title screen, pause menu and in-game panels. */
  world: {
    kicker: "Entering Amal's world",
    osdPlay: "Play",
    /** Save file on the title screen (progress is kept in this browser). */
    save: { found: "Save file found", cont: "Continue", newGame: "New game" },
    /** Achievement toasts: riddle-style, never naming a hobby. Keys are explored-object counts, plus "popup". */
    achievementTitle: "Achievement unlocked",
    achievements: {
      "1": "First steps: touched something you weren't supposed to.",
      "3": "Snoop: three things inspected, zero permission asked.",
      "6": "Halfway: you now know this room better than the plants do.",
      "9": "Archivist: nothing in here is safe from you.",
      popup: "Error enthusiast: you actually read a pop-up.",
    } as Record<string, string>,
    /** Tape-deck labels flashed during the VHS-style switch between the world and the page. */
    osd: { toWorld: "▶ Play", toPage: "▶▶ FF" },
    /** Which object shows which joke pop-up, and on which visit to it (1 = first). */
    popupTriggers: [
      { hotspot: "desk-workstation", popup: "tabs", on: 3 },
      { hotspot: "turtle-terrarium", popup: "update", on: 2 },
      { hotspot: "window", popup: "lamp", on: 8 },
    ],
    /** Short "inserting a disk" screen between the title and the world. */
    loading: {
      title: "Drive A:",
      steps: ["Inserting disk 1 of 1...", "Reading WORLD.EXE", "Watering the lilies", "Waking the cat (failed, retrying)"],
      skip: "Skip",
    },
    /** File names shown in window title bars on the Quick view page. */
    /** The record crate window. Never name the albums or songs here; the player shows them. */
    records: {
      title: "crate_digger.exe",
      counter: "Record",
      prev: "Previous record",
      next: "Next record",
      hint: "◀ ▶, scroll or swipe to flip",
      play: "Drop the needle",
      note: "Plays through Spotify's own player.",
      player: "Song player",
      close: "Close the crate",
    },
    files: { hero: "about_me.txt", project: ".exe", pillar: ".sys", contact: "say_hi.bat", journey: "save_history.log", credentials: "trophies.dat" },
    /** Joke system pop-ups that show up once per visit (amal's retro-OS inspo, own wording). */
    popups: {
      bug: {
        title: "Bug found",
        body: "The Senior Bug Hunter found a bug in your software. It was a moth. It has been eaten.",
        buttons: ["OK", "Ignore"],
      },
      jump: {
        title: "Warning",
        body: "Excessive jumping detected. The neighbours downstairs have opened a ticket.",
        buttons: ["Sorry", "Jump anyway"],
      },
      tabs: {
        title: "Memory low",
        body: "This monitor has 63 tabs open. Close some?",
        buttons: ["Never", "Open one more"],
      },
      update: {
        title: "Update available",
        body: "The turtle is installing an update. Time remaining: about 4 years.",
        buttons: ["Wait", "Wait faster"],
      },
      lamp: {
        title: "Sun.exe",
        body: "The sun has risen and set 8 times in a minute and would like to speak to a manager.",
        buttons: ["Apologise"],
      },
      dizzy: {
        title: "Vertigo.exe",
        body: "Ten full spins detected. The room is now also spinning. Please remain seated.",
        buttons: ["One more"],
      },
      idle: {
        title: "Processing...",
        body: "Attempting to look busy...",
        buttons: ["Cancel"],
      },
    },
    enter: "Enter the world",
    quickView: "Quick view (CV page)",
    pressStart: "Press Enter to start",
    paused: "Menu",
    resume: "Resume",
    back: "Back",
    escResume: "Esc: resume",
    escBack: "Esc: back",
    menuButton: "Menu (Esc)",
    panels: { projects: "Projects", skills: "Skills", contact: "Contact" },
  },
  play: {
    start: "Click or press Enter to play",
    enter: "▸ Step into the room",
    exit: "Leave room (Esc)",
    controls: "Arrows / WASD move · Space jump · E interact · Esc menu",
    interact: "Press E",
    touchInteract: "E",
    explored: "explored",
    next: "next",
    close: "close",
    skip: "Skip dialogue",
    touchJump: "Jump",
    stageLabel: "Playable study room. Press Enter to start, arrow keys to move, Space to jump, E to interact, Escape to stop.",
  },
} as const;
