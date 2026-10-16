"use client";

import { useId, useState } from "react";
import { Check, ChevronDown, Globe2, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Zone = { id: string; city: string; place: string; search?: string };
type ZoneGroup = { heading: string; zones: Zone[] };

const groups: ZoneGroup[] = [
  { heading: "Popular", zones: [
    { id: "Africa/Mogadishu", city: "Mogadishu", place: "Somalia" },
    { id: "Asia/Riyadh", city: "Riyadh", place: "Saudi Arabia", search: "Makkah Jeddah Medina" },
    { id: "Asia/Dubai", city: "Dubai", place: "United Arab Emirates", search: "Abu Dhabi UAE" },
    { id: "Europe/London", city: "London", place: "United Kingdom", search: "UK England" },
    { id: "America/New_York", city: "New York", place: "United States", search: "USA East Coast" },
  ] },
  { heading: "East Africa", zones: [
    { id: "Africa/Nairobi", city: "Nairobi", place: "Kenya" },
    { id: "Africa/Djibouti", city: "Djibouti", place: "Djibouti" },
    { id: "Africa/Addis_Ababa", city: "Addis Ababa", place: "Ethiopia" },
    { id: "Africa/Kampala", city: "Kampala", place: "Uganda" },
  ] },
  { heading: "Gulf", zones: [
    { id: "Asia/Qatar", city: "Doha", place: "Qatar" },
    { id: "Asia/Kuwait", city: "Kuwait City", place: "Kuwait" },
    { id: "Asia/Bahrain", city: "Manama", place: "Bahrain" },
    { id: "Asia/Muscat", city: "Muscat", place: "Oman" },
  ] },
  { heading: "Europe", zones: [
    { id: "Europe/Dublin", city: "Dublin", place: "Ireland" },
    { id: "Europe/Stockholm", city: "Stockholm", place: "Sweden" },
    { id: "Europe/Oslo", city: "Oslo", place: "Norway" },
    { id: "Europe/Copenhagen", city: "Copenhagen", place: "Denmark" },
    { id: "Europe/Helsinki", city: "Helsinki", place: "Finland" },
    { id: "Europe/Berlin", city: "Berlin", place: "Germany" },
    { id: "Europe/Amsterdam", city: "Amsterdam", place: "Netherlands" },
    { id: "Europe/Paris", city: "Paris", place: "France" },
    { id: "Europe/Rome", city: "Rome", place: "Italy" },
    { id: "Europe/Brussels", city: "Brussels", place: "Belgium" },
    { id: "Europe/Zurich", city: "Zurich", place: "Switzerland" },
    { id: "Europe/Madrid", city: "Madrid", place: "Spain" },
    { id: "Europe/Istanbul", city: "Istanbul", place: "Türkiye" },
  ] },
  { heading: "North America", zones: [
    { id: "America/Toronto", city: "Toronto", place: "Canada" },
    { id: "America/Chicago", city: "Chicago", place: "United States", search: "USA Central" },
    { id: "America/Winnipeg", city: "Winnipeg", place: "Canada" },
    { id: "America/Denver", city: "Denver", place: "United States", search: "USA Mountain" },
    { id: "America/Edmonton", city: "Edmonton", place: "Canada" },
    { id: "America/Los_Angeles", city: "Los Angeles", place: "United States", search: "USA California Pacific" },
    { id: "America/Vancouver", city: "Vancouver", place: "Canada" },
    { id: "America/Phoenix", city: "Phoenix", place: "United States", search: "USA Arizona" },
    { id: "America/Halifax", city: "Halifax", place: "Canada" },
  ] },
  { heading: "Other", zones: [
    { id: "UTC", city: "UTC", place: "Coordinated Universal Time" },
    { id: "Asia/Kuala_Lumpur", city: "Kuala Lumpur", place: "Malaysia" },
    { id: "Asia/Singapore", city: "Singapore", place: "Singapore" },
    { id: "Australia/Sydney", city: "Sydney", place: "Australia" },
  ] },
];

const curated = [...new Map(groups.flatMap(group => group.zones).map(zone => [zone.id, zone])).values()];
const curatedById = new Map(curated.map(zone => [zone.id, zone]));

function zoneDetails(id: string): Zone {
  return curatedById.get(id) ?? {
    id,
    city: id === "UTC" ? "UTC" : id.split("/").at(-1)?.replaceAll("_", " ") ?? id,
    place: id.includes("/") ? id.split("/")[0].replaceAll("_", " ") : "Time zone",
  };
}

function offsetFor(id: string) {
  try {
    const part = new Intl.DateTimeFormat("en", { timeZone: id, timeZoneName: "shortOffset" })
      .formatToParts(new Date()).find(item => item.type === "timeZoneName")?.value ?? "GMT";
    return part === "GMT" ? "UTC+0" : part.replace("GMT", "UTC");
  } catch {
    return "";
  }
}

export function TimeZonePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [available] = useState<string[]>(() => typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []);

  const selected = zoneDetails(value);
  const search = query.trim().toLocaleLowerCase();
  const allIds = [...new Set([value, ...curated.map(zone => zone.id), ...available])];
  const matches = search ? allIds.filter(zoneId => {
    const zone = zoneDetails(zoneId);
    return `${zone.city} ${zone.place} ${zone.id} ${zone.search ?? ""}`.toLocaleLowerCase().includes(search);
  }).slice(0, 45) : [];

  function select(zoneId: string) {
    onChange(zoneId);
    setOpen(false);
    setQuery("");
  }

  function row(zone: Zone) {
    return <button key={zone.id} type="button" className="time-zone-row" onClick={() => select(zone.id)} aria-label={`${zone.city}, ${zone.place}, ${offsetFor(zone.id)}`}>
      <span><strong>{zone.city}</strong><small>{zone.place}</small></span>
      <span className="time-zone-row-end"><span>{offsetFor(zone.id)}</span>{value === zone.id && <Check size={17} aria-hidden="true" />}</span>
    </button>;
  }

  return <div className="time-zone-picker">
    <div className="time-zone-label" id={`${id}-label`}>Time zone</div>
    <Popover open={open} onOpenChange={next => { setOpen(next); if (!next) setQuery(""); }}>
      <PopoverTrigger asChild>
        <button type="button" className="time-zone-trigger" aria-labelledby={`${id}-label ${id}-value`}>
          <Globe2 size={21} strokeWidth={1.8} aria-hidden="true" />
          <span id={`${id}-value`} className="time-zone-trigger-value">{selected.city}, {selected.place} <small>{offsetFor(value)}</small></span>
          <ChevronDown size={20} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="time-zone-popover" aria-label="Choose a time zone">
        <div className="time-zone-popover-heading"><strong>Choose your time zone</strong><span>Search by city, country, or region.</span></div>
        <div className="time-zone-search"><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search time zones" aria-label="Search time zones" /></div>
        <div className="time-zone-list">
          {search ? matches.length ? <div className="time-zone-group"><div className="time-zone-group-title">Results</div>{matches.map(zoneId => row(zoneDetails(zoneId)))}</div> : <p className="time-zone-empty">No matching time zone. Try a nearby city.</p>
            : <>{!curatedById.has(value) && <div className="time-zone-group"><div className="time-zone-group-title">Your current choice</div>{row(selected)}</div>}{groups.map(group => <div className="time-zone-group" key={group.heading}><div className="time-zone-group-title">{group.heading}</div>{group.zones.map(row)}</div>)}</>}
        </div>
        <p className="time-zone-footnote">UTC offsets reflect today and can change with daylight saving time.</p>
      </PopoverContent>
    </Popover>
  </div>;
}
