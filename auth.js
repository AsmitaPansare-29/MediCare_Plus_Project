const crypto = require("crypto");
const db = require("./db");
const sessions = new Map(), attempts = new Map();
const TTL = 30 * 60 * 1000;
const q = (s, p) => new Promise((ok, no) => db.query(s, p, (e, r) => (e ? no(e) : ok(r))));
const hash = (pw, salt = crypto.randomBytes(16).toString("hex")) => salt + ":" + crypto.scryptSync(pw, salt, 64).toString("hex");
const verify = (pw, h) => crypto.timingSafeEqual(Buffer.from(hash(pw, h.split(":")[0])), Buffer.from(h));
const DUMMY = hash("dummy-password");
const token = req => /(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie || "")?.[1];
const cookie = (v, age) => `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
const deny = (res, code = 403, error = "Access denied") => res.status(code).json({ error });

function validInput(body) {
  return Object.entries(body || {}).every(([k, v]) =>
    v === null || typeof v === "number" ||
    (typeof v === "string" && v.length <= 2000 && !/<[a-z\/!]/i.test(v) &&
      (!k.endsWith("_ID") || /^[\w-]{1,30}$/.test(v))));
}

async function login(req, res) {
  const { email, password, role } = req.body;
  if (typeof email !== "string" || typeof password !== "string") return deny(res, 400, "Email and password are required");
  const now = Date.now(), a = attempts.get(req.ip);
  const t = a && a.until > now ? a : { n: 0, until: now + 15 * 60 * 1000 };
  if (++t.n > 10) return deny(res, 429, "Too many attempts. Try again later.");
  attempts.set(req.ip, t);
  const [u] = await q("SELECT * FROM App_User WHERE Email=? AND Role=?", [email, role]);
  if (!verify(password, u ? u.Password_Hash : DUMMY) || !u) return deny(res, 401, "Invalid email or password");
  let label = "Admin";
  if (u.Role === "doctor") label = (await q("SELECT Name FROM Doctor WHERE Doctor_ID=?", [u.Ref_ID]))[0]?.Name;
  if (u.Role === "patient") label = (await q("SELECT CONCAT(First_Name,' ',Last_Name) AS n FROM Patient WHERE Patient_ID=?", [u.Ref_ID]))[0]?.n;
  if (!label) return deny(res, 401, "Account is not linked to a record");
  const sid = crypto.randomBytes(32).toString("hex");
  sessions.set(sid, { role: u.Role, ref: u.Ref_ID, expires: now + TTL });
  res.setHeader("Set-Cookie", cookie(sid, TTL / 1000));
  res.json({ role: u.Role, ref: u.Ref_ID, label });
}

// Deny by default: admins may do everything, others only what is listed here.
async function guard(req, res, next) {
  const { method: m, path: p, body } = req;
  if (m !== "GET" && !validInput(body)) return deny(res, 400, "Invalid input");
  if (m === "POST" && p === "/auth/login") return login(req, res);
  const sid = token(req), s = sessions.get(sid);
  if (m === "POST" && p === "/auth/logout") {
    sessions.delete(sid);
    res.setHeader("Set-Cookie", cookie("", 0));
    return res.json({ ok: true });
  }
  if (!s || s.expires < Date.now()) { sessions.delete(sid); return deny(res, 401, "Please sign in"); }
  s.expires = Date.now() + TTL;
  res.setHeader("Set-Cookie", cookie(sid, TTL / 1000));
  req.user = s;
  if (s.role === "admin") return next();
  if (m === "GET" && (p === "/doctors" || p === `/doctors/${s.ref}`)) return next();
  if (s.role === "patient") {
    const own = [`/patients/${s.ref}`, `/patients/${s.ref}/full`, ...["appointments", "prescriptions", "reports", "recommendations"].map(x => `/${x}/patient/${s.ref}`)];
    if (m === "GET" && (own.includes(p) || /^\/doctors\/[\w-]+$/.test(p))) return next();
    if (m === "GET" && (p === "/patients" || p === "/appointments")) return res.json([]);
    if (m === "POST" && p === "/appointments") {
      Object.assign(body, { Patient_ID: s.ref, Status: "Scheduled", Consult_Notes: "", Fees: null });
      return next();
    }
  }
  if (s.role === "doctor" && m === "GET" && p === `/appointments/doctor/${s.ref}`) return next();
  const id = /^\/appointments\/([\w-]+)$/.exec(p)?.[1];
  if (m === "PUT" && id) {
    const [a] = await q("SELECT * FROM Appointment WHERE Appointment_ID=?", [id]);
    if (!a || a[s.role === "doctor" ? "Doctor_ID" : "Patient_ID"] !== s.ref) return deny(res);
    if (["Completed", "Cancelled"].includes(a.Status)) return deny(res, 409, "This appointment is closed");
    if (s.role === "doctor") {
      if (!["Scheduled", "Pending", "Completed", "Cancelled"].includes(body.Status)) return deny(res, 400, "Invalid status");
      req.body = { ...a, Status: body.Status, Consult_Notes: body.Consult_Notes };
    } else {
      req.body = { ...body, Consult_Notes: a.Consult_Notes, Status: body.Status === "Cancelled" ? "Cancelled" : "Scheduled" };
    }
    return next();
  }
  deny(res);
}
module.exports = { hash, guard: (req, res, next) => guard(req, res, next).catch(e => { console.error(e); deny(res, 500, "Server error"); }) };
