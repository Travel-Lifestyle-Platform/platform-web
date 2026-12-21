import {
  Activity, Archive, Bell, Calendar, ChartLine, Cloud, Code, Database, GitBranch, Image, KeyRound,
  Layers, LayoutGrid, Lock, Mail, Monitor, Plane, Search, ShipWheel, ShoppingCart, Split, Sun, User,
  Utensils, Wallet, Zap, type LucideIcon,
} from "lucide-react";

// Theme tokens from globals.css, so every colour follows dark/light mode.
export const C = {
  violet: "var(--brand)",
  cyan: "var(--brand-2)",
  lime: "var(--brand-3)",
  amber: "var(--warning)",
  green: "var(--success)",
  red: "var(--destructive)",
  slate: "var(--muted-foreground)",
  food: "var(--food)",
  shopping: "var(--shopping)",
  finance: "var(--finance)",
  travel: "var(--travel)",
} as const;

/** now = this release, later = planned, idea = needs a decision */
export type Kind = "now" | "later" | "idea";
/** container = plain container, pod = run by the orchestrator, pod2 = two copies */
export type Unit = "container" | "pod" | "pod2";

export type FlowNode = {
  id?: string;
  name: string;
  sub: string;
  icon: LucideIcon;
  color: string;
  kind: Kind;
  unit?: Unit;
  nudges?: boolean;
};
export type Link = { text: string; color: string };
export type Group = { label?: string; color: string; nodes: FlowNode[]; link?: Link };
export type Tier = { label: string; color: string; groups: Group[]; link?: Link; dashed?: boolean };

const n = (name: string, sub: string, icon: LucideIcon, color: string, kind: Kind, extra: Partial<FlowNode> = {}): FlowNode =>
  ({ name, sub, icon, color, kind, ...extra });

export const APPS = [
  { id: "food", name: "Food", emoji: "🍲", color: C.food, note: "Food → Hub: tonight's recipe, and its ingredients sent to the shopping list." },
  { id: "shopping", name: "Shopping", emoji: "🛒", color: C.shopping, note: "Shopping → Hub: what is running out; ticked items become estimated expenses." },
  { id: "finance", name: "Finance", emoji: "💶", color: C.finance, note: "Finance → Hub: spent this month, and how far you are from the next goal." },
  { id: "travel", name: "Travel", emoji: "✈️", color: C.travel, note: "Travel → Hub: the next trip and its rough cost." },
] as const;

export const ARCHITECTURE: Tier[] = [
  { label: "PEOPLE", color: C.cyan, link: { text: "requests", color: C.cyan }, groups: [{ color: C.cyan, nodes: [
    n("You", "browser · phone app", Monitor, C.cyan, "now"),
  ] }] },
  { label: "VM 1 · SECURE ENTRY", color: C.cyan, link: { text: "only verified traffic", color: C.cyan }, groups: [{ color: C.cyan, nodes: [
    n("Secure tunnel", "encrypted · nothing exposed", Cloud, C.cyan, "now", { unit: "container" }),
    n("Traffic control", "fair use · no overload", Split, C.cyan, "now", { unit: "container" }),
    n("Sign-in", "password + second factor", KeyRound, C.violet, "now", { unit: "container" }),
    n("Accounts", "people · sessions", Database, C.violet, "now", { unit: "container" }),
  ] }] },
  { label: "VM 2 · PRODUCT", color: C.violet, link: { text: "nightly backups", color: C.amber }, groups: [
    { label: "ORCHESTRATION", color: C.violet, link: { text: "restarts · scales · updates", color: C.violet }, nodes: [
      n("Orchestrator", "keeps every service healthy", ShipWheel, C.violet, "now"),
      n("Release agent", "ships each approved change", GitBranch, C.cyan, "now", { unit: "pod" }),
    ] },
    { label: "PRODUCT SERVICES", color: C.cyan, link: { text: "reads · writes", color: C.cyan }, nodes: [
      n("Web app", "always two copies running", Layers, C.cyan, "now", { unit: "pod2" }),
      n("API gateway", "one door for every app", Code, C.cyan, "later", { unit: "pod" }),
      n("Households", "who shares what", User, C.violet, "later", { unit: "pod" }),
      n("Food & Shopping", "recipes · shared list", Utensils, C.food, "later", { unit: "pod", nudges: true }),
      n("Finance", "expenses · budgets · goals", Wallet, C.finance, "later", { unit: "pod", nudges: true }),
      n("Travel", "trips · cost estimates", Plane, C.travel, "later", { unit: "pod", nudges: true }),
      n("Notifications", "push · quiet hours", Bell, C.slate, "later", { unit: "pod" }),
      n("Event bus", "services stay in sync", Mail, C.violet, "later", { unit: "pod" }),
    ] },
    { label: "DATA", color: C.cyan, nodes: [
      n("Databases", "each service owns its data", Database, C.cyan, "later", { unit: "pod" }),
      n("Cache", "instant answers", Zap, C.amber, "idea", { unit: "pod" }),
      n("Object storage", "receipt photos · 30 days", Image, C.amber, "idea", { unit: "pod" }),
    ] },
  ] },
  { label: "VM 3 · PROTECTION", color: C.green, link: { text: "metrics · logs · alerts", color: C.green }, groups: [{ color: C.green, nodes: [
    n("Nightly backups", "every VM, every night", Archive, C.amber, "now", { unit: "container" }),
    n("Security scans", "every release checked", Search, C.green, "now", { unit: "container" }),
    n("Uptime checks", "every minute", Activity, C.green, "now", { unit: "container" }),
    n("Remote access", "owner only", Lock, C.green, "later", { unit: "container" }),
  ] }] },
  { label: "OFF-HOST STORAGE", color: C.green, groups: [{ color: C.green, nodes: [
    n("Backups", "kept off the host", Archive, C.amber, "now"),
    n("Metrics · logs", "7 days · personal data removed", ChartLine, C.green, "now"),
    n("Alerts", "watches the host", Bell, C.green, "now"),
  ] }] },
];

