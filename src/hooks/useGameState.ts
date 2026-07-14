import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { GameState, Question } from '../types';

export function useGameState() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGameState = useCallback(async () => {
    try {
      const { data: stateData, error: stateError } = await supabase
        .from('game_state')
        .select('*')
        .eq('id', 1)
        .single();

      if (stateError) throw stateError;
      setGameState(stateData);

      if (stateData.current_question_id && stateData.status === 'active') {
        const { data: qData, error: qError } = await supabase
          .from('active_question_view')
          .select('*')
          .eq('id', stateData.current_question_id)
          .single();
          
        if (qError && qError.code !== 'PGRST116') { // Ignore "no rows returned" error
           console.error('Error fetching question:', qError);
        } else {
           setActiveQuestion(qData);
        }
      } else {
        setActiveQuestion(null);
      }
    } catch (error) {
      console.error('Error fetching game state:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGameState();

    const channel = supabase
      .channel('public:game_state')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_state' },
        (payload) => {
          console.log('Game state changed:', payload.new);
          fetchGameState(); // Re-fetch to get the question details if needed
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchGameState]);

  return { gameState, activeQuestion, loading, refresh: fetchGameState };
}
