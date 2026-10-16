"use client";

import { useId, useState } from "react";
import { Check, ChevronDown, Clock3, Sun, Sunset, Moon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Period = "AM" | "PM";
type TimeParts = { hour: number; minute: number; period: Period };

const suggestions = [
  { label: "Morning", time: "07:00", Icon: Sun },
  { label: "Afternoon", time: "14:00", Icon: Sunset },
  { label: "Evening", time: "19:00", Icon: Moon },
] as const;

function parseTime(value: string): TimeParts {
  const [hours, minute] = value ? value.split(":").map(Number) : [8, 0];
  return { hour: hours % 12 || 12, minute, period: hours >= 12 ? "PM" : "AM" };
}

function formatTime(value: string) {
  const { hour, minute, period } = parseTime(value);
  return `${hour}:${String(minute).padStart(2, "0")} ${period}`;
}

function toValue({ hour, minute, period }: TimeParts) {
  const hours = hour % 12 + (period === "PM" ? 12 : 0);
  return `${String(hours).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function PreferredTimePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<TimeParts>(() => parseTime(value));

  function changeOpen(next: boolean) {
    if (next) setDraft(parseTime(value));
    setOpen(next);
  }

  return (
    <div className="preferred-time">
      <div className="preferred-time-label" id={`${id}-label`}>Preferred study time <small>(optional)</small></div>
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger asChild>
          <button className="preferred-time-trigger" type="button" aria-labelledby={`${id}-label ${id}-value`}>
            <Clock3 aria-hidden="true" size={22} strokeWidth={1.8} />
            <span id={`${id}-value`} className={value ? "" : "preferred-time-placeholder"}>{value ? formatTime(value) : "Choose a time"}</span>
            <ChevronDown aria-hidden="true" className={open ? "preferred-time-chevron is-open" : "preferred-time-chevron"} size={20} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={8} className="preferred-time-popover" aria-label="Choose preferred study time">
          <div className="preferred-time-popover-heading">
            <strong>When do you like to study?</strong>
            <span>Pick a time that works for your routine.</span>
          </div>
          <div className="preferred-time-suggestions" aria-label="Suggested study times">
            {suggestions.map(({ label, time, Icon }) => (
              <button key={label} type="button" onClick={() => { onChange(time); setOpen(false); }}>
                <Icon size={18} aria-hidden="true" strokeWidth={1.8} />
                <span>{label}<small>{formatTime(time)}</small></span>
                {value === time && <Check size={17} aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="preferred-time-divider"><span>Or set an exact time</span></div>
          <div className="preferred-time-exact">
            <label htmlFor={`${id}-hour`}>Hour
              <select id={`${id}-hour`} value={draft.hour} onChange={event => setDraft(current => ({ ...current, hour: Number(event.target.value) }))}>
                {Array.from({ length: 12 }, (_, index) => index + 1).map(hour => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}</option>)}
              </select>
            </label>
            <span className="preferred-time-colon" aria-hidden="true">:</span>
            <label htmlFor={`${id}-minute`}>Minute
              <select id={`${id}-minute`} value={draft.minute} onChange={event => setDraft(current => ({ ...current, minute: Number(event.target.value) }))}>
                {Array.from({ length: 60 }, (_, index) => index).map(minute => <option key={minute} value={minute}>{String(minute).padStart(2, "0")}</option>)}
              </select>
            </label>
            <fieldset>
              <legend>Period</legend>
              <div className="preferred-time-period">
                {(["AM", "PM"] as const).map(period => <button type="button" key={period} aria-pressed={draft.period === period} onClick={() => setDraft(current => ({ ...current, period }))}>{period}</button>)}
              </div>
            </fieldset>
          </div>
          <div className="preferred-time-actions">
            <button type="button" className="preferred-time-clear" disabled={!value} onClick={() => { onChange(""); setOpen(false); }}>Clear time</button>
            <button type="button" className="preferred-time-apply" onClick={() => { onChange(toValue(draft)); setOpen(false); }}>Apply time</button>
          </div>
        </PopoverContent>
      </Popover>
      <p className="preferred-time-help">A helpful reference for your plan. You can change it anytime.</p>
    </div>
  );
}
