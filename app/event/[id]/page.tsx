"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card } from "@/components/ui/card"
import { getEvent, saveEvent } from "@/lib/storage"
import type { Event, Attendee } from "@/lib/types"
import { ArrowLeft, Settings, FileText, Plus } from "lucide-react"
import { AttendeeTable } from "@/components/attendee-table"
import { SettingsModal } from "@/components/settings-modal"
import { cn } from "@/lib/utils"

export default function EventPage() {
  const params = useParams()
  const router = useRouter()

  // State (all hooks declared in stable order)
  const [event, setEvent] = useState<Event | null>(null)
  const [gamertag, setGamertag] = useState("")
  const [selectedTournaments, setSelectedTournaments] = useState<string[]>([])
  const [isBDPlayer, setIsBDPlayer] = useState(false)
  const [editingAttendee, setEditingAttendee] = useState<Attendee | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "other">("cash")
  const [showSummaryOnly, setShowSummaryOnly] = useState(false)
  
  // Helper: parse date strings as local midnight when they are date-only (YYYY-MM-DD)
  const parseDateAsLocal = (dateStr: string | undefined | null) => {
    if (!dateStr) return new Date(NaN)
      if (dateStr.includes("T") || dateStr.includes("Z")) return new Date(dateStr)
        const parts = dateStr.split("-").map((s) => Number(s))
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      return new Date(parts[0], parts[1] - 1, parts[2])
    }
    return new Date(dateStr)
  }
  
  // Helper: determine if the event is ended (finalized OR date has passed local day)
  const eventEnded = (ev: Event | null) => {
    if (!ev) return false
    // support both `finalized` flag and older models
    const finalizedFlag = (ev as any).finalized ?? false
    if (finalizedFlag) return true
    const eventDate = parseDateAsLocal(ev.date)
    if (isNaN(eventDate.getTime())) return false
    // Start of next day in local time
    const startOfNextDay = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate() + 1, 0, 0, 0)
    const now = new Date()
    return now >= startOfNextDay
  }

  // Load event once on mount
  useEffect(() => {
    const id = Array.isArray(params.id) ? params.id[0] : params.id
    if (!id) return
    const loadedEvent = getEvent(id)
    if (loadedEvent) {
      setEvent(loadedEvent)
      // Decide whether to show summary-only: if event is finalized OR the event date has passed (local)
      setShowSummaryOnly(eventEnded(loadedEvent))
    } else {
      router.push("/")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, router])

  const handleTournamentToggle = (tournamentId: string) => {
    setSelectedTournaments((prev) =>
      prev.includes(tournamentId) ? prev.filter((id) => id !== tournamentId) : [...prev, tournamentId],
    )
  }

  const handleAdd = () => {
    if (!event || !gamertag.trim()) return

    const now = new Date().toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })

    if (editingAttendee) {
      // Update existing attendee (preserve paymentMethod if present)
      const updatedAttendees = event.attendees.map((a) =>
        a.id === editingAttendee.id
          ? {
              ...a,
              gamertag,
              tournaments: selectedTournaments,
              isBDPlayer,
              // preserve or set paymentMethod
              paymentMethod,
            }
          : a,
      )
      const updatedEvent = { ...event, attendees: updatedAttendees }
      setEvent(updatedEvent)
      saveEvent(updatedEvent)
      setEditingAttendee(null)
    } else {
      // Add new attendee (include paymentMethod)
      const newAttendee: Attendee & { paymentMethod?: string } = {
        id: Date.now().toString(),
        gamertag: gamertag.trim(),
        tournaments: selectedTournaments, // puede ser []
        isBDPlayer,
        arrivalTime: now,
        ...(paymentMethod ? { paymentMethod } : {}),
      }
      const updatedEvent = {
        ...event,
        attendees: [...event.attendees, newAttendee as Attendee],
      }
      setEvent(updatedEvent)
      saveEvent(updatedEvent)
    }

    // Reset form
    setGamertag("")
    setSelectedTournaments([])
    setIsBDPlayer(false)
    setPaymentMethod("cash")
  }

  const handleEdit = (attendee: Attendee) => {
    setEditingAttendee(attendee)
    setGamertag(attendee.gamertag)
    setSelectedTournaments(attendee.tournaments)
    // Coerce possible undefined to boolean
    setIsBDPlayer(Boolean((attendee as any).isBDPlayer))
    // attendee might not have paymentMethod in older types
    setPaymentMethod(((attendee as any).paymentMethod as "cash" | "card" | "other") ?? "cash")
  }

  const handleDelete = (attendeeId: string) => {
    if (!event) return
    const updatedEvent = {
      ...event,
      attendees: event.attendees.filter((a) => a.id !== attendeeId),
    }
    setEvent(updatedEvent)
    saveEvent(updatedEvent)
  }

  const handleCancelEdit = () => {
    setEditingAttendee(null)
    setGamertag("")
    setSelectedTournaments([])
    setIsBDPlayer(false)
    setPaymentMethod("cash")
  }

  const handleSettingsSaved = (updatedEvent: Event) => {
    setEvent(updatedEvent)
    // When settings change (including finalized flag), reevaluate whether to show summary-only
    setShowSummaryOnly(eventEnded(updatedEvent))
  }

  // Finalize button handler (confirm then persist and redirect)
  const handleFinalize = () => {
    if (!event) return
    const ok = window.confirm("¿Estás seguro de finalizar el torneo? Esto cerrará el registro y mostrará solo el resumen.")
    if (!ok) return
    const updatedEvent = { ...(event as any), finalized: true } as Event
    setEvent(updatedEvent)
    saveEvent(updatedEvent)
    router.push("/")
  }

  // --------- Cálculo por torneo ----------
  const calculateTotal = () => {
    if (!event) return 0
    let total = isBDPlayer ? 0 : (event as any).venueCost ?? 0
    selectedTournaments.forEach((tId) => {
      const tournament = event.tournaments.find((t) => t.id === tId)
      if (tournament) {
        if (!isBDPlayer) total += tournament.cost
      }
    })
    return total
  }

  const calculateVenueCollected = (ev: Event) => {
    const nonBDCount = ev.attendees.filter((a) => !((a as any).isBDPlayer)).length
    return nonBDCount * ((ev as any).venueCost ?? 0)
  }

  const calculateTournamentPots = (ev: Event) => {
    const result = ev.tournaments.map((tournament) => {
      const participants = ev.attendees.filter((a) => a.tournaments.includes(tournament.id))
      const bdCount = participants.filter((p) => (p as any).isBDPlayer).length
      const nonBDCount = participants.length - bdCount

      const nonBDSum = nonBDCount * tournament.cost
      const bdContribution = bdCount * tournament.cost * 0.5
      const pot = nonBDSum + bdContribution

      return {
        tournamentId: tournament.id,
        name: tournament.name,
        participants: participants.length,
        cost: tournament.cost,
        pot,
        bdContributionTakenFromVenue: bdContribution,
        collectedFromParticipants: nonBDSum,
      }
    })

    return result
  }

  const calculateVenueRemaining = (ev: Event) => {
    const collected = calculateVenueCollected(ev)
    const tournamentPots = calculateTournamentPots(ev)
    const totalBdTaken = tournamentPots.reduce((acc, t) => acc + t.bdContributionTakenFromVenue, 0)
    const remaining = collected - totalBdTaken
    return remaining > 0 ? remaining : 0
  }
  // -------------------------------------------------------

  if (!event) return null

  const isFormValid = gamertag.trim().length > 0
  const total = calculateTotal()

  const venueCollected = calculateVenueCollected(event)
  const tournamentPots = calculateTournamentPots(event)
  const venueRemaining = calculateVenueRemaining(event)
  const totalPot = tournamentPots.reduce((acc, t) => acc + t.pot, 0)
  const totalBdContributionTaken = tournamentPots.reduce((acc, t) => acc + t.bdContributionTakenFromVenue, 0)

  const cashCount = event.attendees.filter((a) => (a as any).paymentMethod === "cash").length
  const cardCount = event.attendees.filter((a) => (a as any).paymentMethod === "card").length
  const otherPaymentCount = event.attendees.filter((a) => !(a as any).paymentMethod || (a as any).paymentMethod === "other").length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                // Back behavior: if event is today, show summary-only; else navigate home
                if (eventEnded(event)) {
                  setShowSummaryOnly(true)
                } else {
                  router.push("/")
                }
              }}
              className="text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver
            </Button>

            <Button
              variant="destructive"
              onClick={handleFinalize}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Finalizar torneo
            </Button>

            {showSummaryOnly && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowSummaryOnly(false)}
                  className="text-slate-300 hover:text-white border-slate-700 bg-transparent"
                >
                  Ver detalles del evento
                </Button>

                <Button
                  variant="ghost"
                  onClick={() => router.push("/")}
                  className="ml-2 text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  Ir al inicio
                </Button>
              </>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsSettingsOpen(true)}
              className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
            >
              <Settings className="mr-2 h-4 w-4" />
              Configuración
            </Button>
            <Button
              onClick={() => {
                const { generateReport } = require("@/lib/report-generator")
                generateReport(event)
              }}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white"
            >
              <FileText className="mr-2 h-4 w-4" />
              Reporte
            </Button>
          </div>
        </div>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">{event.name}</h1>
          <p className="text-slate-400">
            {parseDateAsLocal(event.date).toLocaleDateString("es-ES", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}{" "}
            • {event.location}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* If showSummaryOnly is true, we hide the registration card and the attendee table.
              Otherwise we show the full registration UI. */}
          {!showSummaryOnly && (
            <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold text-white">
                    {editingAttendee ? "Editar Asistente" : "Registrar Asistente"}
                  </h2>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="bdPlayer"
                      checked={isBDPlayer}
                      onCheckedChange={(checked) => setIsBDPlayer(checked as boolean)}
                    />
                    <Label htmlFor="bdPlayer" className="text-cyan-400 font-medium cursor-pointer">
                      BD Player
                    </Label>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="gamertag" className="text-slate-200">
                      Gamertag
                    </Label>
                    <Input
                      id="gamertag"
                      value={gamertag}
                      onChange={(e) => setGamertag(e.target.value)}
                      placeholder="Ingresa el gamertag"
                      className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label className="text-slate-200">Torneos</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {event.tournaments.map((tournament) => {
                        const isSelected = selectedTournaments.includes(tournament.id)
                        return (
                          <button
                            key={tournament.id}
                            onClick={() => handleTournamentToggle(tournament.id)}
                            className={cn(
                              "p-4 rounded-lg border-2 transition-all text-left",
                              isSelected
                                ? "bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border-cyan-500 shadow-lg shadow-cyan-500/20"
                                : "bg-slate-900 border-slate-700 hover:border-slate-600",
                            )}
                          >
                            <div className="font-semibold text-white mb-1">{tournament.name}</div>
                            <div className={cn("text-sm", isSelected ? "text-cyan-400" : "text-slate-400")}>
                              ${tournament.cost.toFixed(2)}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Payment method selector (minimal) */}
                  <div>
                    <Label className="text-slate-200">Método de pago</Label>
                    <div className="flex gap-3 mt-2">
                      <Button
                        onClick={() => setPaymentMethod("cash")}
                        className={cn("px-4 py-2", paymentMethod === "cash" ? "bg-cyan-600 text-white" : "bg-slate-900 text-slate-300")}
                      >
                        Efectivo
                      </Button>
                      <Button
                        onClick={() => setPaymentMethod("card")}
                        className={cn("px-4 py-2", paymentMethod === "card" ? "bg-blue-600 text-white" : "bg-slate-900 text-slate-300")}
                      >
                        Tarjeta
                      </Button>
                      <Button
                        onClick={() => setPaymentMethod("other")}
                        className={cn("px-4 py-2", paymentMethod === "other" ? "bg-amber-600 text-white" : "bg-slate-900 text-slate-300")}
                      >
                        Otro
                      </Button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-slate-400">Total a pagar:</span>
                      <span className="text-3xl font-bold text-cyan-400">${total.toFixed(2)}</span>
                    </div>

                    {isBDPlayer && (
                      <div className="text-sm text-cyan-400 mb-4 bg-cyan-500/10 p-3 rounded-lg border border-cyan-500/30">
                        BD Player: No paga venue ni inscripción. Su inscripción afecta el pot (50% tomado desde venue).
                      </div>
                    )}

                    <div className="flex gap-2">
                      {editingAttendee && (
                        <Button
                          variant="outline"
                          onClick={handleCancelEdit}
                          className="flex-1 bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
                        >
                          Cancelar
                        </Button>
                      )}
                      <Button
                        onClick={handleAdd}
                        disabled={!isFormValid}
                        className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        {editingAttendee ? "Actualizar" : "Agregar"}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
            <div className="p-6">
              <h2 className="text-2xl font-semibold text-white mb-6">Resumen</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-900 rounded-lg">
                  <span className="text-slate-400">Total Asistentes</span>
                  <span className="text-2xl font-bold text-white">{event.attendees.length}</span>
                </div>

                <div className="space-y-2">
                  {event.tournaments.map((tournament) => {
                    const count = event.attendees.filter((a) => a.tournaments.includes(tournament.id)).length
                    return (
                      <div
                        key={tournament.id}
                        className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg"
                      >
                        <span className="text-slate-300">{tournament.name}</span>
                        <span className="text-cyan-400 font-semibold">{count}</span>
                      </div>
                    )
                  })}
                </div>

                <div className="pt-4 border-t border-slate-700">
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-cyan-500/10 to-blue-600/10 rounded-lg border border-cyan-500/30">
                    <span className="text-slate-300">Recaudado (Venue)</span>
                    <span className="text-xl font-bold text-cyan-400">${venueCollected.toFixed(2)}</span>
                  </div>

                  <div className="mt-3">
                    <h3 className="text-slate-300 mb-2">Pots por torneo (estimado)</h3>
                    <div className="space-y-2">
                      {tournamentPots.map((t) => (
                        <div key={t.tournamentId} className="flex items-center justify-between p-3 bg-slate-900/60 rounded-lg">
                          <div>
                            <div className="text-slate-200 font-medium">{t.name}</div>
                            <div className="text-sm text-slate-400">
                              Participantes: {t.participants} • Inscripción: ${t.cost.toFixed(2)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-white font-semibold">${t.pot.toFixed(2)}</div>
                            {t.bdContributionTakenFromVenue > 0 && (
                              <div className="text-sm text-slate-400">BD desde venue: ${t.bdContributionTakenFromVenue.toFixed(2)}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                      <span className="text-slate-300">Total Pot (todos los torneos)</span>
                      <span className="text-xl font-bold text-white">${totalPot.toFixed(2)}</span>
                    </div>

                    <div className="mt-4 p-4 bg-slate-900 rounded-lg border border-slate-700">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">Pagos en Efectivo</span>
                        <span className="text-xl font-bold text-white">{cashCount}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-slate-300">Pagos con Tarjeta</span>
                        <span className="text-xl font-bold text-white">{cardCount}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-slate-300">No especificado / Otro</span>
                        <span className="text-xl font-bold text-white">{otherPaymentCount}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-300">Venue restante (tras aporte al pot)</span>
                    <span className="text-xl font-bold text-cyan-400">${venueRemaining.toFixed(2)}</span>
                  </div>

                  {totalBdContributionTaken > 0 && (
                    <div className="mt-3 text-sm text-slate-400">
                      <em>
                        Observación: ${totalBdContributionTaken.toFixed(
                          2,
                        )} del venue se ha destinado para completar el 50% de inscripción de BD Players al pot.
                      </em>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Only show attendee table when not in summary-only mode */}
        {!showSummaryOnly && <AttendeeTable event={event} onEdit={handleEdit} onDelete={handleDelete} />}
      </div>

      <SettingsModal
        event={event}
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        onSave={handleSettingsSaved}
      />
    </div>
  )
}