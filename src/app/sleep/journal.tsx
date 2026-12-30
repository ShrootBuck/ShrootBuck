"use client";

import {
  ChevronLeft,
  ChevronRight,
  BedDouble,
  MoonStar,
  Sunrise,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Report } from "./page";
import s from "./sleep.module.css";

type Night = Report["nights"][number];
type Session = Night["sessions"][number];
type Stage = Session["segments"][number]["stage"];
const colors: Record<Stage, string> = {
  awake: "#ffab81",
  rem: "#65dfdd",
  core: "#609aff",
  deep: "#9b85ff",
  asleep: "#92c3fa",
  inBed: "#8d97ad",
};
const labels: Record<Stage, string> = {
  awake: "Awake",
  rem: "REM",
  core: "Core",
  deep: "Deep",
  asleep: "Asleep",
  inBed: "In bed",
};
const hour = 3600000;
function duration(ms: number) {
  if (ms > 0 && ms < 60000)
    return ms < 1000 ? "<1s" : Math.floor(ms / 1000) + "s";
  const min = Math.round(ms / 60000);
  return min < 60 ? min + "m" : Math.floor(min / 60) + "h " + (min % 60) + "m";
}
function clock(ms: number, timeZone: string, seconds = false) {
  return new Date(ms).toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
  });
}
function shift(day: string, offset: number) {
  return new Date(Date.parse(day + "T12:00:00Z") + offset * 24 * hour)
    .toISOString()
    .slice(0, 10);
}
function date(day: string, full = false) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(full ? { weekday: "short", year: "numeric" } : {}),
  });
}

export function RefreshWhileOpen() {
  const router = useRouter();
  useEffect(() => {
    function update() {
      if (document.visibilityState === "visible") router.refresh();
    }
    const timer = window.setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, [router]);
  return null;
}

// Align ticks to the session's local clock, even when the night crosses midnight.
function timeAxis({ start, end, timeZone }: Session) {
  const span = (end - start) / 60000;
  const step =
    [1, 5, 10, 15, 30, 60, 120, 180, 240, 360, 720].find(
      (m) => span <= 5.5 * m,
    ) ?? 1440;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "numeric",
    minute: "numeric",
    timeZoneName: "short",
  }).formatToParts(start);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  const local =
    Number(part("hour")) * 60 +
    Number(part("minute")) +
    (start % 60000) / 60000;
  // Leave space for the first and last labels.
  const first = Math.ceil((local + span * 0.06) / step) * step - local;
  const ticks = [];
  for (let offset = first; offset <= span * 0.94; offset += step) {
    const time = start + Math.round(offset * 60000);
    ticks.push({ time, label: clock(time, timeZone).replace(":00", "") });
  }
  return { ticks, zone: part("timeZoneName") };
}

