"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MoveRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
  const min = Math.round(ms / 60000);
  if (min === 0 && ms > 0) return "<1m";
  return min < 60 ? min + "m" : Math.floor(min / 60) + "h " + (min % 60) + "m";
}
function clock(ms: number, timeZone: string) {
  return new Date(ms).toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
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

function Sky() {
  return (
    <svg aria-hidden="true" className={s.sky} viewBox="0 0 210 110">
      <defs>
        <linearGradient id="lunar" x1="0" y1="0" x2="0.4" y2="1">
          <stop stopColor="#f4faff" />
          <stop offset="1" stopColor="#88aafa" />
        </linearGradient>
      </defs>
      <g fill="#83a7dc">
        {[
          [19, 62],
          [86, 24],
          [77, 78],
          [175, 25],
          [191, 79],
          [158, 88],
          [128, 13],
          [61, 44],
          [29, 89],
          [187, 49],
          [106, 91],
          [13, 34],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 1.45 : 0.9} />
        ))}
      </g>
      <path
        d="M143 23 A32 32 0 1 0 172 68 A34 34 0 0 1 143 23"
        fill="url(#lunar)"
      />
      <path
        d="M50 17l1.4 6.7L58 25l-6.6 1.3L50 33l-1.4-6.7L42 25l6.6-1.3zM89 49l1.2 5L95 55l-4.8 1L89 61l-1.2-5L83 55l4.8-1zM166 34l1.2 4.8L172 40l-4.8 1L166 46l-1.2-5L160 40l4.8-1z"
        fill="#ccdeff"
      />
    </svg>
  );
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
  const top = (stage: Stage) =>
    totals.findIndex((t) => t.stage === stage) * 42 + 21;
  const pct = (time: number) => ((time - start) / (end - start)) * 100 + "%";
  const detail = selected
    ? [
        labels[selected.stage],
        clock(selected.start, timeZone) + " – " + clock(selected.end, timeZone),
        duration(selected.end - selected.start),
      ].join(" · ")
    : "No record";
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <>
      <div className={s.chart}>
        <div className={s.rails}>
          {totals.map((t) => (
            <div key={t.stage}>{labels[t.stage]}</div>
          ))}
        </div>
        <div className={s.track} style={{ height: 42 * totals.length }}>
          {totals.map((t) => (
            <div key={t.stage} className={s.line} />
          ))}
          {ticks.map((f) => (
            <div
              key={f}
              className={s.tick}
              data-edge={f === 0 ? "first" : f === 1 ? "last" : undefined}
              data-minor={f === 0.25 || f === 0.75}
              style={{ left: f * 100 + "%" }}
            >
              <span>{clock(start + (end - start) * f, timeZone)}</span>
            </div>
          ))}
          {segments.map((seg, i) => {
            const y = top(seg.stage),
              prev = segments[i - 1],
              from = prev ? top(prev.stage) : y;
            const color = colors[seg.stage];
            return (
              <div key={seg.start}>
                {prev?.end === seg.start && from !== y && (
                  <div
                    className={s.join}
                    style={{
                      left: pct(seg.start),
                      top: Math.min(from, y),
                      height: Math.abs(y - from),
                      background:
                        "linear-gradient(" +
                        (from < y
                          ? colors[prev.stage] + "," + color
                          : color + "," + colors[prev.stage]) +
                        ")",
                    }}
                  />
                )}
                <div
                  className={s.block}
                  style={{
                    top: y - 12,
                    left: pct(seg.start),
                    width: ((seg.end - seg.start) * 100) / (end - start) + "%",
                    background: color,
                    opacity: cursor !== undefined && selected !== seg ? 0.5 : 1,
                  }}
                />
              </div>
            );
          })}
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
            aria-valuetext={cursor === undefined ? "Choose a time" : detail}
            onChange={(e) => setCursor(e.currentTarget.valueAsNumber)}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse" && !e.buttons) {
                const bounds = e.currentTarget.getBoundingClientRect();
                setCursor(
                  Math.min(
                    end - 1,
                    Math.max(
                      start,
                      Math.floor(
                        start +
                          ((end - start) * (e.clientX - bounds.x)) /
                            bounds.width,
                      ),
                    ),
                  ),
                );
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setCursor(undefined);
            }}
            onBlur={() => setCursor(undefined)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setCursor(undefined);
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                const forwards = e.key === "ArrowRight";
                const target = forwards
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
      <div
        className={s.inspector}
        style={{ color: selected ? colors[selected.stage] : undefined }}
      >
        {cursor === undefined ? "Select a stage to see its times" : detail}
      </div>
      <div className={s.totals}>
        {totals.map(({ stage, ms }) => (
          <div key={stage}>
            <span>
              <i style={{ background: colors[stage] }} />
              {labels[stage]}
            </span>
            <strong>{duration(ms)}</strong>
          </div>
        ))}
      </div>
    </>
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
    <>
      <div className={s.hero}>
        <div>
          <div className={s.eyebrow}>Time asleep</div>
          <div className={s.value}>
            {Math.floor(minutes / 60)}
            <small>h</small> {minutes % 60}
            <small>m</small>
          </div>
        </div>
        <Sky />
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
      <div className={s.interval}>
        <span>
          {clock(session.start, session.timeZone)}
          <MoveRight size={15} />
          {clock(session.end, session.timeZone)}
        </span>
        <span>{session.timeZone.replaceAll("_", " ")}</span>
      </div>
      <Stages key={session.start + "-" + session.end} session={session} />
    </>
  );
}

