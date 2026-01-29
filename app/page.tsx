"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Plus } from "lucide-react"
import { getEvents } from "@/lib/storage"
import type { Event } from "@/lib/types"
import { NewEventModal } from "@/components/new-event-modal"
import { PastEventModal } from "@/components/past-event-modal"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const [events, setEvents] = useState<Event[]>([])
  const [isNewEventOpen, setIsNewEventOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [filter, setFilter] = useState<"upcoming" | "past" | "finalized">("upcoming")
  const router = useRouter()

  useEffect(() => {
    const loaded = (getEvents() || [])
      .slice()
      .map((e) => ({ ...e, status: e.status ?? "open" }))
      .sort((a, b) => parseDateAsLocal(b.date).getTime() - parseDateAsLocal(a.date).getTime())
    setEvents(loaded)
  }, [])

  const handleEventCreated = (eventId: string) => {
    setIsNewEventOpen(false)
    router.push(`/event/${eventId}`)
  }

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event)
  }

  // parse "YYYY-MM-DD" (or other) as local date (avoid timezone shift)
  const parseDateAsLocal = (dateStr?: string | null) => {
    if (!dateStr) return new Date(NaN)
    if (dateStr.includes("T") || dateStr.includes("Z")) return new Date(dateStr)
    const parts = dateStr.split("-").map((s) => Number(s))
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2])
    }
    return new Date(dateStr)
  }

  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const filtered = events.filter((e) => {
    if (filter === "finalized") return e.status === "finalized"
    const d = parseDateAsLocal(e.date)
    if (filter === "upcoming") {
      return !isNaN(d.getTime()) && d >= startOfToday && e.status !== "finalized"
    }
    // past
    return !isNaN(d.getTime()) && d < startOfToday && e.status !== "finalized"
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="container mx-auto px-4 py-12 relative">
        {/* Logo cargado directamente desde public/Logo_BD.jpg
            Ajuste: disminuyo el tamaño del logo dentro del marco circular para dejar más aire. */}
        <div className="absolute left-6 top-8 z-30">
          <div
            className="h-32 w-32 rounded-full overflow-hidden border-2 border-slate-700 shadow-lg bg-black flex items-center justify-center"
            style={{ padding: 0 }}
            aria-hidden="true"
          >
            <img
              src="/Logo_BD.jpg"
              alt="Logo del club"
              width={150}
              height={150}
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).style.display = "none"
              }}
              style={{
                display: "block",
                width: "100%",        // reducido para que el logo quede más pequeño dentro del círculo
                height: "72%",
                objectFit: "contain", // mantiene el logo completo sin recorte
                objectPosition: "center",
                backgroundColor: "transparent",
              }}
            />
          </div>
        </div>

        <div className="mb-12 text-center">
          <h1 className="text-5xl font-bold text-white mb-3 tracking-tight">Black Desert Tournaments</h1>
          <p className="text-slate-400 text-lg">Gestión de eventos y torneos</p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="flex justify-center mb-6">
            <Button size="lg" onClick={() => setIsNewEventOpen(true)} className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg px-8 py-6 text-lg font-semibold">
              <Plus className="mr-2 h-6 w-6" /> Nuevo Evento
            </Button>
          </div>

          {/* Filters / tabs */}
          <div className="flex gap-3 justify-center mb-6">
            <button
              className={`px-4 py-2 rounded ${filter === "upcoming" ? "bg-slate-800 text-white" : "text-slate-400"}`}
              onClick={() => setFilter("upcoming")}
            >
              Próximos
            </button>
            <button
              className={`px-4 py-2 rounded ${filter === "past" ? "bg-slate-800 text-white" : "text-slate-400"}`}
              onClick={() => setFilter("past")}
            >
              Anteriores
            </button>
            <button
              className={`px-4 py-2 rounded ${filter === "finalized" ? "bg-slate-800 text-white" : "text-slate-400"}`}
              onClick={() => setFilter("finalized")}
            >
              Finalizados
            </button>
          </div>

          {filtered.length > 0 ? (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white mb-6">Eventos</h2>
              <div className="grid gap-4">
                {filtered.map((event) => (
                  <Card key={event.id} className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-colors cursor-pointer backdrop-blur-sm">
                    <div className="p-6 flex items-center justify-between">
                      <div onClick={() => router.push(`/event/${event.id}`)} className="flex-1 cursor-pointer">
                        <h3 className="text-xl font-semibold text-white mb-2">{event.name}</h3>
                        <p className="text-slate-400 text-sm">
                          {(() => {
                            const d = parseDateAsLocal(event.date)
                            return isNaN(d.getTime())
                              ? ""
                              : d.toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" })
                          })()}{" "}
                          {event.location ? `• ${event.location}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-3xl font-bold text-cyan-400">{event.attendees.length}</div>
                          <div className="text-slate-400 text-sm">asistentes</div>
                        </div>

                        {/* Admin / Registrar button always present per request */}
                        <div>
                          <Button size="sm" onClick={() => router.push(`/event/${event.id}`)} className="bg-slate-900 border border-slate-700 text-white">
                            Administrar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="text-slate-500 text-lg">No hay eventos en esta categoría</div>
            </div>
          )}
        </div>
      </div>

      <NewEventModal open={isNewEventOpen} onOpenChange={setIsNewEventOpen} onEventCreated={handleEventCreated} />

      {selectedEvent && (
        <PastEventModal event={selectedEvent} open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)} />
      )}
    </div>
  )
}