import type { CSSProperties } from "react";
import type { FlowNode, Link, Tier, Unit } from "@/lib/landing/data";
import { cn } from "@/lib/utils";
import { NodeTap } from "./node-tap";

const tint = (color: string, pct: number) => `color-mix(in oklab, ${color} ${pct}%, transparent)`;

const UNIT_PATH: Record<Unit, string> = {
  container: "M5 5h14v14H5z",
  pod: "M12 2l8.7 5v10L12 22l-8.7-5V7z",
  pod2: "M12 2l8.7 5v10L12 22l-8.7-5V7z",
};
const UNIT_LABEL: Record<Unit, string> = {
  container: "container",
  pod: "run by the orchestrator",
  pod2: "run by the orchestrator, two copies",
};

type Props = {
  tiers: Tier[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** `wide` is shown only while the boxes have room for their words. */
  legend?: { always: string; wide?: string };
};

// Rows hold at most 4 boxes and are balanced (8 → 4 + 4, 5 → 3 + 2), so no box is left alone in a corner.
const MAX_PER_ROW = 4;
const columns = (n: number) => Math.ceil(n / Math.ceil(n / MAX_PER_ROW));

/**
 * Top-to-bottom flow of boxes; stays vertical on every screen size.
 * Below 52rem of its own width (where 4 worded boxes no longer fit) every box shrinks to its icon.
 */
export function FlowDiagram({ tiers, selected, onSelect, legend }: Props) {
  return (
    <div className="@container flex flex-col gap-3">
      <div className="flex flex-col rounded-3xl border bg-card/60 p-4 sm:p-5">
        {tiers.map((tier) => (
          <div key={tier.label} className="flex flex-col">
            <div
              className={cn("flex w-full max-w-full flex-col gap-3 self-center rounded-2xl border p-3.5 @min-[52rem]:w-fit", tier.dashed && "border-dashed")}
              style={{ background: tint(tier.color, 4), borderColor: tint(tier.color, 25) }}
            >
              <Label color={tier.color}>{tier.label}</Label>
              {tier.groups.map((group, i) => (
                <div key={group.label ?? i} className="flex flex-col">
                  <div
                    className={cn("flex w-full max-w-full flex-col gap-2.5 self-center @min-[52rem]:w-fit", group.label && "rounded-2xl border border-dashed p-3")}
                    style={group.label ? { background: tint(group.color, 5), borderColor: tint(group.color, 40) } : undefined}
                  >
                    {group.label && <Label color={group.color} small>{group.label}</Label>}
                    <div
                      className="flex flex-wrap justify-center gap-2.5 self-center @min-[52rem]:max-w-[calc(var(--cols)*10.5rem+(var(--cols)-1)*0.625rem)]"
                      style={{ "--cols": columns(group.nodes.length) } as CSSProperties}
                    >
                      {group.nodes.map((node) => (
                        <NodeCard key={node.name} node={node} selected={!!node.id && node.id === selected} onSelect={onSelect} />
                      ))}
                    </div>
                  </div>
                  {group.link && <Connector link={group.link} />}
                </div>
              ))}
            </div>
            {tier.link && <Connector link={tier.link} />}
          </div>
        ))}
      </div>
      {legend && (
        <p className="text-xs text-muted-foreground">
          {legend.always}
          {legend.wide && <span className="@max-[52rem]:hidden"> · {legend.wide}</span>}
        </p>
      )}
    </div>
  );
}

function Label({ color, small, children }: { color: string; small?: boolean; children: string }) {
  return (
    <span className={cn("font-mono font-semibold tracking-widest", small ? "text-[10.5px]" : "text-[11px]")} style={{ color }}>
      {children}
    </span>
  );
}

function Connector({ link }: { link: Link }) {
  return (
    <div className="grid h-13 grid-cols-[1fr_auto_1fr] items-center gap-3">
      <span />
      <div className="relative h-full w-0.5 bg-[repeating-linear-gradient(180deg,var(--border)_0_6px,transparent_6px_12px)]">
        <span className="flow-dot absolute -left-[3px] size-2 rounded-full" style={{ background: link.color, boxShadow: `0 0 8px ${link.color}` }} />
      </div>
      <span className="font-mono text-[11px]" style={{ color: link.color }}>{link.text}</span>
    </div>
  );
}

function NodeCard({ node, selected, onSelect }: { node: FlowNode; selected: boolean; onSelect?: (id: string) => void }) {
  const Icon = node.icon;
  const edge = node.kind === "idea" ? "var(--warning)" : selected ? node.color : node.kind === "now" ? tint(node.color, 60) : "var(--border)";
  const style: CSSProperties = {
    borderColor: edge,
    background: selected ? tint(node.color, 14) : undefined,
    boxShadow: node.unit === "pod2" ? `6px 6px 0 -1px var(--background), 6px 6px 0 0 ${tint(node.color, 40)}` : undefined,
  };
  const body = (
    <>
      <div className="flex items-start justify-between gap-1.5">
        <span className="flex size-9 items-center justify-center rounded-[10px] @min-[52rem]:mb-1.5" style={{ color: node.color, background: tint(node.color, 12) }}>
          <Icon className="size-5" strokeWidth={1.8} aria-hidden />
        </span>
        {node.unit && (
          <svg viewBox="0 0 24 24" className="size-3.5 fill-none stroke-muted-foreground @max-[52rem]:hidden" strokeWidth={2} strokeLinejoin="round" role="img" aria-label={UNIT_LABEL[node.unit]}>
            <path d={UNIT_PATH[node.unit]} />
          </svg>
        )}
      </div>
      {/* Icons only when the words do not fit; the words stay for screen readers. */}
      <b className="text-[13.5px] leading-tight @max-[52rem]:sr-only">{node.name}</b>
      <span className="text-[11.5px] leading-snug text-muted-foreground @max-[52rem]:sr-only">{node.sub}</span>
      {node.kind === "idea" ? (
        <span className="text-[10.5px] font-semibold text-warning @max-[52rem]:sr-only">idea · needs a decision</span>
      ) : node.nudges ? (
        <span className="text-[10.5px] font-semibold text-brand-3 @max-[52rem]:sr-only">✦ nudges</span>
      ) : null}
    </>
  );
  const cls = cn(
    "flex flex-col gap-0.5 rounded-[14px] border bg-secondary p-2 text-left transition-colors @min-[52rem]:w-42 @min-[52rem]:p-3",
    node.kind !== "now" && "border-dashed",
  );
  const selectable = !!node.id && !!onSelect;
  return (
    <NodeTap
      name={node.name}
      sub={node.sub}
      tag={node.kind === "idea" ? "idea · needs a decision" : node.nudges ? "✦ nudges" : undefined}
      className={cls}
      style={style}
      pressed={selectable ? selected : undefined}
      onPress={selectable ? () => onSelect(node.id!) : undefined}
    >
      {body}
    </NodeTap>
  );
}
