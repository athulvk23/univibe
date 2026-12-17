// DEVELOPMENT-ONLY demo data. Every record is flagged is_demo = 1 (or belongs to a demo user)
// and uses @demo.univibe.local emails. Safe to re-run: fixed IDs + ON CONFLICT DO NOTHING.
// Run against the DEV database only: npm run db:seed (reads .env.local).
// Remove everything with: npm run db:unseed
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { get, run, tx, end } from "./pg.mjs";

const PROD_REF = "uipqxwctktvdxmgofsin"; // Supabase project "univibe" (production)
if (process.env.NODE_ENV === "production" || process.env.UNIVIBE_ENV === "production" || process.env.DATABASE_URL?.includes(PROD_REF)) { console.error("Refusing to seed demo data in production."); process.exit(1); }
const pw = bcrypt.hashSync("Demo@1234", 10);
// Admin password is random (never committed); saved to data/admin-credentials.txt, which is git-ignored.
fs.mkdirSync("data", { recursive: true });
const credFile = path.join("data", "admin-credentials.txt");
const saved = fs.existsSync(credFile) ? fs.readFileSync(credFile, "utf8").split(/\r?\n/)[1]?.trim() : "";
const adminPlain = process.env.ADMIN_PASSWORD || saved || crypto.randomBytes(9).toString("base64url") + "9a";
const adminPw = bcrypt.hashSync(adminPlain, 10);

const S = [ // name, dept, degree, year, age, interests, skills, bio
  ["Aarav Sharma", "Computer Science & Engineering", "B.Tech", 2, 19, ["Coding", "AI/ML", "Cricket", "Music"], ["Python", "React"], "2nd-year CSE. Building small ML projects and always up for a cricket match at the ground."],
  ["Diya Iyer", "Computer Science & Engineering", "B.Tech", 4, 21, ["Competitive Programming", "Chess", "Reading"], ["C++", "DSA"], "Final year, placed. Happy to help juniors with DSA and interview prep."],
  ["Rohan Nair", "Electronics & Communication", "B.Tech", 3, 20, ["Robotics", "Photography", "Football"], ["Embedded C", "Arduino"], "Robotics team member. I take way too many sunset photos."],
  ["Ananya Reddy", "Biotechnology", "B.Tech", 2, 19, ["Reading", "Volunteering", "Dance"], ["Lab techniques"], "Biotech sophomore who loves classical dance and NGO weekends."],
  ["Karthik Subramanian", "Mechanical Engineering", "B.Tech", 4, 22, ["Startups", "Fitness", "Travel"], ["SolidWorks", "Ansys"], "Mech final year, co-founding a small EV project. Ask me about internships in core."],
  ["Meera Krishnan", "Data Science", "B.Tech", 3, 20, ["AI/ML", "Writing", "Quizzing"], ["Pandas", "SQL", "Tableau"], "Data nerd and quizzer. Write a tech blog on weekends."],
  ["Arjun Menon", "Information Technology", "B.Tech", 1, 18, ["Gaming", "Web Dev", "Anime"], ["HTML/CSS"], "Fresher! Looking for people to build side projects with."],
  ["Priya Venkatesh", "Electrical & Electronics", "B.Tech", 3, 21, ["Debate", "Finance", "Reading"], ["MATLAB"], "EEE + debating society. Interested in power systems and fintech."],
  ["Sneha Pillai", "Architecture", "B.Arch", 4, 21, ["Design", "Art", "Photography"], ["AutoCAD", "SketchUp", "Figma"], "Architecture student obsessed with sustainable design and sketching."],
  ["Vikram Rao", "Computer Science & Engineering", "M.Tech", 5, 23, ["Open Source", "AI/ML", "Chess"], ["PyTorch", "Linux"], "M.Tech CSE researching NLP. Open-source contributor."],
  ["Ishita Gupta", "Management Studies", "BBA", 2, 19, ["Startups", "Finance", "Movies"], ["Excel", "Public speaking"], "BBA, E-Cell volunteer. Movie buff."],
  ["Aditya Kulkarni", "Aerospace Engineering", "B.Tech", 3, 20, ["Robotics", "Travel", "Badminton"], ["CATIA", "Python"], "Aero student into drones. Badminton most evenings."],
  ["Lakshmi Narayanan", "Civil Engineering", "B.Tech", 2, 19, ["Volunteering", "Cooking", "Reading"], ["AutoCAD"], "Civil sophomore, loves cooking for friends."],
  ["Nikhil Joshi", "Computer Science & Engineering", "B.Tech", 3, 20, ["Web Dev", "Startups", "Football"], ["Next.js", "Node.js"], "Full-stack dev, interned at a startup last summer."],
  ["Kavya Ramesh", "Physics", "M.Sc", 5, 22, ["Reading", "Writing", "Music"], ["LaTeX", "Python"], "Physics M.Sc. Plays veena, writes poetry."],
  ["Siddharth Bose", "Electronics & Communication", "B.Tech", 4, 21, ["Music", "Photography", "Travel"], ["VLSI", "Verilog"], "ECE final year, VLSI enthusiast and guitarist."],
  ["Pooja Hegde", "Commerce", "B.Com", 1, 18, ["Dance", "Movies", "Art"], [], "First year B.Com, new to Chennai. Say hi!"],
  ["Rahul Verma", "Information Technology", "B.Tech", 4, 22, ["Competitive Programming", "Gaming", "Cricket"], ["Java", "Spring"], "IT final year. Codeforces expert, gamer."],
  ["Tanvi Shah", "Data Science", "B.Tech", 2, 19, ["AI/ML", "Design", "Volunteering"], ["Python", "Figma"], "Into human-centred AI and UI design."],
  ["Harish Kumar", "Mechanical Engineering", "B.Tech", 2, 20, ["Fitness", "Cricket", "Movies"], ["Fusion 360"], "Mech sophomore, gym regular, cricket fan."],
  ["Nandini Das", "Law", "BA LLB", 3, 20, ["Debate", "Writing", "Reading"], ["Legal research"], "Law student. Moot courts and mystery novels."],
  ["Varun Prakash", "Computer Science & Engineering", "B.Tech", 1, 17, ["Coding", "Chess", "Quizzing"], ["Python"], "17, first year CSE. Chess and quizzing."],
  ["Shreya Mukherjee", "Chemistry", "M.Sc", 5, 22, ["Reading", "Art", "Travel"], ["Spectroscopy"], "Chemistry M.Sc, painter, travel planner."],
  ["Gautam Pillai", "Biotechnology", "B.Tech", 4, 22, ["Startups", "Fitness", "Writing"], ["Bioinformatics"], "Biotech + bioinformatics. Building a healthtech idea."],
  ["Riya Thomas", "Computer Science & Engineering", "B.Tech", 2, 19, ["Web Dev", "Music", "Dance"], ["JavaScript"], "Sophomore, front-end dev, dancer."],
  ["Manoj Srinivasan", "Electrical & Electronics", "B.Tech", 1, 18, ["Robotics", "Gaming", "Football"], [], "Fresher, waiting for my ID verification!"],
];
const id = (i) => `demo-${String(i + 1).padStart(2, "0")}`;
const email = (n) => n.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".") + "@demo.univibe.local";

