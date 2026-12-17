-- UniVibe schema for Supabase Postgres.
-- User ids use COLLATE "C" so ordering matches the app's JS string comparison (connections/conversations store user_a < user_b).
CREATE TABLE users (
  id text COLLATE "C" PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  email_verified_at timestamptz,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','removed')),
  is_demo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_users_email ON users (lower(email));

CREATE TABLE profiles (
  user_id text COLLATE "C" PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  age integer NOT NULL CHECK (age BETWEEN 17 AND 99),
  department text NOT NULL,
  degree text NOT NULL,
  academic_year integer NOT NULL CHECK (academic_year BETWEEN 1 AND 6),
  campus text NOT NULL DEFAULT 'Kattankulathur',
  bio text NOT NULL DEFAULT '',
  interests text NOT NULL DEFAULT '[]',
  skills text NOT NULL DEFAULT '[]',
  avatar_path text,
  visibility text NOT NULL DEFAULT 'verified' CHECK (visibility IN ('verified','connections')),
  show_in_discover integer NOT NULL DEFAULT 1,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_dept ON profiles(department);
CREATE INDEX idx_profiles_verif ON profiles(verification_status);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE auth_tokens (
  id text PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('verify_email','reset_password')),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE INDEX idx_auth_tokens_user ON auth_tokens(user_id);

CREATE TABLE dev_mailbox (
  id bigserial PRIMARY KEY,
  to_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_mailbox_to ON dev_mailbox(lower(to_email));

-- Uploaded photos and ID documents (max 3 MB each), served only through authorised routes.
CREATE TABLE files (
  path text PRIMARY KEY,
  mime text NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Rate limiting shared by every server instance.
CREATE TABLE rate_events (
  key text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_rate_events ON rate_events(key, at);

CREATE TABLE student_verifications (
  id bigserial PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('email','id_card')),
  document_path text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewer_id text COLLATE "C" REFERENCES users(id) ON DELETE SET NULL,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX idx_verif_status ON student_verifications(status);
CREATE INDEX idx_verif_user ON student_verifications(user_id);
CREATE INDEX idx_verif_reviewer ON student_verifications(reviewer_id);

CREATE TABLE connection_requests (
  id bigserial PRIMARY KEY,
  sender_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CHECK (sender_id <> receiver_id)
);
CREATE UNIQUE INDEX uq_conn_req_pending ON connection_requests(sender_id, receiver_id) WHERE status = 'pending';
CREATE INDEX idx_conn_req_receiver ON connection_requests(receiver_id, status);

CREATE TABLE swipe_passes (
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_id)
);
CREATE INDEX idx_swipe_target ON swipe_passes(target_id);

CREATE TABLE connections (
  user_a text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX idx_connections_b ON connections(user_b);

CREATE TABLE blocked_users (
  blocker_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE INDEX idx_blocked_blocked ON blocked_users(blocked_id);

CREATE TABLE reports (
  id bigserial PRIMARY KEY,
  reporter_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('user','message','question','answer')),
  target_id text NOT NULL,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  resolved_by text COLLATE "C" REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_reporter ON reports(reporter_id);
CREATE INDEX idx_reports_resolved_by ON reports(resolved_by);

CREATE TABLE mentorship_profiles (
  user_id text COLLATE "C" PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  headline text NOT NULL,
  areas text NOT NULL DEFAULT '[]',
  availability text NOT NULL DEFAULT '',
  max_mentees integer NOT NULL DEFAULT 3 CHECK (max_mentees BETWEEN 1 AND 20),
  is_active integer NOT NULL DEFAULT 1
);

CREATE TABLE mentorship_requests (
  id bigserial PRIMARY KEY,
  mentee_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mentor_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','ended','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CHECK (mentee_id <> mentor_id)
);
CREATE UNIQUE INDEX uq_mentor_req_open ON mentorship_requests(mentee_id, mentor_id) WHERE status IN ('pending','accepted');
CREATE INDEX idx_mentor_req_mentor ON mentorship_requests(mentor_id);

CREATE TABLE questions (
  id bigserial PRIMARY KEY,
  author_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('academics','subjects','exams','electives','semester_planning','internships','placements','campus_life')),
  title text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden')),
  is_demo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_questions_cat ON questions(category, created_at);
CREATE INDEX idx_questions_author ON questions(author_id);

CREATE TABLE answers (
  id bigserial PRIMARY KEY,
  question_id bigint NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  author_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_answers_q ON answers(question_id);
CREATE INDEX idx_answers_author ON answers(author_id);

CREATE TABLE comments (
  id bigserial PRIMARY KEY,
  answer_id bigint NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  author_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_answer ON comments(answer_id);
CREATE INDEX idx_comments_author ON comments(author_id);

CREATE TABLE helpful_votes (
  answer_id bigint NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (answer_id, user_id)
);
CREATE INDEX idx_helpful_user ON helpful_votes(user_id);

CREATE TABLE conversations (
  id bigserial PRIMARY KEY,
  user_a text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz,
  UNIQUE (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX idx_conversations_b ON conversations(user_b);

CREATE TABLE messages (
  id bigserial PRIMARY KEY,
  conversation_id bigint NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX idx_messages_conv ON messages(conversation_id, id);
CREATE INDEX idx_messages_sender ON messages(sender_id);

CREATE TABLE notifications (
  id bigserial PRIMARY KEY,
  user_id text COLLATE "C" NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user ON notifications(user_id, read_at);

CREATE TABLE events (
  id bigserial PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  location text NOT NULL,
  starts_at timestamptz NOT NULL,
  organizer text NOT NULL,
  is_demo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE resources (
  id bigserial PRIMARY KEY,
  section text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  url text,
  source_type text NOT NULL CHECK (source_type IN ('official','student')),
  author_id text COLLATE "C" REFERENCES users(id) ON DELETE SET NULL,
  is_demo integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_resources_author ON resources(author_id);

CREATE TABLE announcements (
  id bigserial PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL,
  created_by text COLLATE "C" REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_announcements_by ON announcements(created_by);

CREATE TABLE admin_audit_logs (
  id bigserial PRIMARY KEY,
  admin_id text COLLATE "C" REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target text NOT NULL,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_admin ON admin_audit_logs(admin_id);

-- Security: the app reaches Postgres only from its own server, as role univibe_app
-- (created separately with its own password). Every table has RLS on with a policy for
-- univibe_app only, and anon/authenticated have no grants, so Supabase's public
-- REST/GraphQL API can read or write nothing.
DO $$
DECLARE t text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'univibe_app') THEN
    CREATE ROLE univibe_app NOLOGIN NOINHERIT;
  END IF;
  GRANT USAGE ON SCHEMA public TO univibe_app;
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO univibe_app', t);
    EXECUTE format('CREATE POLICY app_server_only ON public.%I FOR ALL TO univibe_app USING (true) WITH CHECK (true)', t);
  END LOOP;
  EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated';
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO univibe_app;
END $$;
