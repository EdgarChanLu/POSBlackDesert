"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { Event } from "@/lib/types"
import { Download } from "lucide-react"
import { generateReport } from "@/lib/report-generator"

interface PastEventModalProps {
  event: Event
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PastEventModal({ event, open, onOpenChange }: PastEventModalProps) {
  const handleDownloadReport = () => {
    generateReport(event)
  }

  const getTournamentTotal = (tournamentId: string) => {
    const attendees = event.attendees.filter((a) => a.tournaments.includes(tournamentId))
    const tournament = event.tournaments.find((t) => t.id === tournamentId)
    return attendees.length * (tournament?.cost || 0)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">{event.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-slate-400 text-sm">Fecha</div>
              <div className="text-white font-medium">
                {new Date(event.date).toLocaleDateString("es-ES", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-sm">Ubicación</div>
              <div className="text-white font-medium">{event.location}</div>
            </div>
          </div>

          {event.description && (
            <div>
              <div className="text-slate-400 text-sm mb-1">Descripción</div>
              <div className="text-white">{event.description}</div>
            </div>
          )}

          <div>
            <div className="text-slate-400 text-sm mb-1">Total de Asistentes</div>
            <div className="text-3xl font-bold text-cyan-400">{event.attendees.length}</div>
          </div>

          <div>
            <div className="text-slate-400 text-sm mb-3">Torneos</div>
            <div className="space-y-3">
              {event.tournaments.map((tournament) => {
                const attendeeCount = event.attendees.filter((a) => a.tournaments.includes(tournament.id)).length
                const total = getTournamentTotal(tournament.id)

                return (
                  <div key={tournament.id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white font-medium">{tournament.name}</div>
                        <div className="text-slate-400 text-sm">{attendeeCount} participantes</div>
                      </div>
                      <div className="text-right">
                        <div className="text-cyan-400 font-semibold">${total.toFixed(2)}</div>
                        <div className="text-slate-400 text-sm">${tournament.cost.toFixed(2)} c/u</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <Button
            onClick={handleDownloadReport}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold"
          >
            <Download className="mr-2 h-4 w-4" />
            Descargar Reporte
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