await tx(async () => {
  await run("INSERT INTO users (id, email, password_hash, email_verified_at, role, is_demo) VALUES ('demo-admin','admin@demo.univibe.local',?,now(),'admin',1) ON CONFLICT DO NOTHING", adminPw);
  await run("UPDATE users SET password_hash = ? WHERE id = 'demo-admin'", adminPw); // keeps DB and saved file in step
  fs.writeFileSync(credFile, 'admin@demo.univibe.local\n' + adminPlain + '\n');
  await run("INSERT INTO profiles (user_id, full_name, age, department, degree, academic_year, bio, show_in_discover, verification_status) VALUES ('demo-admin','Uni-Verse Admin (demo)',25,'Other','Other',6,'Demo administrator account.',0,'verified') ON CONFLICT DO NOTHING");
  for (const [i, [name, dept, deg, yr, age, ints, skills, bio]] of S.entries()) {
    const pending = i === S.length - 1;
    await run("INSERT INTO users (id, email, password_hash, email_verified_at, is_demo, created_at) VALUES (?,?,?,now(),1,now() + ?::interval) ON CONFLICT DO NOTHING", id(i), email(name), pw, `-${30 - i} days`);
    await run(`INSERT INTO profiles (user_id, full_name, age, department, degree, academic_year, bio, interests, skills, visibility, verification_status)
         VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`, id(i), name, age, dept, deg, yr, bio, JSON.stringify(ints), JSON.stringify(skills), i === 14 ? "connections" : "verified", pending ? "pending" : "verified");
    if (pending) { if (!(await get("SELECT 1 FROM student_verifications WHERE user_id = ?", id(i)))) await run("INSERT INTO student_verifications (user_id, method, document_path) VALUES (?, 'id_card', NULL)", id(i)); }
    else if (!(await get("SELECT 1 FROM student_verifications WHERE user_id = ?", id(i)))) await run("INSERT INTO student_verifications (user_id, method, status, reviewed_at) VALUES (?, 'email', 'approved', now())", id(i));
  }

  const mentors = [[1, "Placed final-year CSE · DSA, interviews & resume reviews", ["DSA", "Placements", "Resume"], "Weekday evenings", 4],
    [4, "Core mechanical internships & student startups", ["Internships", "Startups", "Core jobs"], "Weekends", 3],
    [9, "M.Tech researcher · NLP, research papers, higher studies", ["Research", "Higher studies", "AI/ML"], "Fridays", 2],
    [5, "Data science projects, Kaggle and analytics internships", ["Data Science", "Internships", "Projects"], "Flexible", 3],
    [13, "Full-stack development and startup internships", ["Web Dev", "Internships"], "Sunday mornings", 3],
    [15, "VLSI careers and ECE electives", ["Electives", "VLSI", "Core jobs"], "Weekday evenings", 2],
    [17, "Competitive programming from zero to expert", ["Competitive Programming", "DSA"], "Daily, short chats", 5]];
  for (const [i, h, a, av, max] of mentors) await run("INSERT INTO mentorship_profiles (user_id, headline, areas, availability, max_mentees) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING", id(i), h, JSON.stringify(a), av, max);

  if (!(await get("SELECT 1 FROM questions WHERE is_demo = 1"))) {
    const Q = [
      [2, "electives", "Is the Machine Learning elective worth it in 5th sem if I've already done online courses?", "I've done Andrew Ng's course. Will the elective repeat the same things or go deeper? Also how heavy is the project component?"],
      [6, "academics", "How do I balance clubs and CGPA in first year?", "I joined three clubs and feel behind on Calculus. How did you all manage first year?"],
      [0, "internships", "When should 2nd-year CSE students start applying for summer internships?", "Is December too late? Should I focus on startups or big companies for my first internship?"],
      [3, "campus_life", "Best quiet places to study on campus during exams?", "The library gets packed during CATs. Where do you go?"],
      [11, "placements", "Do core companies visit for Aerospace placements?", "Wondering whether I should also prepare for software roles as a backup."],
      [18, "subjects", "Tips for Probability & Statistics — struggling with distributions", "The jump from basic probability to distributions lost me. Any resources or approaches that worked?"],
      [21, "exams", "How are CAT exams different from end-semester exams?", "First year here. What should I expect and how much do CATs count?"],
      [12, "semester_planning", "Can I take an open elective from another department?", "I'm in Civil but interested in a CSE open elective. How did the registration work for you?"],
      [16, "campus_life", "Which clubs are good for someone who loves dance but is a beginner?", "Are there beginner-friendly dance clubs or do they audition?"],
      [24, "internships", "Is it okay to do an unpaid internship in 2nd year?", "Got an offer from a small startup, unpaid but remote. Worth it for experience?"],
      [7, "academics", "How important are minor projects for EEE students?", "Do they matter for placements or higher studies?"],
      [19, "placements", "What did your placement prep timeline look like?", "Starting 3rd year soon, want a realistic plan."],
    ];
    const qIds = [];
    for (const [k, [a, c, t, b]] of Q.entries()) { const ago = `-${(12 - k) * 9} hours`; qIds.push((await get("INSERT INTO questions (author_id, category, title, body, is_demo, created_at, updated_at) VALUES (?,?,?,?,1,now() + ?::interval,now() + ?::interval) RETURNING id", id(a), c, t, b, ago, ago)).id); }
    const A = [
      [0, 9, "It goes deeper into the math and you implement algorithms from scratch — good if you want research. My experience; check the current syllabus with the department."],
      [0, 5, "The project is the best part. Pick a real dataset early."],
      [1, 1, "Pick one club to go deep in, attend others casually. Block 1 hour daily for the toughest subject — it compounds."],
      [1, 10, "Same boat last year! Using a weekly planner helped a lot."],
      [2, 13, "Start in October–November. For a first internship, startups give you more ownership; build 2 solid projects first."],
      [2, 1, "December isn't too late, but have your resume ready. Off-campus applications open all year."],
      [3, 8, "The upper floors of the library early morning, and empty classrooms in the evening."],
      [4, 4, "In my experience, a few core companies come but there are fewer seats — preparing aptitude + basic coding as a backup is smart."],
      [5, 5, "Visualise each distribution with simulations in Python — it made it click for me. Khan Academy for basics."],
      [6, 17, "CATs are shorter internal tests during the semester; they feed into internal marks. Check your course plan for the exact weightage."],
      [7, 13, "It depends on department approvals each semester — ask your faculty advisor early, seats fill fast."],
      [9, 4, "If you learn real skills and get a recommendation, yes. Set clear goals and a fixed duration."],
      [9, 23, "Make sure they give you a certificate and real tasks, not just errands."],
      [11, 1, "3rd year: DSA daily + 1 big project. Summer: internship. 4th year start: mock interviews + revise CS fundamentals."],
    ];
    const aIds = [];
    for (const [q, a, b] of A) aIds.push((await get("INSERT INTO answers (question_id, author_id, body) VALUES (?,?,?) RETURNING id", qIds[q], id(a), b)).id);
    await run("INSERT INTO comments (answer_id, author_id, body) VALUES (?,?,?)", aIds[0], id(2), "Thanks, that helps a lot!");
    await run("INSERT INTO comments (answer_id, author_id, body) VALUES (?,?,?)", aIds[4], id(0), "Any project ideas you'd recommend?");
    await run("INSERT INTO comments (answer_id, author_id, body) VALUES (?,?,?)", aIds[4], id(13), "Something you'd use yourself — a campus tool is a great start.");
    for (const [a, u] of [[0, 0], [0, 2], [2, 6], [4, 0], [4, 24], [9, 21], [13, 19], [13, 0]]) await run("INSERT INTO helpful_votes (answer_id, user_id) VALUES (?,?) ON CONFLICT DO NOTHING", aIds[a], id(u));
  }

  // Aarav (demo-01) is the main demo account: connections, requests, a chat, mentorship.
  const conn = async (a, b) => { const [x, y] = [id(a), id(b)].sort(); await run("INSERT INTO connections (user_a, user_b) VALUES (?,?) ON CONFLICT DO NOTHING", x, y); await run("INSERT INTO conversations (user_a, user_b) VALUES (?,?) ON CONFLICT DO NOTHING", x, y); return [x, y]; };
  for (const b of [5, 13, 24]) await conn(0, b);
  await conn(2, 17); await conn(3, 12);
  for (const s of [6, 18]) if (!(await get("SELECT 1 FROM connection_requests WHERE sender_id = ? AND receiver_id = ?", id(s), id(0))))
    await run("INSERT INTO connection_requests (sender_id, receiver_id) VALUES (?,?)", id(s), id(0));
  const [x, y] = await conn(0, 13);
  const conv = (await get("SELECT id FROM conversations WHERE user_a = ? AND user_b = ?", x, y)).id;
  if (!(await get("SELECT 1 FROM messages WHERE conversation_id = ?", conv))) {
    const msgs = [[13, "Hey Aarav! Saw you're into ML — are you going to the hackathon prep meetup?", "-50 minutes"], [0, "Hi Nikhil! Yes, planning to. Looking for a team actually 😅", "-45 minutes"],
      [13, "Perfect, we need someone for the ML part. Let's chat after class?", "-40 minutes"], [0, "Sounds good, see you near the food court at 5!", "-38 minutes"], [13, "👍 also check the Ask a Senior thread on internships, Diya's answer is gold", "-5 minutes"]];
    for (const [s, b, t] of msgs) await run("INSERT INTO messages (conversation_id, sender_id, body, created_at, read_at) VALUES (?,?,?,now() + ?::interval,?)", conv, id(s), b, t, t === "-5 minutes" ? null : "2026-01-01");
    await run("UPDATE conversations SET last_message_at = now() - interval '5 minutes' WHERE id = ?", conv);
  }
  if (!(await get("SELECT 1 FROM mentorship_requests WHERE mentee_id = ?", id(0))))
    await run("INSERT INTO mentorship_requests (mentee_id, mentor_id, goal, status, responded_at) VALUES (?,?,?, 'accepted', now())", id(0), id(1), "Get interview-ready for a summer SDE internship by March.");
  if (!(await get("SELECT 1 FROM mentorship_requests WHERE mentee_id = ?", id(6))))
    await run("INSERT INTO mentorship_requests (mentee_id, mentor_id, goal) VALUES (?,?,?)", id(6), id(13), "Learn full-stack basics and build my first project this semester.");

  if (!(await get("SELECT 1 FROM events WHERE is_demo = 1"))) {
    const E = [["Hackathon prep meetup (student-organised)", "Form teams and brainstorm ideas before upcoming hackathons.", "Tech Park, Room 401", 3, "Coding Club (demo)"],
      ["Beginner dance workshop", "No experience needed — just show up!", "Student Activity Centre", 5, "Dance Club (demo)"],
      ["Resume review evening", "Seniors review resumes one-on-one.", "Library seminar hall", 7, "Placement Prep Circle (demo)"],
      ["Photography walk around campus", "Golden-hour photo walk. Phone cameras welcome.", "Main gate", 9, "Photography Club (demo)"],
      ["Chess blitz tournament", "Casual 5-minute blitz rounds.", "Hostel common room", 12, "Chess Club (demo)"],
      ["Intro to open source", "Make your first pull request with mentors.", "Online", 15, "Open Source Society (demo)"]];
    for (const [t, d, l, days, o] of E) await run("INSERT INTO events (title, description, location, starts_at, organizer, is_demo) VALUES (?,?,?,now() + ?::interval + interval '17 hours',?,1)", t, d, l, `+${days} days`, o);
  }
  if (!(await get("SELECT 1 FROM resources WHERE is_demo = 1"))) {
    const R = [["semester", "How I plan each semester in one evening", "List every course, note internal assessment dates from the course plan, and block weekly study slots before the semester gets busy.", 1],
      ["placements", "A realistic DSA roadmap for placements", "Arrays → strings → hashing → two pointers → recursion → trees → graphs → DP. Two problems a day beats ten on Sunday.", 1],
      ["internships", "Cold emailing startups for internships", "Short email, one line on why them, link to one strong project. Follow up once after a week.", 13],
      ["exams", "Preparing for internal tests without burning out", "Revise lecture notes the same week; use past question patterns from seniors as practice, not as predictions.", 5],
      ["resources", "Free resources that helped me in first year", "NPTEL lectures for core subjects, Khan Academy for maths refreshers, and CS50 for programming basics.", 9],
      ["clubs", "How to pick clubs in first year", "Attend intro sessions for 3–4 clubs, then commit to one technical and one non-technical.", 3],
      ["electives", "Choosing electives: questions to ask seniors", "Ask about workload, project type, and how it connects to your career goal — not just which is 'easy'.", 15],
      ["faq", "Where do I find my official academic calendar?", "Check the official SRMIST website and your department notices — student advice here can go out of date.", 1]];
    for (const [s, t, b, a] of R) await run("INSERT INTO resources (section, title, body, source_type, author_id, is_demo) VALUES (?,?,?, 'student', ?, 1)", s, t, b, id(a));
  }
  if (!(await get("SELECT 1 FROM announcements WHERE created_by = 'demo-admin'")))
    await run("INSERT INTO announcements (title, body, created_by) VALUES (?,?, 'demo-admin')", "Welcome to Uni-Verse (demo data)", "This is sample content for local development. Swipe in Discover to find your people!");
  if (!(await get("SELECT 1 FROM notifications WHERE user_id = ?", id(0)))) {
    const N = [["connection_request", "Arjun Menon wants to connect", "", "/connections?tab=incoming"], ["connection_request", "Tanvi Shah wants to connect", "", "/connections?tab=incoming"],
      ["question_reply", "Nikhil Joshi answered your question", "When should 2nd-year CSE students start applying…", "/ask"], ["message", "New message from Nikhil Joshi", "👍 also check the Ask a Senior thread…", `/messages/${conv}`]];
    for (const [t, ti, b, l] of N) await run("INSERT INTO notifications (user_id, type, title, body, link) VALUES (?,?,?,?,?)", id(0), t, ti, b, l);
  }
  if (!(await get("SELECT 1 FROM reports"))) await run("INSERT INTO reports (reporter_id, target_type, target_id, reason, details) VALUES (?, 'user', ?, 'Spam or scam', 'Demo report: kept sending assignment-help ads.')", id(3), id(19));
});
await end();
console.log(`Seeded demo data: ${S.length} students + 1 admin.\n  Student login: aarav.sharma@demo.univibe.local / Demo@1234\n  Admin login:   admin@demo.univibe.local / password in data/admin-credentials.txt`);
