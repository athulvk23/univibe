export const DEPARTMENTS = [
  "Computer Science & Engineering", "Electronics & Communication", "Electrical & Electronics", "Mechanical Engineering",
  "Civil Engineering", "Biotechnology", "Information Technology", "Aerospace Engineering", "Data Science",
  "Management Studies", "Architecture", "Physics", "Chemistry", "Mathematics", "Commerce", "Law", "Other",
] as const;
export const DEGREES = ["B.Tech", "M.Tech", "B.Sc", "M.Sc", "BBA", "MBA", "B.Com", "B.Arch", "BA LLB", "MCA", "BCA", "PhD", "Other"] as const;
export const INTERESTS = [
  "Coding", "AI/ML", "Web Dev", "Robotics", "Startups", "Design", "Photography", "Music", "Dance", "Cricket", "Football",
  "Badminton", "Chess", "Gaming", "Reading", "Writing", "Debate", "Movies", "Travel", "Fitness", "Volunteering",
  "Competitive Programming", "Open Source", "Finance", "Anime", "Art", "Cooking", "Quizzing",
] as const;
export const CATEGORIES: Record<string, string> = {
  academics: "Academics", subjects: "Subjects", exams: "Exams", electives: "Electives",
  semester_planning: "Semester planning", internships: "Internships", placements: "Placements", campus_life: "Campus life",
};
export const GUIDANCE_SECTIONS: Record<string, string> = {
  course: "Course guidance", semester: "Semester planning", subjects: "Subject guidance", electives: "Elective information",
  exams: "Exam preparation", internships: "Internship guidance", placements: "Placement preparation",
  resources: "Study resources", clubs: "Clubs & activities", faq: "FAQ",
};
export const REPORT_REASONS = ["Harassment or bullying", "Spam or scam", "Inappropriate content", "Fake profile", "Romantic/dating solicitation", "Other"];
export function allowedDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS || "srmist.edu.in").split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
}
