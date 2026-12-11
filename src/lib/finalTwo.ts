// Head-to-head analysis for when the pool is down to its last two players.
//
// A pure function over data the dashboard already has, plus the schedule for
// the weeks still to play. Like lib/insights.ts it is reveal-safe: the caller
// passes picks from completed weeks (public in full on the pick grid) and only
// the *revealed* picks for the current week. A pick that hasn't locked yet
// never reaches this module, so nothing here can hint at a hidden pick: a team
// stays on a player's board until their pick on it locks.

import { NFL_TEAMS, type Game } from '@/types'
import { getPickDeadline } from '@/lib/deadline'

export interface FinalTwoPlayer {
  id: string
  full_name: string
}

export interface FinalTwoScheduleGame {
  home_team: string
  away_team: string
  /** ISO kickoff, or null when the league hasn't set a time yet (late-season TBD slots). */
  kickoff_central: string | null
  /** True once the game has a result; it can no longer be picked. */
  final: boolean
}

export interface FinalTwoInput {
  /** Exactly two alive players, in display order. */
  players: [FinalTwoPlayer, FinalTwoPlayer]
  /** Picks from weeks before the current one, both players. */
  pastPicks: { player_id: string; team: string }[]
  /** player_id -> team, current week, revealed (locked) picks only. */
  revealedCurrentPicks: Record<string, string>
  currentWeek: number
  /** Schedule for the current week and every later regular-season week. */
  schedule: { week: number; games: FinalTwoScheduleGame[] }[]
  now: Date
}

/** One way the two could land on opposite sides of a game: A on `a`, B on `b`. */
export interface FinalTwoSplit {
  a: string
  b: string
}

export interface FinalTwoGame {
  away: string
  home: string
  kickoff: string | null
  /** Every assignment that puts the two players on opposite sides of this game. */
  splits: FinalTwoSplit[]
}

export interface FinalTwoWeek {
  week: number
  isCurrent: boolean
  games: FinalTwoGame[]
}

export interface FinalTwoModule {
  players: [FinalTwoPlayer, FinalTwoPlayer]
  /** Teams only player A can still pick. */
  onlyA: string[]
  /** Teams both can still pick. */
  shared: string[]
  /** Teams only player B can still pick. */
  onlyB: string[]
  /** Head-to-head games, current week through the last regular-season week. */
  weeks: FinalTwoWeek[]
  /** Both current-week picks, once both are public. */
  locked: { a: string; b: string; sameGame: boolean } | null
}

const byName = (a: string, b: string) => a.localeCompare(b)

export function computeFinalTwo(input: FinalTwoInput): FinalTwoModule {
  const { players, pastPicks, revealedCurrentPicks, currentWeek, schedule, now } = input
  const [A, B] = players

  // A team is spent the moment the pick on it is public: every past pick, plus
  // this week's pick once it has locked.
  const spentBy = (id: string) => {
    const spent = new Set(pastPicks.filter((p) => p.player_id === id).map((p) => p.team))
    if (revealedCurrentPicks[id]) spent.add(revealedCurrentPicks[id])
    return spent
  }
  const spentA = spentBy(A.id)
  const spentB = spentBy(B.id)
  const leftA = NFL_TEAMS.filter((t) => !spentA.has(t))
  const leftB = NFL_TEAMS.filter((t) => !spentB.has(t))

  const onlyA = leftA.filter((t) => spentB.has(t)).sort(byName)
  const onlyB = leftB.filter((t) => spentA.has(t)).sort(byName)
  const shared = leftA.filter((t) => !spentB.has(t)).sort(byName)

  const curA = revealedCurrentPicks[A.id] ?? null
  const curB = revealedCurrentPicks[B.id] ?? null

  const weeks: FinalTwoWeek[] = schedule
    .filter((w) => w.week >= currentWeek)
    .sort((x, y) => x.week - y.week)
    .map(({ week, games }) => {
      const isCurrent = week === currentWeek

      // Which team can each player still land on for a given game this week?
      // A locked pick pins them to that team. Otherwise any team they haven't
      // spent, as long as the game hasn't locked for picking yet.
      const open = (g: FinalTwoScheduleGame) => {
        if (g.final) return false
        if (!isCurrent || !g.kickoff_central) return true
        // getPickDeadline reads only the kickoff.
        return now < getPickDeadline({ kickoff_central: g.kickoff_central } as Game)
      }
      const canTake = (team: string, g: FinalTwoScheduleGame, cur: string | null, spent: Set<string>) => {
        if (isCurrent && cur) return cur === team
        return !spent.has(team) && open(g)
      }

      const out: FinalTwoGame[] = []
      for (const g of games) {
        const splits: FinalTwoSplit[] = []
        if (canTake(g.away_team, g, curA, spentA) && canTake(g.home_team, g, curB, spentB)) {
          splits.push({ a: g.away_team, b: g.home_team })
        }
        if (canTake(g.home_team, g, curA, spentA) && canTake(g.away_team, g, curB, spentB)) {
          splits.push({ a: g.home_team, b: g.away_team })
        }
        if (splits.length > 0) {
          out.push({ away: g.away_team, home: g.home_team, kickoff: g.kickoff_central, splits })
        }
      }
      out.sort((x, y) => (x.kickoff ?? '9999').localeCompare(y.kickoff ?? '9999'))
      return { week, isCurrent, games: out }
    })

  let locked: FinalTwoModule['locked'] = null
  if (curA && curB) {
    const cur = schedule.find((w) => w.week === currentWeek)
    const gameA = cur?.games.find((g) => g.home_team === curA || g.away_team === curA)
    const sameGame = !!gameA && curA !== curB && (gameA.home_team === curB || gameA.away_team === curB)
    locked = { a: curA, b: curB, sameGame }
  }

  return { players, onlyA, shared, onlyB, weeks, locked }
}
