import type { KeyboardEvent } from 'react'
import { keybindingMatchesAction } from '../../../../../../shared/keybindings/matching'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { useAppStore } from '@/store'
import type { NativeChatStructuredComposerTransport } from '../submit/native-chat-structured-composer-transport'
import { runSessionOptionSurfaceCall } from '../../session/options/controls/native-chat-session-option-surface-call'
import {
  shortcutProducesText,
  textInputOwnsComposition
} from '../../../../../../shared/keybindings/text-input-shortcut-policy'

export function handlePlanModeShortcut(
  event: KeyboardEvent<HTMLElement>,
  { optionSnapshot, optionsSurface }: NativeChatStructuredComposerTransport
): boolean {
  if (
    event.defaultPrevented ||
    (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.length === 1)
  ) {
    return false
  }
  const platform = getShortcutPlatform()
  if (
    textInputOwnsComposition(event.nativeEvent) ||
    shortcutProducesText(event.nativeEvent, platform) ||
    !keybindingMatchesAction(
      'chat.togglePlanMode',
      event,
      platform,
      useAppStore.getState().keybindings
    )
  ) {
    return false
  }
  const mode = optionSnapshot.find((option) => option.id === 'interactionMode')
  if (!mode?.settable || mode.kind.type !== 'select') {
    return false
  }
  const next = mode.kind.currentValue === 'plan' ? 'default' : 'plan'
  event.preventDefault()
  event.stopPropagation()
  if (!event.repeat && optionsSurface.admits?.('interactionMode', next)) {
    runSessionOptionSurfaceCall(
      next,
      () => undefined,
      () => optionsSurface.setOption('interactionMode', next)
    )
  }
  return true
}
