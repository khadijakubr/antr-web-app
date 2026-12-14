import { supabase } from './supabase'

const HELLO_ID = 1
let channelCounter = 0

export async function getHello() {
  const { data, error } = await supabase
    .from('hello')
    .select('id, text, updated_at')
    .eq('id', HELLO_ID)
    .single()

  if (error) throw error
  return data
}

export async function updateHelloText(text) {
  const { data, error } = await supabase
    .from('hello')
    .update({ text })
    .eq('id', HELLO_ID)
    .select('id, text, updated_at')
    .single()

  if (error) throw error
  return data
}

export function subscribeHello({ onChange, onStatus }) {
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`hello-changes-${++channelCounter}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'hello',
        filter: `id=eq.${HELLO_ID}`,
      },
      (payload) => onChange(payload.new),
    )
    .subscribe((status) => onStatus(status))

  return () => {
    supabase.removeChannel(channel)
  }
}