export function Journal({ data }: { data: Report }) {
  const { day, today, nights } = data;
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [selected, select] = useState<string>();
  const [hover, inspect] = useState<string>();
  const days = Array.from({ length: 30 }, (_, i) => shift(day, i - 29));
  const current =
    selected ?? (day === today ? nights[0]?.day : undefined) ?? day;
  const start = shift(day, -29);
  const night = nights.find((n) => n.day === current);
  const mean = nights.length
    ? nights.reduce((sum, n) => sum + n.asleep, 0) / nights.length
    : 0;
  const scale = Math.max(10, ...nights.map((n) => Math.ceil(n.asleep / hour)));
  const focused = nights.find((n) => n.day === hover);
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
        <div className={s.buttons}>
          <button
            aria-label="Previous day"
            disabled={current <= "1970-01-01"}
            onClick={() => go(shift(current, -1))}
          >
            <ChevronLeft size={17} />
          </button>
          <label className={s.calendar}>
            <CalendarDays size={15} />
            {date(current, true)}
            <input
              ref={picker}
              type="date"
              aria-label="Wake date"
              value={current}
              min="1970-01-01"
              max={today}
              onClick={(e) => {
                if (picker.current?.showPicker) {
                  e.preventDefault();
                  picker.current.showPicker();
                }
              }}
              onChange={(e) => {
                if (e.target.value) go(e.target.value);
              }}
            />
          </label>
          <button
            aria-label="Next day"
            disabled={current >= today}
            onClick={() => go(shift(current, 1))}
          >
            <ChevronRight size={17} />
          </button>
        </div>
        {(day !== today || current !== (nights[0]?.day ?? today)) && (
          <button
            className={s.latest}
            onClick={() => {
              select(undefined);
              if (day !== today) router.push("/sleep", { scroll: false });
            }}
          >
            Latest
          </button>
        )}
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
          <div className={s.buttons}>
            <button
              aria-label="Earlier 30 days"
              onClick={() => go(shift(day, -30))}
              disabled={start <= "1970-01-01"}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              aria-label="Later 30 days"
              onClick={() => go(shift(day, 30))}
              disabled={day === today}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className={s.average}>
          {hover ? (
            <>
              {date(hover)} ·{" "}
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
                onClick={() => {
                  select(key);
                  inspect(undefined);
                }}
              >
                <span
                  style={{
                    height: entry
                      ? (entry.asleep / (scale * hour)) * 100 + "%"
                      : 2,
                  }}
                />
              </button>
            );
          })}
        </div>
        <div className={s.axis}>
          {[start, shift(day, -15), day].map((key) => (
            <span key={key}>{date(key)}</span>
          ))}
        </div>
      </div>
      <p className={s.note}>
        From Apple Health via{" "}
        <a href="https://pickle-balls.com">Pickle Balls</a>. I group sleep and
        naps by the local date I woke up. Awake time doesn’t count toward the
        total.
      </p>
    </>
  );
}