export const SERVICES = [
  { id: "Food", sub: "what was bought, and when", icon: Utensils, color: C.food, note: 'Food uses: what you bought and when. Used for: "Two recipes use the spinach you bought on Monday."' },
  { id: "Shopping", sub: "how often · shared list · prices", icon: ShoppingCart, color: C.shopping, note: 'Shopping uses: how often each item is bought, the shared list, public prices. Used for: "Milk usually runs out on Thursday."' },
  { id: "Finance", sub: "% of budget · goal progress", icon: Wallet, color: C.finance, note: 'Finance uses: % of budget used, category pace, goal progress — never income or salary. Used for: "At this pace the budget runs out on the 27th."' },
  { id: "Travel", sub: "goal dates · estimated cost", icon: Plane, color: C.travel, note: 'Travel uses: goal date, estimated cost, saving pace. Used for: "€40 more a week and Rome is paid two weeks early."' },
  { id: "Weather", sub: "forecast · sunset · rain", icon: Sun, color: C.cyan, note: 'Weather in the Hub uses: the forecast for your city, sunset, rain. Used for: "Rain from 18:00 — leave a bit earlier."' },
] as const;

export const NUDGE_FLOW: Tier[] = [
  { label: "EVERY SERVICE · NUDGES BUILT IN", color: C.lime, dashed: true, link: { text: "nudge.ready events", color: C.lime }, groups: [{ color: C.lime,
    nodes: SERVICES.map((s) => n(s.id, s.sub, s.icon, s.color, "later", { id: s.id, nudges: true })) }] },
  { label: "DELIVERY", color: C.violet, dashed: true, link: { text: "push or Hub card", color: C.lime }, groups: [{ color: C.violet, nodes: [
    n("Event bus", "carries the events", Mail, C.violet, "later"),
    n("Notifications", "quiet hours · your topics", Bell, C.slate, "later"),
  ] }] },
  { label: "YOU", color: C.cyan, dashed: true, groups: [{ color: C.cyan, nodes: [
    n("Morning message", "push at 08:00 · weather + list", Bell, C.cyan, "later"),
    n("Hub cards", "buy again · walk window", LayoutGrid, C.violet, "later"),
    n("Sunday summary", "spent · goal · most bought", Calendar, C.lime, "later"),
  ] }] },
];

export const NUDGE_COLOR: Record<string, string> = { Food: C.food, Shopping: C.shopping, Finance: C.finance, Travel: C.travel, Weather: C.cyan, Hub: C.violet };

