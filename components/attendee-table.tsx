"use client"

import { useState } from "react"
import type { Event, Attendee } from "@/lib/types"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface AttendeeTableProps {
  event: Event
  onEdit: (attendee: Attendee) => void
  onDelete: (attendeeId: string) => void
}

export function AttendeeTable({ event, onEdit, onDelete }: AttendeeTableProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [attendeeToDelete, setAttendeeToDelete] = useState<string | null>(null)
  const [password, setPassword] = useState("")

  const handleDeleteClick = (attendeeId: string) => {
    setAttendeeToDelete(attendeeId)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = () => {
    if (password === "delete" && attendeeToDelete) {
      onDelete(attendeeToDelete)
      setDeleteDialogOpen(false)
      setAttendeeToDelete(null)
      setPassword("")
    }
  }

  return (
    <>
      <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
        <div className="p-6">
          <h2 className="text-2xl font-semibold text-white mb-6">Lista de Asistentes</h2>

          {event.attendees.length === 0 ? (
            <div className="text-center py-12 text-slate-500">No hay asistentes registrados aún</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Gamertag</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Torneos</th>
                    <th className="text-left py-3 px-4 text-slate-400 font-medium">Hora de Llegada</th>
                    <th className="text-right py-3 px-4 text-slate-400 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {event.attendees.map((attendee) => {
                    const tournaments = attendee.tournaments
                      .map((tId) => event.tournaments.find((t) => t.id === tId)?.name)
                      .filter(Boolean)
                      .join(", ")

                    return (
                      <tr
                        key={attendee.id}
                        className="border-b border-slate-700/50 hover:bg-slate-900/50 transition-colors"
                      >
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-white font-medium">{attendee.gamertag}</span>
                            {attendee.isBDPlayer && (
                              <span className="text-xs bg-cyan-500/20 text-cyan-400 px-2 py-1 rounded border border-cyan-500/30">
                                BD
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-slate-300">{tournaments}</td>
                        <td className="py-4 px-4 text-slate-400">{attendee.arrivalTime}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit(attendee)}
                              className="text-slate-400 hover:text-cyan-400 hover:bg-slate-800"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteClick(attendee.id)}
                              className="text-slate-400 hover:text-red-400 hover:bg-slate-800"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription className="text-slate-400">
              Para eliminar este asistente, escribe "delete" en el campo de abajo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-slate-200">
              Contraseña
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Escribe 'delete'"
              className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
              onKeyDown={(e) => {
                if (e.key === "Enter" && password === "delete") {
                  handleConfirmDelete()
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setPassword("")
              }}
              className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmDelete}
              disabled={password !== "delete"}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
