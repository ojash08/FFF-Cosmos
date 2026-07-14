import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Submission } from '../types';

export function useSubmissions(questionId: string | null) {
  const [submissions, setSubmissions] = useState<(Submission & { teams: { name: string } })[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubmissions = useCallback(async () => {
    if (!questionId) {
      setSubmissions([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('submissions')
        .select('*, teams(name)')
        .eq('question_id', questionId)
        .order('submitted_at', { ascending: true });

      if (error) throw error;
      setSubmissions(data as any || []);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  }, [questionId]);

  useEffect(() => {
    fetchSubmissions();

    if (!questionId) return;

    const channel = supabase
      .channel('public:submissions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions', filter: `question_id=eq.${questionId}` },
        () => {
          fetchSubmissions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSubmissions, questionId]);

  return { submissions, loading, refresh: fetchSubmissions };
}
