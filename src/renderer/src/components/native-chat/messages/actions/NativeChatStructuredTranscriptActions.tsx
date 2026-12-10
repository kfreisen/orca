import { useMemo, type ComponentProps, type ContextType } from 'react'
import { NativeChatRowActionsProvider } from './NativeChatRowActionsProvider'
import { NativeChatOrcaStopContext } from '../notices/native-chat-orca-stop-context'
import { NativeChatHostSetupContext } from '../../host-access/native-chat-host-setup'
import {
  NativeChatWorkerApprovalTimeline,
  nativeChatWorkerApprovalParty
} from '../../worker-approvals/NativeChatWorkerApprovals'
import { nativeChatReviewablePlan } from '../../../../../../shared/native-chat/transcript/turns/native-chat-reviewable-plan'
import {
  NativeChatPlanReviewContext,
  useNativeChatPlanReview
} from '../notices/NativeChatPlanReview'
import type { useNativeChatStructuredSessionController } from '../../use-native-chat-structured-session-controller'
import type { NativeChatStructuredComposerTransport } from '../../composer/submit/native-chat-structured-composer-transport'

type RowActions = ComponentProps<typeof NativeChatRowActionsProvider>
type Props = Pick<RowActions, 'chat' | 'forks'> & {
  pane: RowActions['pane'] & { sessionId: string; isVisible: boolean }
  controller: ReturnType<typeof useNativeChatStructuredSessionController>['controller']
  transport: NativeChatStructuredComposerTransport
  focusComposer: () => void
  stop: ContextType<typeof NativeChatOrcaStopContext>
  setup: ContextType<typeof NativeChatHostSetupContext>
  waiting: boolean
  children: ComponentProps<typeof NativeChatWorkerApprovalTimeline>['children']
}

export function NativeChatStructuredTranscriptActions({
  pane,
  controller,
  transport,
  waiting,
  focusComposer,
  chat,
  forks,
  stop,
  setup,
  children
}: Props) {
  const { liveJournalItems, submissions, latestTurn } = controller
  const ready =
    pane.agent === 'codex' &&
    pane.isVisible &&
    controller.status === 'ready' &&
    !controller.isWorking &&
    !waiting &&
    !controller.contextClear.clearing &&
    !transport.sessionPending &&
    !transport.sendBlockedReason &&
    !transport.sendOut
  const planId = useMemo(
    () => (ready ? nativeChatReviewablePlan(liveJournalItems, submissions, latestTurn) : null),
    [ready, liveJournalItems, submissions, latestTurn]
  )
  const review = useNativeChatPlanReview(
    planId,
    transport,
    controller.setStructuredOption,
    focusComposer
  )
  return (
    <NativeChatRowActionsProvider pane={pane} chat={chat} forks={forks}>
      <NativeChatPlanReviewContext value={review}>
        <NativeChatOrcaStopContext value={stop}>
          <NativeChatHostSetupContext value={setup}>
            <NativeChatWorkerApprovalTimeline
              party={nativeChatWorkerApprovalParty(pane)}
              target={pane.target}
            >
              {children}
            </NativeChatWorkerApprovalTimeline>
          </NativeChatHostSetupContext>
        </NativeChatOrcaStopContext>
      </NativeChatPlanReviewContext>
    </NativeChatRowActionsProvider>
  )
}
