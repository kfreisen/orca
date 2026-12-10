import type { AgentSessionLatestTurn } from '../../../agent-session/agent-session-wire'
import { isRootAgentJournalItem } from '../../../agent-session/journal/agent-session-journal-producer'
import type { AgentJournalRenderItem } from '../../../agent-session/journal/agent-session-journal-types'
import type { AgentJournalCardSubmission } from '../../../agent-session/requests/agent-session-queued-submission'
import { latestNativeChatTurnSinceRequest } from '../continuation/native-chat-orca-stop-cut'

/** Only the last proposal in the latest successful root turn can authorize another turn. */
export function nativeChatReviewablePlan(
  items: readonly AgentJournalRenderItem[],
  submissions: readonly AgentJournalCardSubmission[],
  latestTurn?: AgentSessionLatestTurn | null
): string | null {
  const proposals = new Map<string, string>()
  const latest = latestNativeChatTurnSinceRequest(
    items,
    submissions,
    undefined,
    (item) => {
      if (
        item.body.kind === 'status' &&
        item.body.presentation === 'plan-document' &&
        item.turnScope?.kind === 'turn' &&
        isRootAgentJournalItem(item) &&
        !proposals.has(item.turnScope.turnItemId) &&
        item.body.text.trim().length > 0
      ) {
        proposals.set(item.turnScope.turnItemId, item.itemId)
      }
    },
    { latestTurn, countCommandTurns: true }
  )
  if (
    !latest ||
    latest.verdict !== 'success' ||
    (latestTurn && latestTurn.itemId !== latest.turnItem.itemId)
  ) {
    return null
  }
  return proposals.get(latest.turnItem.itemId) ?? null
}
