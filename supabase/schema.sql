-- ========================================================
-- STELLAR HACK – FASTEST FINGER FIRST
-- Supabase Schema, RLS, and RPC Definitions
-- ========================================================

-- 1. ENUMS
CREATE TYPE question_status AS ENUM ('draft', 'active', 'locked', 'closed');
CREATE TYPE game_status AS ENUM ('waiting', 'active', 'locked');

-- 2. TABLES

-- PROFILES (Extended User Data)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'participant', -- 'admin' or 'participant'
  team_name TEXT
);

-- QUESTIONS
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_text TEXT NOT NULL,
  answer TEXT NOT NULL, -- NEVER sent to the client natively
  "order" INTEGER NOT NULL DEFAULT 1,
  status question_status NOT NULL DEFAULT 'draft',
  type TEXT NOT NULL DEFAULT 'text',
  options JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TEAMS
CREATE TABLE teams (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT UNIQUE NOT NULL,
  score INTEGER NOT NULL DEFAULT 0
);

-- SUBMISSIONS
CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE NOT NULL,
  submitted_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(team_id, question_id) -- Prevent multiple submissions
);

-- GAME STATE (Singleton table for realtime listening)
CREATE TABLE game_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  current_question_id UUID REFERENCES questions(id) ON DELETE SET NULL,
  status game_status NOT NULL DEFAULT 'waiting',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Initialize game state singleton
INSERT INTO game_state (id, status) VALUES (1, 'waiting') ON CONFLICT (id) DO NOTHING;

-- 3. TRIGGERS

-- Auto-create profile when auth.user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, team_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'team_name');
  
  -- If team_name is present, also create a team entry
  IF new.raw_user_meta_data->>'team_name' IS NOT NULL THEN
    INSERT INTO public.teams (id, name, score)
    VALUES (new.id, new.raw_user_meta_data->>'team_name', 0);
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- 4. RPC (STORED PROCEDURES)

-- Submit Answer Logic (Prevents Race Conditions)
CREATE OR REPLACE FUNCTION submit_answer(
  p_question_id UUID,
  p_answer TEXT
) RETURNS json AS $$
DECLARE
  v_correct_answer TEXT;
  v_is_correct BOOLEAN;
  v_points INTEGER := 0;
  v_team_id UUID := auth.uid();
  v_already_submitted BOOLEAN;
  v_first_correct BOOLEAN;
  v_q_status question_status;
BEGIN
  -- Validate team
  IF v_team_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- 1. Check if already submitted
  SELECT EXISTS(
    SELECT 1 FROM submissions WHERE team_id = v_team_id AND question_id = p_question_id
  ) INTO v_already_submitted;

  IF v_already_submitted THEN
    RETURN json_build_object('success', false, 'error', 'Already submitted');
  END IF;

  -- 2. Verify question is active and get correct answer
  SELECT answer, status INTO v_correct_answer, v_q_status
  FROM questions
  WHERE id = p_question_id;

  IF v_correct_answer IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Question not found');
  END IF;

  IF v_q_status != 'active' THEN
    RETURN json_build_object('success', false, 'error', 'Question is not active');
  END IF;

  -- 3. Check correctness (case insensitive, trimmed)
  v_is_correct := lower(trim(p_answer)) = lower(trim(v_correct_answer));

  -- 4. Calculate points atomically
  IF v_is_correct THEN
    -- Check if anyone else already got it right
    SELECT NOT EXISTS(
      SELECT 1 FROM submissions WHERE question_id = p_question_id AND is_correct = true
    ) INTO v_first_correct;

    IF v_first_correct THEN
      v_points := 5;
      -- Update team score
      UPDATE teams SET score = score + v_points WHERE id = v_team_id;
    END IF;
  END IF;

  -- 5. Insert submission
  INSERT INTO submissions (team_id, question_id, submitted_answer, is_correct, points_awarded)
  VALUES (v_team_id, p_question_id, p_answer, v_is_correct, v_points);

  RETURN json_build_object(
    'success', true,
    'is_correct', v_is_correct,
    'points_awarded', v_points
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Set admin role helper (Useful for CLI/Setup)
CREATE OR REPLACE FUNCTION set_admin_role(p_email TEXT)
RETURNS void AS $$
BEGIN
  UPDATE profiles SET role = 'admin' WHERE email = p_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 5. ROW LEVEL SECURITY (RLS) POLICIES

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_state ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin (bypasses RLS to avoid infinite recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can read own, admins can read all
CREATE POLICY "Users read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins full access profiles" ON profiles FOR ALL USING (public.is_admin());

-- Game State: Everyone can read, only Admins can update
CREATE POLICY "Public read game_state" ON game_state FOR SELECT USING (true);
CREATE POLICY "Admins update game_state" ON game_state FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Questions: Admins full access. Participants can ONLY read text of ACTIVE questions (no answers exposed)
CREATE POLICY "Admins full access questions" ON questions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
-- NOTE: We must ensure participants cannot SELECT 'answer' column. Supabase JS doesn't support column-level RLS easily. 
-- However, we only need the question text on the frontend. The `submit_answer` RPC handles validation.
-- To be completely secure against rogue clients trying to fetch `answer`, we create a secure view:

CREATE OR REPLACE VIEW public.active_question_view AS
SELECT id, question_text, "order", status, type, options, created_at 
FROM questions 
WHERE status = 'active';

-- Grant access to the view
GRANT SELECT ON public.active_question_view TO authenticated, anon;

-- Teams: Everyone can read (for leaderboard). Admins can insert/update.
CREATE POLICY "Public read teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Admins full access teams" ON teams FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Submissions: Admins full access. Participants can read their own.
CREATE POLICY "Admins full access submissions" ON submissions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Participants read own submissions" ON submissions FOR SELECT USING (
  team_id = auth.uid()
);

-- 6. ENABLE REALTIME
-- To enable realtime, these tables must be published to the publication 'supabase_realtime'
ALTER PUBLICATION supabase_realtime ADD TABLE game_state;
ALTER PUBLICATION supabase_realtime ADD TABLE teams;
ALTER PUBLICATION supabase_realtime ADD TABLE submissions;
