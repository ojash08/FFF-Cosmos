export type QuestionStatus = 'draft' | 'active' | 'locked' | 'closed';
export type GameStatus = 'waiting' | 'active' | 'locked';
export type UserRole = 'admin' | 'participant';

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  team_name: string | null;
}

export type QuestionType = 'text' | 'mcq';

export interface Question {
  id: string;
  question_text: string;
  answer?: string; // Hidden from participants
  order: number;
  status: QuestionStatus;
  created_at: string;
  type: QuestionType;
  options?: string[];
}

export interface Team {
  id: string;
  name: string;
  score: number;
}

export interface Submission {
  id: string;
  team_id: string;
  question_id: string;
  submitted_answer: string;
  is_correct: boolean;
  points_awarded: number;
  submitted_at: string;
}

export interface GameState {
  id: number;
  current_question_id: string | null;
  status: GameStatus;
  updated_at: string;
}
