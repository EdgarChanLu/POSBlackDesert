// lib/storage.ts
// Persistencia simple en localStorage para eventos.
// Exporta: getEvents, getEvent, saveEvent, updateEventStatus, deleteEvent

import type { Event } from "./types"

const STORAGE_KEY = "events_v1"

function readAll(): Event[] {
  try {
    if (typeof window === "undefined") return []
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Event[]
    // Compatibilidad: si algún evento no tiene status, lo dejamos tal cual (tu tipo original no tiene status)
    return parsed
  } catch (err) {
    console.error("Error reading events from storage", err)
    return []
  }
}

function writeAll(events: Event[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
  } catch (err) {
    console.error("Error writing events to storage", err)
  }
}

/**
 * Devuelve todos los eventos.
 */
export function getEvents(): Event[] {
  return readAll()
}

/**
 * Devuelve un evento por id (o undefined si no existe).
 * Firma: getEvent(id: string): Event | undefined
 */
export function getEvent(id: string): Event | undefined {
  return readAll().find((e) => e.id === id)
}

/**
 * Guarda o actualiza un evento.
 */
export function saveEvent(event: Event) {
  const all = readAll()
  const idx = all.findIndex((e) => e.id === event.id)
  if (idx >= 0) {
    all[idx] = { ...event }
  } else {
    all.push({ ...event })
  }
  writeAll(all)
  return event
}

/**
 * Actualiza sólo el status (si prefieres mantener este helper).
 * Si no usas status en tu modelo, no hace nada y se puede omitir.
 */
export function updateEventStatus(id: string, status: string) {
  const all = readAll()
  const idx = all.findIndex((e) => e.id === id)
  if (idx < 0) return
  // @ts-ignore compatibility: tu Event original no tiene `status`, pero si lo añades lo guarda.
  all[idx] = { ...all[idx], status }
  writeAll(all)
}

/**
 * Elimina un evento por id.
 */
export function deleteEvent(id: string) {
  const all = readAll().filter((e) => e.id !== id)
  writeAll(all)
}