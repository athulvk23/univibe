// Removes ALL demo data (is_demo = 1 records and demo users). Real user data is untouched.
import { run, tx, end } from "./pg.mjs";
await tx(async () => {
  await run("DELETE FROM announcements WHERE created_by IN (SELECT id FROM users WHERE is_demo = 1)");
  for (const t of ["events", "resources", "questions"]) await run(`DELETE FROM ${t} WHERE is_demo = 1`);
  await run("DELETE FROM users WHERE is_demo = 1");
});
await end();
console.log("Demo data removed.");