export const NUDGES = [
  { svc: "Shopping", when: "Wed 19:00 · Hub card", text: "Milk usually runs out on Thursday — add it to the list?" },
  { svc: "Finance", when: "Mon 08:00 · push", text: "At this pace the budget runs out on the 27th." },
  { svc: "Weather", when: "today 15:30 · Hub card", text: "Sunset at 16:57 — a walk now still gets daylight." },
  { svc: "Food", when: "Tue 17:30 · Hub card", text: "Two recipes use the spinach you bought on Monday." },
  { svc: "Travel", when: "Sun 10:00 · push", text: "€40 more a week and Rome is paid two weeks early." },
  { svc: "Finance", when: "Fri 18:00 · Hub card", text: "Eating out is 30% higher than your usual month." },
  { svc: "Weather", when: "today 08:00 · push", text: "Rain from 18:00 — leave a bit earlier." },
  { svc: "Shopping", when: "Thu 12:00 · Hub card", text: "Chicken is cheaper than your usual price this week." },
  { svc: "Finance", when: "Sat 20:00 · push", text: "No expenses logged for 3 days — anything to add?" },
  { svc: "Shopping", when: "in the store · Hub card", text: "Your partner already added eggs — skip them?" },
  { svc: "Hub", when: "Sun 19:00 · push", text: "Your week: €214 spent, Rome 62% saved, most bought: milk." },
];

export const REQUEST_STEPS = [
  { ms: "5 ms", name: "Edge network", guard: "TLS, firewall, limit per IP" },
  { ms: "2 ms", name: "Reverse proxy", guard: "picks a healthy replica, 30 s timeout" },
  { ms: "40 ms", name: "Web app", guard: "checks your session" },
  { ms: "5 ms", name: "API gateway", guard: "limit per user, 5 s timeout" },
  { ms: "30 ms", name: "Service", guard: "one-time key on writes" },
  { ms: "10 ms", name: "Cache / database", guard: "indexed queries" },
];

export const PATTERNS = [
  { color: C.cyan, name: "Rate limiting", what: "The edge caps requests per IP, so one client cannot flood the rest." },
  { color: C.cyan, name: "Load balancing + health checks", what: "Traffic goes only to a replica that answers its health check." },
  { color: C.cyan, name: "Timeouts + circuit breaker", what: "A slow service fails fast with a clear error instead of a frozen screen." },
  { color: C.finance, name: "Idempotency key", what: "The coffee added in the metro is saved once, even when the app retries." },
  { color: C.amber, name: "Cache-aside (idea)", what: "Read from memory first; on a miss read the database and fill the cache." },
  { color: C.cyan, name: "Database per service", what: "No service reads another service's tables; they talk through APIs and events." },
  { color: C.violet, name: "Transactional outbox", what: "The expense and its event are saved together, so no event is ever lost." },
  { color: C.violet, name: "Publish / subscribe", what: 'Finance announces "expense added"; Food and Notifications react on their own.' },
  { color: C.red, name: "Retry + dead-letter queue", what: "Three tries with backoff, then the event is parked for a look." },
];

export const FAILURES = [
  { what: "A web app replica crashes", then: "Health check restarts it; the other replica keeps serving." },
  { what: "A service is slow", then: "Timeout, one retry with backoff, then a clear error — never a frozen screen." },
  { what: "An event cannot be processed", then: "Retried 3 times, then parked in a dead-letter queue for a look." },
  { what: "The whole host goes down", then: "Monitoring on the separate storage alerts; restore from last night's backup." },
];

// shortcut: hand-written until release notes are generated from version tags (next step)
export const SHIPPED = [
  { kind: "privacy", color: C.violet, what: "Signing out no longer writes tokens to logs", when: "Sat 20 Dec" },
  { kind: "feature", color: C.cyan, what: "Sign-in, invite only", when: "Fri 19 Dec" },
  { kind: "ops", color: C.green, what: "A stopped app now restarts by itself in seconds", when: "Fri 19 Dec" },
  { kind: "security", color: C.amber, what: "Security headers on every page", when: "Thu 18 Dec" },
  { kind: "ops", color: C.green, what: "Every change is tested and scanned before release", when: "Wed 17 Dec" },
];

