import { supabase } from './supabaseClient';

export type BeatData = {
  grid: boolean[][];
  tempo: number;
};

export async function saveBeat(beat: BeatData): Promise<void> {
  const name =
    window.prompt('Name your beat (optional):') || 'Untitled beat';

  const { error } = await supabase.from('beats').insert({
    name,
    data: beat,
  });

  if (error) {
    throw error;
  }
}

export async function loadLatestBeat(): Promise<BeatData | null> {
  const { data, error } = await supabase
    .from('beats')
    .select('data')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data || !data.data) {
    return null;
  }

  return data.data as BeatData;
}

