import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { masteryKey, masteryRows, myFocus, myFocusKey, myTopics, myTopicsKey } from './focusApi'
import { nextActivity } from './next'

/** The player's suggested next step, worked out in the app from their own rows and the topics open to them. */
export function useNextActivity(uid: string | undefined) {
  const rows = useQuery({ queryKey: masteryKey(uid), enabled: Boolean(uid), queryFn: masteryRows })
  const topics = useQuery({ queryKey: myTopicsKey(uid), enabled: Boolean(uid), queryFn: myTopics })
  const focus = useQuery({ queryKey: myFocusKey(uid), enabled: Boolean(uid), queryFn: myFocus })
  const suggestion = useMemo(() => (rows.data && topics.data ? nextActivity({ rows: rows.data, topics: topics.data }) : null), [rows.data, topics.data])
  return {
    suggestion,
    focus: focus.data ?? null,
    isPending: rows.isPending || topics.isPending,
    // A failed read is not "nothing to suggest": the card stays hidden rather than say something untrue.
    isError: rows.isError || topics.isError,
    practised: (rows.data ?? []).some((r) => r.attempts > 0),
  }
}
