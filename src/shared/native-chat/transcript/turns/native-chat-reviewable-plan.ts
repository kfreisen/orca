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
  const latest = latestNativeChatTurnSinceRequest(items, submissions, undefined, undefined, {
    latestTurn,
    countCommandTurns: true
  })
  if (
    !latest ||
    latest.verdict !== 'success' ||
    (latestTurn && latestTurn.itemId !== latest.turnItem.itemId)
  ) {
    return null
  }
  return (
    items.findLast(
      (item) =>
        item.turnScope?.kind === 'turn' &&
        item.turnScope.turnItemId === latest.turnItem.itemId &&
        isRootAgentJournalItem(item) &&
        item.body.kind === 'status' &&
        item.body.presentation === 'plan-document' &&
        item.body.text.trim().length > 0
    )?.itemId ?? null
  )
}
