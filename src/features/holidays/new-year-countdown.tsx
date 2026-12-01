"use client";

import { useSyncExternalStore } from "react";
import { useHoliday } from "./holiday-provider";

const second = 1_000;
const moscowOffset = 3 * 60 * 60 * second; // Moscow civil time is UTC+03:00.
const clockSnapshot = () => Math.floor(Date.now() / second);
const serverSnapshot = () => null;
const units = [["дни", 86_400, null], ["часы", 3_600, 24], ["минуты", 60, 60], ["секунды", 1, 60]] as const;

function readSeason(now: number) {
  const moscow = new Date(now * second + moscowOffset);
  const month = moscow.getUTCMonth();
  const year = moscow.getUTCFullYear();
  if (month === 0 && moscow.getUTCDate() <= 10) return { year, secondsLeft: 0 };
  if (month !== 11) return null;
  const midnight = (Date.UTC(year + 1, 0, 1) - moscowOffset) / second;
  return { year: year + 1, secondsLeft: midnight - now };
}

function subscribeToClock(update: () => void) {
  let timeout: ReturnType<typeof setTimeout>;
  function refresh() {
    clearTimeout(timeout);
    update();
    const now = Date.now();
    if (!document.hidden && readSeason(Math.floor(now / second))?.secondsLeft) {
      timeout = setTimeout(refresh, second - now % second);
    }
  }
  refresh();
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearTimeout(timeout);
    document.removeEventListener("visibilitychange", refresh);
  };
}

function NewYearPanel() {
  const now = useSyncExternalStore(subscribeToClock, clockSnapshot, serverSnapshot);
  const season = now === null ? null : readSeason(now);
  if (!season) return null;

  const { year, secondsLeft } = season;
  const greeting = secondsLeft === 0;
  const title = greeting ? `С Новым ${year} годом!` : "До Нового года осталось";
  return <section className="section-shell new-year-shell" aria-label="Новогодняя орбита">
    <div className="new-year-panel">
      <span className="new-year-announcement" aria-live="polite">{greeting ? title : ""}</span>
      <div className="new-year-copy">
        <div className="new-year-kicker">{greeting ? "Команда ST VILLAGE" : "Новогодняя орбита"}</div>
        <h2>{title}</h2>
        <p>{greeting ? "Пусть новый год принесёт больше тёплых встреч и добрых новостей. Спасибо, что вы с нами!" : "Встречаем полночь по московскому времени"}</p>
      </div>
      {greeting ? <div className="new-year-celebration" aria-hidden="true"><i /><strong>{year}</strong><i /></div> :
        <div className="new-year-clock" role="timer" aria-label="До Нового года" aria-live="off">
          {units.map(([label, divisor, modulus]) => {
            const value = Math.floor(secondsLeft / divisor);
            return <div key={label} className="new-year-digit">
              <strong>{String(modulus ? value % modulus : value).padStart(2, "0")}</strong><span>{label}</span>
            </div>;
          })}
        </div>}
    </div>
  </section>;
}

export function NewYearCountdown() {
  const { ready, enabled, active, scope } = useHoliday();
  return ready && enabled && active?.theme === "winter" && scope === "home" ? <NewYearPanel /> : null;
}
