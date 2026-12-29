import { env } from "~/env";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { Journal, RefreshWhileOpen } from "./journal";
import styles from "./sleep.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Sleep",
  description: "My sleep log, night by night.",
  alternates: { canonical: "/sleep" },
  openGraph: {
    title: "Sleep // Zayd Krunz",
    url: "/sleep",
    description: "My sleep log, night by night.",
  },
  robots: { index: false, follow: false },
};

const ms = z.number().int().min(0).max(8640000000000000);
const segment = z
  .object({
    start: ms,
    end: ms,
    stage: z.enum(["awake", "rem", "core", "deep", "asleep", "inBed"]),
  })
  .refine((s) => s.end > s.start);
const zone = z.string().refine((timeZone) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
});
const session = z
  .object({
    start: ms,
    end: ms,
    timeZone: zone,
    asleep: ms.positive(),
    segments: z.array(segment).min(1),
  })
  .refine(
    (s) =>
      s.end > s.start &&
      s.segments.every((v) => v.start >= s.start && v.end <= s.end),
  );
const report = z.object({
  today: z.iso.date(),
  day: z.iso.date(),
  importing: z.boolean(),
  nights: z
    .array(
      z.object({
        day: z.iso.date(),
        asleep: ms.positive(),
        sessions: z.array(session).min(1),
      }),
    )
    .max(30),
});
export type Report = z.infer<typeof report>;

// One server-selected, explicitly opted-in account. No browser-provided
// identity, remote URL, credential or persisted copy of the sleep log.
async function loadSleep(day: string | undefined) {
  const token = env.SLEEP_EXPORT_TOKEN;
  if (!token || token.length < 32) return null;
  const dev = process.env.NODE_ENV === "development";
  const url = new URL(
    "/api/sleep/published",
    dev
      ? env.SLEEP_LOCAL_FIXTURE === "1"
        ? "http://localhost:3317"
        : "http://localhost:3000"
      : "https://pickle-balls.com",
  );
  if (day && z.iso.date().safeParse(day).success && day >= "1970-01-01")
    url.searchParams.set("day", day);
  try {
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404) return null;
    if (!response.ok) return "offline";
    return report.parse(await response.json());
  } catch {
    return "offline";
  }
}

export default async function Sleep({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { day } = await searchParams;
  const data = await loadSleep(typeof day === "string" ? day : undefined);
  return (
    <main className={styles.page}>
      <RefreshWhileOpen />
      <div className={styles.top}>
        <Link href="/">
          <ArrowLeft size={15} /> Zayd Krunz
        </Link>
        <span className={styles.slash}>/</span>
        <h1>Sleep</h1>
      </div>
      {data && data !== "offline" && !data.importing ? (
        <Journal key={data.day} data={data} />
      ) : (
        <div className={styles.blank}>
          <h2>
            {data === "offline"
              ? "Sleep log unavailable"
              : data
                ? "Importing my sleep history"
                : "No public sleep log"}
          </h2>
          <p>
            {data === "offline"
              ? "I couldn’t load the log just now. This page will try again automatically."
              : data
                ? "Completed nights will appear here automatically."
                : "I’m not sharing any sleep data right now."}
          </p>
          {day && <Link href="/sleep">Back to the latest night</Link>}
        </div>
      )}
    </main>
  );
}