function Stages({ session }: { session: Session }) {
  const { start, end, timeZone, segments } = session;
  const [cursor, setCursor] = useState<number>();
  const selected =
    cursor === undefined
      ? undefined
      : segments.find((part) => part.start <= cursor && cursor < part.end);
  const totals = (Object.keys(labels) as Stage[])
    .map((stage) => ({
      stage,
      ms: segments.reduce(
        (sum, part) => sum + (part.stage === stage ? part.end - part.start : 0),
        0,
      ),
    }))
    .filter((t) => t.ms);
  const row = 48;
  const middle = (stage: Stage) =>
    (totals.findIndex((t) => t.stage === stage) + 0.5) * row;
  const pct = (time: number) => ((time - start) / (end - start)) * 100 + "%";
  const short = selected && selected.end - selected.start < 60000;
  const detail = selected
    ? clock(selected.start, timeZone, short) +
      " – " +
      clock(selected.end, timeZone, short)
    : "No record";
  const { ticks, zone } = useMemo(() => timeAxis(session), [session]);
  return (
    <div className={s.stages}>
      <div className={s.heading}>
        <h2>Sleep stages</h2>
        {cursor === undefined ? (
          <span title={timeZone}>
            {timeZone.split("/").pop()?.replaceAll("_", " ")} · {zone}
          </span>
        ) : (
          <span className={s.inspector}>
            {selected && (
              <strong style={{ color: colors[selected.stage] }}>
                {labels[selected.stage]} ·{" "}
                {duration(selected.end - selected.start)}
              </strong>
            )}
            {detail}
          </span>
        )}
      </div>
      <div className={s.chart} style={{ gridAutoRows: row }}>
        {totals.map(({ stage, ms }, i) => (
          <div className={s.rail} key={stage} style={{ gridRow: i + 1 }}>
            <span>
              <i style={{ background: colors[stage] }} />
              {labels[stage]}
            </span>
            <strong>{duration(ms)}</strong>
          </div>
        ))}
        <div
          className={s.track}
          style={{ gridRow: "1 / span " + totals.length }}
        >
          {ticks.map(({ time, label }) => (
            <div key={time} className={s.tick} style={{ left: pct(time) }}>
              <span>{label}</span>
            </div>
          ))}
          <svg width="100%" height="100%" aria-hidden="true">
            {/* Paint all transitions behind the stages. Gaps stay empty. */}
            <g stroke="#7194c4" strokeWidth="2" opacity="0.5">
              {segments.map((seg, i) => {
                const prev = segments[i - 1];
                if (prev?.end !== seg.start || prev.stage === seg.stage)
                  return null;
                return (
                  <line
                    key={seg.start}
                    x1={pct(seg.start)}
                    x2={pct(seg.start)}
                    y1={middle(prev.stage)}
                    y2={middle(seg.stage)}
                  />
                );
              })}
            </g>
            {/* A centered stroke keeps subpixel intervals visible at any width. */}
            {segments.map((seg) => (
              <rect
                key={seg.start}
                x={pct(seg.start)}
                y={middle(seg.stage) - 10}
                width={((seg.end - seg.start) * 100) / (end - start) + "%"}
                height="20"
                rx="4"
                ry="4"
                fill={colors[seg.stage]}
                stroke={colors[seg.stage]}
                strokeWidth="2"
                opacity={selected && selected !== seg ? 0.45 : 1}
              />
            ))}
          </svg>
          {cursor !== undefined && (
            <div className={s.cursor} style={{ left: pct(cursor) }} />
          )}
          <input
            type="range"
            min={start}
            max={end - 1}
            step={1}
            value={cursor ?? start}
            className={s.scrub}
            aria-label="Inspect sleep stages"
            aria-valuetext={
              selected
                ? labels[selected.stage] +
                  ", " +
                  detail +
                  ", " +
                  duration(selected.end - selected.start)
                : cursor === undefined
                  ? "Choose a time"
                  : detail
            }
            onChange={(e) => setCursor(e.currentTarget.valueAsNumber)}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || e.buttons) return;
              const bounds = e.currentTarget.getBoundingClientRect();
              const fraction = (e.clientX - bounds.left) / bounds.width;
              setCursor(
                Math.min(end - 1, start + Math.floor((end - start) * fraction)),
              );
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setCursor(undefined);
            }}
            onBlur={() => setCursor(undefined)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setCursor(undefined);
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                const target =
                  e.key === "ArrowRight"
                    ? segments.find(
                        (p) => cursor === undefined || p.start > cursor,
                      )
                    : [...segments]
                        .reverse()
                        .find((p) => cursor === undefined || p.end <= cursor);
                if (target) setCursor(target.start);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Summary({ night }: { night: Night }) {
  const primary = night.sessions.reduce((a, b) =>
    a.asleep >= b.asleep ? a : b,
  );
  const [chosen, pick] = useState<number>();
  const session = night.sessions.find((n) => n.start === chosen) ?? primary;
  const minutes = Math.round(night.asleep / 60000);
  return (
    <div>
      <div className={s.hero}>
        <div className={s.total}>
          <div className={s.metric}>
            <MoonStar />
            {night.sessions.length > 1 ? "Daily total" : "Time asleep"}
          </div>
          <div className={s.value}>
            <span>
              {Math.floor(minutes / 60)}
              <small>h</small>
            </span>
            <span>
              {minutes % 60}
              <small>m</small>
            </span>
          </div>
        </div>
        <div>
          <div className={s.metric}>
            <BedDouble />
            Bedtime
          </div>
          <strong>{clock(session.start, session.timeZone)}</strong>
        </div>
        <div>
          <div className={s.metric}>
            <Sunrise />
            Wake time
          </div>
          <strong>{clock(session.end, session.timeZone)}</strong>
        </div>
      </div>
      {night.sessions.length > 1 && (
        <div className={s.tabs}>
          {night.sessions.map((part) => (
            <button
              type="button"
              key={part.start}
              aria-pressed={part === session}
              onClick={() => pick(part.start)}
            >
              {part === primary
                ? "Main sleep"
                : clock(part.start, part.timeZone)}{" "}
              · {duration(part.asleep)}
            </button>
          ))}
        </div>
      )}
      <Stages key={session.start + "-" + session.end} session={session} />
    </div>
  );
}

export function Journal({ data }: { data: Report }) {
  const { day, today, nights } = data;
  const router = useRouter();
  const [selected, select] = useState<string>();
  const [hover, inspect] = useState<string>();
  const days = Array.from({ length: 30 }, (_, i) => shift(day, i - 29));
  const current =
    selected ?? (day === today ? nights[0]?.day : undefined) ?? day;
  const start = shift(day, -29);
  const night = nights.find((n) => n.day === current);
  const focused = nights.find((n) => n.day === hover);
  const mean = nights.length
    ? nights.reduce((sum, n) => sum + n.asleep, 0) / nights.length
    : 0;
  const scale = Math.max(
    12,
    ...nights.map((n) => 3 * Math.ceil(n.asleep / (3 * hour))),
  );

  function go(target: string) {
    const next = target > today ? today : target;
    if (next < "1970-01-01") return;
    inspect(undefined);
    if (days.includes(next)) select(next);
    else
      router.push(next === today ? "/sleep" : "/sleep?day=" + next, {
        scroll: false,
      });
  }
  return (
    <>
      <div className={s.dateBar}>
        <button
          aria-label="Previous day"
          disabled={current <= "1970-01-01"}
          onClick={() => go(shift(current, -1))}
        >
          <ChevronLeft size={17} />
        </button>
        <time dateTime={current} aria-live="polite">
          {date(current, true)}
        </time>
        <button
          aria-label="Next day"
          disabled={current >= today}
          onClick={() => go(shift(current, 1))}
        >
          <ChevronRight size={17} />
        </button>
      </div>
      {night ? (
        <Summary key={night.day} night={night} />
      ) : (
        <div className={s.blank}>
          <h2>No completed sleep</h2>
          <p>There’s no sleep record for this wake date.</p>
        </div>
      )}
      <div className={s.history}>
        <div className={s.heading}>
          <h2>30-day history</h2>
          <span className={s.period}>
            {date(start)} – {date(day)}
          </span>
          <div className={s.buttons}>
            <button
              aria-label="Earlier 30 days"
              onClick={() => go(shift(day, -30))}
              disabled={start <= "1970-01-01"}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              aria-label="Later 30 days"
              onClick={() => go(shift(day, 30))}
              disabled={day === today}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
        <div className={s.average}>
          {hover ? (
            <>
              {date(hover, true)} ·{" "}
              <strong>
                {focused ? duration(focused.asleep) : "No record"}
              </strong>
            </>
          ) : mean ? (
            <>
              <strong>{duration(mean)}</strong> average across {nights.length}{" "}
              recorded {nights.length === 1 ? "day" : "days"}
            </>
          ) : (
            "No records in this period"
          )}
        </div>
        <div className={s.bars} onMouseLeave={() => inspect(undefined)}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={s.gridLine}
              style={{ bottom: (i / 3) * 100 + "%" }}
            >
              <span>{(i * scale) / 3}h</span>
            </div>
          ))}
          {!!mean && (
            <div
              className={s.mean}
              style={{ bottom: (mean / (scale * hour)) * 100 + "%" }}
            />
          )}
          {days.map((key) => {
            const entry = nights.find((n) => n.day === key);
            return (
              <button
                key={key}
                aria-pressed={key === current}
                aria-label={
                  date(key, true) +
                  ", " +
                  (entry ? duration(entry.asleep) : "no record")
                }
                onMouseEnter={() => inspect(key)}
                onFocus={() => inspect(key)}
                onBlur={() => inspect(undefined)}
                disabled={key < "1970-01-01"}
                onClick={() => go(key)}
              >
                <span
                  className={s.bar}
                  data-empty={!entry}
                  style={{
                    height: entry
                      ? (entry.asleep / (scale * hour)) * 100 + "%"
                      : 3,
                  }}
                />
              </button>
            );
          })}
        </div>
        <div className={s.axis}>
          {[0, 7, 14, 21, 29].map((i) => (
            <span key={i} style={{ left: (i / 29) * 100 + "%" }}>
              {date(shift(start, i))}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
