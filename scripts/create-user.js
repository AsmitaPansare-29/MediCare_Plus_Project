// Usage: USER_PASSWORD='...' node scripts/create-user.js <admin|doctor|patient> <email> [Doctor_ID|Patient_ID]
const db = require("../db");
const { hash } = require("../auth");
const [role, email, ref = null] = process.argv.slice(2);
const pw = process.env.USER_PASSWORD || "";
if (!["admin", "doctor", "patient"].includes(role) || !email || pw.length < 12 || (role !== "admin" && !ref)) {
  console.error("Need role, email, record ID (non-admin) and USER_PASSWORD of 12+ characters"); process.exit(1);
}
const done = e => { if (e) { console.error(e.message); process.exit(1); } };
db.query("CREATE TABLE IF NOT EXISTS App_User (Email VARCHAR(100) PRIMARY KEY, Password_Hash VARCHAR(200) NOT NULL, Role VARCHAR(10) NOT NULL, Ref_ID VARCHAR(20))", e => {
  done(e);
  db.query("REPLACE INTO App_User VALUES (?,?,?,?)", [email, hash(pw), role, ref], e => { done(e); console.log("Account saved"); db.end(); });
});
