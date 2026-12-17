// Removes ALL demo data (is_demo = 1 records and demo users). Real user data is untouched.
import { openDb } from "../db/migrate.mjs";
const db = openDb();
db.exec("BEGIN");
db.exec(`DELETE FROM announcements WHERE created_by IN (SELECT id FROM users WHERE is_demo = 1);
  DELETE FROM events WHERE is_demo = 1; DELETE FROM resources WHERE is_demo = 1; DELETE FROM questions WHERE is_demo = 1;
  DELETE FROM users WHERE is_demo = 1;`);
db.exec("COMMIT");
console.log("Demo data removed.");
