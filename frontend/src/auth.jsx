import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

const LEAD_PERMS = ['meetings.create', 'meetings.review', 'tasks.assign', 'tasks.review', 'projects.manage', 'analytics.view']
const MEMBER_PERMS = ['meetings.create']

function readTeam() {
  try { return JSON.parse(sessionStorage.getItem('team')) } catch { return null }
}

export function AuthProvider({ children }) {
  const [rawUser, setRawUser] = useState(null)
  const [team, setTeam] = useState(readTeam)
  const [loading, setLoading] = useState(!!localStorage.getItem('access'))

  const saveTeam = useCallback((t) => {
    if (t) {
      sessionStorage.setItem('team', JSON.stringify(t))
      sessionStorage.setItem('teamId', String(t.id))
    } else {
      sessionStorage.removeItem('team')
      sessionStorage.removeItem('teamId')
    }
    setTeam(t)
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('access')) return
    api
      .get('/auth/me/')
      .then((r) => setRawUser(r.data))
      .catch(() => localStorage.clear())
      .finally(() => setLoading(false))
  }, [])

  // after a refresh, re-check the saved team (role may have changed, or the team may be gone)
  useEffect(() => {
    if (!rawUser) return
    const saved = readTeam()
    if (!saved) return
    api.get(`/teams/${saved.id}/`).then((r) => saveTeam(r.data)).catch(() => saveTeam(null))
  }, [rawUser, saveTeam])

  const login = async (username, password) => {
    const { data } = await api.post('/auth/login/', { username, password })
    localStorage.setItem('access', data.access)
    localStorage.setItem('refresh', data.refresh)
    setRawUser(data.user)
  }

  const logout = () => {
    localStorage.clear()
    sessionStorage.clear()
    setRawUser(null)
    setTeam(null)
  }

  const leaveTeam = useCallback(() => saveTeam(null), [saveTeam])

  const user = useMemo(() => {
    if (!rawUser || rawUser.role === 'ADMIN') return rawUser
    if (!team) return { ...rawUser, role: 'EMPLOYEE', team_role: null, permissions: [] }
    const lead = team.my_role === 'LEAD'
    return {
      ...rawUser,
      role: lead ? 'MANAGER' : 'EMPLOYEE',
      team_role: team.my_role,
      role_name: lead ? 'Team Lead' : 'Team Member',
      permissions: lead ? LEAD_PERMS : MEMBER_PERMS,
    }
  }, [rawUser, team])

  return (
    <Ctx.Provider value={{ user, loading, login, logout, team, selectTeam: saveTeam, leaveTeam }}>
      {children}
    </Ctx.Provider>
  )
}