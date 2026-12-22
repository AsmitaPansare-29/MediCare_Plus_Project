const express = require("express");
const { guard } = require("./auth");
const fail = (res, e) => { console.error(e); res.status(500).json({ error: "Request failed" }); };
const bodyParser = require("body-parser");
const path = require("path");
const db = require("./db");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer" });
  if (req.path.startsWith("/api")) res.set("Cache-Control", "no-store");
  next();
});
app.use(bodyParser.json({ limit: "50kb" }));
app.use("/api", guard);
app.use(express.static(path.join(__dirname, "public")));

// ─── PATIENTS ────────────────────────────────────────────────────────────────

// GET all patients
app.get("/api/patients", (req, res) => {
  const sql = `SELECT p.*, TIMESTAMPDIFF(YEAR, p.DOB, CURDATE()) AS Age,
               GROUP_CONCAT(pa.Allergy SEPARATOR ', ') AS Allergies
               FROM Patient p LEFT JOIN Patient_Allergies pa ON p.Patient_ID = pa.Patient_ID
               GROUP BY p.Patient_ID ORDER BY p.First_Name`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

// GET single patient
app.get("/api/patients/:id", (req, res) => {
  const sql = `SELECT p.*, TIMESTAMPDIFF(YEAR, p.DOB, CURDATE()) AS Age,
               GROUP_CONCAT(pa.Allergy SEPARATOR ', ') AS Allergies
               FROM Patient p LEFT JOIN Patient_Allergies pa ON p.Patient_ID = pa.Patient_ID
               WHERE p.Patient_ID = ? GROUP BY p.Patient_ID`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    if (results.length === 0) return res.status(404).json({ error: "Patient not found" });
    res.json(results[0]);
  });
});

// GET patient by email (for login)
app.get("/api/patients/email/:email", (req, res) => {
  const sql = `SELECT p.*, TIMESTAMPDIFF(YEAR, p.DOB, CURDATE()) AS Age,
               GROUP_CONCAT(pa.Allergy SEPARATOR ', ') AS Allergies
               FROM Patient p LEFT JOIN Patient_Allergies pa ON p.Patient_ID = pa.Patient_ID
               WHERE p.Email = ? GROUP BY p.Patient_ID`;
  db.query(sql, [req.params.email], (err, results) => {
    if (err) return fail(res, err);
    if (results.length === 0) return res.status(404).json({ error: "Patient not found" });
    res.json(results[0]);
  });
});

// POST create patient
app.post("/api/patients", (req, res) => {
  const { Patient_ID, First_Name, Last_Name, DOB, Gender, Phone_Number, Email, Blood_Group, Allergies } = req.body;

  const sql = `INSERT INTO Patient (Patient_ID, First_Name, Last_Name, DOB, Gender, Phone_Number, Email, Blood_Group)
               VALUES (?,?,?,?,?,?,?,?)`;

  db.query(sql, [Patient_ID, First_Name, Last_Name, DOB, Gender, Phone_Number, Email, Blood_Group], (err) => {
    if (err) return fail(res, err);

    // Insert allergies separately
    if (Allergies) {
      const list = Allergies.split(",");
      list.forEach(a => {
        db.query("INSERT INTO Patient_Allergies VALUES (?,?)", [Patient_ID, a.trim()]);
      });
    }

    res.json({ message: "Patient added successfully" });
  });
});
// PUT update patient
app.put("/api/patients/:id", (req, res) => {
  const { First_Name, Last_Name, DOB, Gender, Phone, Phone_Number, Email, Blood_Group, Allergies } = req.body;
  const phoneVal = Phone_Number || Phone;

  const sql = `UPDATE Patient 
               SET First_Name=?, Last_Name=?, DOB=?, Gender=?, Phone_Number=?, Email=?, Blood_Group=? 
               WHERE Patient_ID=?`;

  db.query(sql, [First_Name, Last_Name, DOB, Gender, phoneVal, Email, Blood_Group, req.params.id], (err) => {
    if (err) return fail(res, err);

    // Update allergies
    db.query("DELETE FROM Patient_Allergies WHERE Patient_ID=?", [req.params.id], () => {
      if (Allergies) {
        const list = Allergies.split(",");
        list.forEach(a => {
          db.query("INSERT INTO Patient_Allergies VALUES (?,?)", [req.params.id, a.trim()]);
        });
      }
    });

    res.json({ message: "Patient updated successfully" });
  });
});

// DELETE patient
app.delete("/api/patients/:id", (req, res) => {
  db.query("DELETE FROM Patient WHERE Patient_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Patient deleted successfully" });
  });
});

// ─── DOCTORS ─────────────────────────────────────────────────────────────────

app.get("/api/doctors", (req, res) => {
  const sql = `SELECT d.*, GROUP_CONCAT(dp.Phone_Number SEPARATOR ', ') AS Phone_Number 
               FROM Doctor d LEFT JOIN Doctor_Phone dp ON d.Doctor_ID = dp.Doctor_ID 
               GROUP BY d.Doctor_ID ORDER BY d.Name`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/doctors/:id", (req, res) => {
  const sql = `SELECT d.*, GROUP_CONCAT(dp.Phone_Number SEPARATOR ', ') AS Phone_Number 
               FROM Doctor d LEFT JOIN Doctor_Phone dp ON d.Doctor_ID = dp.Doctor_ID 
               WHERE d.Doctor_ID=? GROUP BY d.Doctor_ID`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    if (results.length === 0) return res.status(404).json({ error: "Doctor not found" });
    res.json(results[0]);
  });
});

app.post("/api/doctors", (req, res) => {
  const { Doctor_ID, Name, Specialization, Qualification, Department, Availability, Phone_Number } = req.body;

  const sql = `INSERT INTO Doctor (Doctor_ID, Name, Specialization, Qualification, Department, Availability)
               VALUES (?,?,?,?,?,?)`;

  db.query(sql, [Doctor_ID, Name, Specialization, Qualification, Department, Availability], (err) => {
    if (err) return fail(res, err);

    // Insert phones
    if (Phone_Number) {
      const phones = Phone_Number.split(",");
      phones.forEach(p => {
        db.query("INSERT INTO Doctor_Phone VALUES (?,?)", [Doctor_ID, p.trim()]);
      });
    }

    res.json({ message: "Doctor added successfully" });
  });
});

app.put("/api/doctors/:id", (req, res) => {
  const { Name, Specialization, Qualification, Department, Availability, Phone_Number } = req.body;

  const sql = `UPDATE Doctor 
               SET Name=?, Specialization=?, Qualification=?, Department=?, Availability=? 
               WHERE Doctor_ID=?`;

  db.query(sql, [Name, Specialization, Qualification, Department, Availability, req.params.id], (err) => {
    if (err) return fail(res, err);

    // Update phones
    db.query("DELETE FROM Doctor_Phone WHERE Doctor_ID=?", [req.params.id], () => {
      if (Phone_Number) {
        const phones = Phone_Number.split(",");
        phones.forEach(p => {
          db.query("INSERT INTO Doctor_Phone VALUES (?,?)", [req.params.id, p.trim()]);
        });
      }
    });

    res.json({ message: "Doctor updated successfully" });
  });
});

app.delete("/api/doctors/:id", (req, res) => {
  db.query("DELETE FROM Doctor WHERE Doctor_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Doctor deleted successfully" });
  });
});

// ─── APPOINTMENTS ─────────────────────────────────────────────────────────────

app.get("/api/appointments", (req, res) => {
  const sql = `
    SELECT a.*, 
      CONCAT(p.First_Name, ' ', p.Last_Name) AS Patient_Name,
      d.Name AS Doctor_Name, d.Specialization
    FROM Appointment a
    JOIN Patient p ON a.Patient_ID = p.Patient_ID
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    ORDER BY a.Date DESC, a.Time DESC`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/appointments/patient/:id", (req, res) => {
  const sql = `
    SELECT a.*, d.Name AS Doctor_Name, d.Specialization
    FROM Appointment a
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    WHERE a.Patient_ID = ?
    ORDER BY a.Date DESC`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/appointments/doctor/:id", (req, res) => {
  const sql = `
    SELECT a.*, CONCAT(p.First_Name, ' ', p.Last_Name) AS Patient_Name
    FROM Appointment a
    JOIN Patient p ON a.Patient_ID = p.Patient_ID
    WHERE a.Doctor_ID = ?
    ORDER BY a.Date DESC`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.post("/api/appointments", (req, res) => {
  const { Appointment_ID, Patient_ID, Doctor_ID, Date, Time, Status, Reason, Consult_Notes, Fees } = req.body;

  const sql = `INSERT INTO Appointment 
  (Appointment_ID, Patient_ID, Doctor_ID, Date, Time, Status, Reason, Consult_Notes, Fees) 
  VALUES (?,?,?,?,?,?,?,?,?)`;

  if (!Appointment_ID || !Patient_ID || !Doctor_ID || !Date || !Time) return res.status(400).json({ error: "Appointment ID, patient, doctor, date and time are required" });
  db.query("SELECT Appointment_ID FROM Appointment WHERE Doctor_ID=? AND Date=? AND Time=? AND Status <> 'Cancelled'", [Doctor_ID, Date, Time], (checkErr, conflicts) => {
    if (checkErr) return res.status(500).json({ error: "Could not verify doctor availability" });
    if (conflicts.length) return res.status(409).json({ error: "This doctor already has an appointment at the selected date and time" });
    db.query(sql, [Appointment_ID, Patient_ID, Doctor_ID, Date, Time, Status || 'Scheduled', Reason, Consult_Notes || '', Fees], (err) => {
      if (err) return res.status(500).json({ error: "Could not book appointment. Check the details and try again." });
      res.status(201).json({ message: "Appointment booked successfully" });
    });
  });
});

app.put("/api/appointments/:id", (req, res) => {
  const { Date, Time, Status, Reason, Consult_Notes, Doctor_ID } = req.body;
  if (!Date || !Time || !Doctor_ID || !Status) return res.status(400).json({ error: "Date, time, doctor and status are required" });
  db.query("SELECT Appointment_ID FROM Appointment WHERE Doctor_ID=? AND Date=? AND Time=? AND Appointment_ID<>? AND Status <> 'Cancelled'", [Doctor_ID, Date, Time, req.params.id], (checkErr, conflicts) => {
    if (checkErr) return res.status(500).json({ error: "Could not verify doctor availability" });
    if (conflicts.length && Status !== 'Cancelled') return res.status(409).json({ error: "This doctor already has an appointment at the selected date and time" });
    const sql = `UPDATE Appointment SET Date=?, Time=?, Status=?, Reason=?, Consult_Notes=?, Doctor_ID=? WHERE Appointment_ID=?`;
    db.query(sql, [Date, Time, Status, Reason || '', Consult_Notes || '', Doctor_ID, req.params.id], (err) => {
      if (err) return res.status(500).json({ error: "Could not update appointment" });
      res.json({ message: "Appointment updated successfully" });
    });
  });
});

app.delete("/api/appointments/:id", (req, res) => {
  db.query("DELETE FROM Appointment WHERE Appointment_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Appointment cancelled" });
  });
});

// ─── PRESCRIPTIONS ────────────────────────────────────────────────────────────

app.get("/api/prescriptions", (req, res) => {
  const sql = `
    SELECT pr.*, 
      CONCAT(p.First_Name,' ',p.Last_Name) AS Patient_Name,
      d.Name AS Doctor_Name,
      a.Date AS Appointment_Date
    FROM Prescription pr
    JOIN Appointment a ON pr.Appointment_ID = a.Appointment_ID
    JOIN Patient p ON a.Patient_ID = p.Patient_ID
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    ORDER BY pr.Issue_Date DESC`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/prescriptions/patient/:id", (req, res) => {
  const sql = `
    SELECT pr.*, d.Name AS Doctor_Name, a.Date AS Appointment_Date
    FROM Prescription pr
    JOIN Appointment a ON pr.Appointment_ID = a.Appointment_ID
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    WHERE a.Patient_ID = ?
    ORDER BY pr.Issue_Date DESC`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.post("/api/prescriptions", (req, res) => {
  const { Prescription_ID, Appointment_ID, Issue_Date, Medicine_Name, Dosage, Frequency, Duration, Instructions } = req.body;
  const sql = `INSERT INTO Prescription (Prescription_ID, Appointment_ID, Issue_Date, Medicine_Name, Dosage, Frequency, Duration, Instructions) VALUES (?,?,?,?,?,?,?,?)`;
  db.query(sql, [Prescription_ID, Appointment_ID, Issue_Date, Medicine_Name, Dosage, Frequency, Duration, Instructions], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Prescription added successfully" });
  });
});

app.put("/api/prescriptions/:id", (req, res) => {
  const { Medicine_Name, Dosage, Frequency, Duration, Instructions } = req.body;
  const sql = `UPDATE Prescription SET Medicine_Name=?, Dosage=?, Frequency=?, Duration=?, Instructions=? WHERE Prescription_ID=?`;
  db.query(sql, [Medicine_Name, Dosage, Frequency, Duration, Instructions, req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Prescription updated" });
  });
});

app.delete("/api/prescriptions/:id", (req, res) => {
  db.query("DELETE FROM Prescription WHERE Prescription_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Prescription deleted" });
  });
});

// ─── TEST REPORTS ─────────────────────────────────────────────────────────────

app.get("/api/reports", (req, res) => {
  const sql = `
    SELECT r.*, 
      CONCAT(p.First_Name,' ',p.Last_Name) AS Patient_Name,
      d.Name AS Doctor_Name,
      a.Date AS Appointment_Date
    FROM Test_Report r
    JOIN Appointment a ON r.Appointment_ID = a.Appointment_ID
    JOIN Patient p ON a.Patient_ID = p.Patient_ID
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    ORDER BY r.Test_Date DESC`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/reports/patient/:id", (req, res) => {
  const sql = `
    SELECT r.*, d.Name AS Doctor_Name, a.Date AS Appointment_Date
    FROM Test_Report r
    JOIN Appointment a ON r.Appointment_ID = a.Appointment_ID
    JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
    WHERE a.Patient_ID = ?
    ORDER BY r.Test_Date DESC`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.post("/api/reports", (req, res) => {
  const { Report_ID, Appointment_ID, Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks } = req.body;
  const sql = `INSERT INTO Test_Report (Report_ID, Appointment_ID, Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks) VALUES (?,?,?,?,?,?,?,?,?)`;
  db.query(sql, [Report_ID, Appointment_ID, Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Report added successfully" });
  });
});

app.put("/api/reports/:id", (req, res) => {
  const { Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks } = req.body;
  const sql = `UPDATE Test_Report SET Test_Name=?, Test_Date=?, Result=?, Normal_Range=?, Status=?, Lab_Name=?, Remarks=? WHERE Report_ID=?`;
  db.query(sql, [Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks, req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Report updated" });
  });
});

app.delete("/api/reports/:id", (req, res) => {
  db.query("DELETE FROM Test_Report WHERE Report_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Report deleted" });
  });
});

// ─── HEALTH RECOMMENDATIONS ───────────────────────────────────────────────────

app.get("/api/recommendations", (req, res) => {
  const sql = `
    SELECT r.*, CONCAT(p.First_Name,' ',p.Last_Name) AS Patient_Name
    FROM Health_Recommendation r
    JOIN Patient p ON r.Patient_ID = p.Patient_ID
    ORDER BY r.Valid_Until DESC`;
  db.query(sql, (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.get("/api/recommendations/patient/:id", (req, res) => {
  db.query("SELECT * FROM Health_Recommendation WHERE Patient_ID=? ORDER BY Valid_Until DESC", [req.params.id], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

app.post("/api/recommendations", (req, res) => {
  const { Rec_ID, Patient_ID, Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until } = req.body;
  const sql = `INSERT INTO Health_Recommendation (Rec_ID, Patient_ID, Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until) VALUES (?,?,?,?,?,?,?,?)`;
  db.query(sql, [Rec_ID, Patient_ID, Rec_Type, Recommendation, Priority, Rule_Triggered, Status || 'Active', Valid_Until], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Recommendation added" });
  });
});

app.put("/api/recommendations/:id", (req, res) => {
  const { Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until } = req.body;
  const sql = `UPDATE Health_Recommendation SET Rec_Type=?, Recommendation=?, Priority=?, Rule_Triggered=?, Status=?, Valid_Until=? WHERE Rec_ID=?`;
  db.query(sql, [Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until, req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Recommendation updated" });
  });
});

app.delete("/api/recommendations/:id", (req, res) => {
  db.query("DELETE FROM Health_Recommendation WHERE Rec_ID=?", [req.params.id], (err) => {
    if (err) return fail(res, err);
    res.json({ message: "Recommendation deleted" });
  });
});


// ─── DASHBOARD STATS ──────────────────────────────────────────────────────────

app.get("/api/stats", (req, res) => {
  const queries = {
    totalPatients: "SELECT COUNT(*) AS count FROM Patient",
    totalDoctors: "SELECT COUNT(*) AS count FROM Doctor",
    totalAppointments: "SELECT COUNT(*) AS count FROM Appointment",
    todayAppointments: "SELECT COUNT(*) AS count FROM Appointment WHERE Date = CURDATE()",
    completedAppointments: "SELECT COUNT(*) AS count FROM Appointment WHERE Status = 'Completed'",
    pendingAppointments: "SELECT COUNT(*) AS count FROM Appointment WHERE Status IN ('Scheduled','Pending')",
    totalPrescriptions: "SELECT COUNT(*) AS count FROM Prescription",
    totalReports: "SELECT COUNT(*) AS count FROM Test_Report",
    activeRecommendations: "SELECT COUNT(*) AS count FROM Health_Recommendation WHERE Status = 'Active'",
    recentAppointments: `
      SELECT a.Appointment_ID, a.Date, a.Time, a.Status,
        CONCAT(p.First_Name,' ',p.Last_Name) AS Patient_Name,
        d.Name AS Doctor_Name
      FROM Appointment a
      JOIN Patient p ON a.Patient_ID = p.Patient_ID
      JOIN Doctor d ON a.Doctor_ID = d.Doctor_ID
      ORDER BY a.Date DESC, a.Time DESC LIMIT 5`,
    appointmentsByStatus: `
      SELECT Status, COUNT(*) AS count FROM Appointment GROUP BY Status`,
    appointmentsByMonth: `
      SELECT DATE_FORMAT(Date,'%b %Y') AS month, COUNT(*) AS count 
      FROM Appointment 
      WHERE Date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(Date,'%Y-%m'), DATE_FORMAT(Date,'%b %Y')
      ORDER BY MIN(Date)`
  };

  const results = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, sql]) => {
    db.query(sql, (err, rows) => {
      if (err) {
        results[key] = null;
      } else {
        results[key] = rows[0]?.count !== undefined ? rows[0].count : rows;
      }
      completed++;
      if (completed === total) res.json(results);
    });
  });
});

// ─── AUTO-GENERATE RECOMMENDATIONS ───────────────────────────────────────────

app.post("/api/recommendations/auto/:patientId", (req, res) => {
  const pid = req.params.patientId;
  
  // Get patient info + recent test reports
  const sql = `
SELECT p.*, 
  TIMESTAMPDIFF(YEAR, p.DOB, CURDATE()) AS Age,
  GROUP_CONCAT(DISTINCT pa.Allergy) AS Allergies,
  GROUP_CONCAT(DISTINCT r.Status) AS TestStatuses,
  GROUP_CONCAT(DISTINCT a.Reason) AS Reasons
FROM Patient p
LEFT JOIN Patient_Allergies pa ON pa.Patient_ID = p.Patient_ID
LEFT JOIN Appointment a ON a.Patient_ID = p.Patient_ID
LEFT JOIN Test_Report r ON r.Appointment_ID = a.Appointment_ID
WHERE p.Patient_ID = ?
GROUP BY p.Patient_ID`;

  db.query(sql, [pid], (err, rows) => {
    if (err) return fail(res, err);
    if (!rows.length) return res.status(404).json({ error: "Patient not found" });

    const patient = rows[0];
    const recs = [];
    const now = new Date();
    const validUntil = new Date(now.setMonth(now.getMonth() + 1)).toISOString().split('T')[0];

    // Rule-based recommendations
    if (patient.Age >= 45) {
      recs.push({ type: 'Screening', rec: 'Annual cardiac health checkup recommended for patients 45+', priority: 'High', rule: 'Age>=45' });
    }
    if (patient.Age >= 60) {
      recs.push({ type: 'Screening', rec: 'Bone density scan and vision test recommended annually', priority: 'Medium', rule: 'Age>=60' });
    }
    if (patient.Allergies && patient.Allergies.toLowerCase() !== 'none') {
      recs.push({ type: 'Lifestyle', rec: `Avoid exposure to known allergens: ${patient.Allergies}. Carry antihistamines.`, priority: 'High', rule: 'HasAllergies' });
    }
    if (patient.Blood_Group === 'O-') {
      recs.push({ type: 'General', rec: 'Universal donor: Consider regular blood donation every 56 days if healthy', priority: 'Low', rule: 'BloodGroup=O-' });
    }
    if (patient.TestStatuses && patient.TestStatuses.includes('Abnormal')) {
      recs.push({ type: 'Follow-up', rec: 'Abnormal test results detected. Follow-up consultation required within 2 weeks', priority: 'High', rule: 'AbnormalTest' });
    }
    if (patient.Reasons && patient.Reasons.toLowerCase().includes('fever')) {
      recs.push({ type: 'Lifestyle', rec: 'Stay hydrated, rest adequately, monitor temperature daily', priority: 'Medium', rule: 'FeverHistory' });
    }
    // Default wellness recommendation
    recs.push({ type: 'Wellness', rec: 'Maintain regular exercise (30 mins/day), balanced diet, and adequate sleep (7-8 hrs)', priority: 'Low', rule: 'GeneralWellness' });

    if (recs.length === 0) return res.json({ message: "No recommendations to generate", count: 0 });

    // Insert all recommendations
    let inserted = 0;
    recs.forEach((r, i) => {
      const recId = `RC${Date.now()}${i}`;
      const sql2 = `INSERT IGNORE INTO Health_Recommendation (Rec_ID, Patient_ID, Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until) VALUES (?,?,?,?,?,?,?,?)`;
      db.query(sql2, [recId, pid, r.type, r.rec, r.priority, r.rule, 'Active', validUntil], () => {
        inserted++;
        if (inserted === recs.length) {
          res.json({ message: `${inserted} recommendations generated`, count: inserted });
        }
      });
    });
  }); 
});

// ─── SEARCH ───────────────────────────────────────────────────────────────────

app.get("/api/search", (req, res) => {
  const q = `%${req.query.q}%`;
  const sql = `
    (SELECT 'Patient' AS type, Patient_ID AS id, CONCAT(First_Name,' ',Last_Name) AS name, Email AS detail FROM Patient WHERE First_Name LIKE ? OR Last_Name LIKE ? OR Email LIKE ? OR Patient_ID LIKE ?)
    UNION
    (SELECT 'Doctor' AS type, Doctor_ID AS id, Name AS name, Specialization AS detail FROM Doctor WHERE Name LIKE ? OR Specialization LIKE ? OR Doctor_ID LIKE ?)
    LIMIT 10`;
  db.query(sql, [q,q,q,q,q,q,q], (err, results) => {
    if (err) return fail(res, err);
    res.json(results);
  });
});

// ─── PATIENT FULL PROFILE ─────────────────────────────────────────────────────

app.get("/api/patients/:id/full", (req, res) => {
  const pid = req.params.id;
  const results = {};
  let done = 0;

  const finish = () => {
    done++;
    if (done === 5) res.json(results);
  };

  db.query(`SELECT p.*, TIMESTAMPDIFF(YEAR, p.DOB, CURDATE()) AS Age, GROUP_CONCAT(pa.Allergy SEPARATOR ', ') AS Allergies FROM Patient p LEFT JOIN Patient_Allergies pa ON p.Patient_ID=pa.Patient_ID WHERE p.Patient_ID=? GROUP BY p.Patient_ID`, [pid], (e, r) => {
    results.patient = r[0]; finish();
  });
  db.query(`SELECT a.*, d.Name AS Doctor_Name, d.Specialization FROM Appointment a JOIN Doctor d ON a.Doctor_ID=d.Doctor_ID WHERE a.Patient_ID=? ORDER BY a.Date DESC LIMIT 10`, [pid], (e, r) => {
    results.appointments = r; finish();
  });
  db.query(`SELECT pr.*, d.Name AS Doctor_Name FROM Prescription pr JOIN Appointment a ON pr.Appointment_ID=a.Appointment_ID JOIN Doctor d ON a.Doctor_ID=d.Doctor_ID WHERE a.Patient_ID=? ORDER BY pr.Issue_Date DESC LIMIT 10`, [pid], (e, r) => {
    results.prescriptions = r; finish();
  });
  db.query(`SELECT r.*, d.Name AS Doctor_Name FROM Test_Report r JOIN Appointment a ON r.Appointment_ID=a.Appointment_ID JOIN Doctor d ON a.Doctor_ID=d.Doctor_ID WHERE a.Patient_ID=? ORDER BY r.Test_Date DESC LIMIT 10`, [pid], (e, r) => {
    results.reports = r; finish();
  });
  db.query(`SELECT * FROM Health_Recommendation WHERE Patient_ID=? AND Status='Active' ORDER BY Priority DESC`, [pid], (e, r) => {
    results.recommendations = r; finish();
  });
});

// ─── SQL EXPLORER ─────────────────────────────────────────────────────────────
app.post('/api/query', (req, res) => {
  const { sql } = req.body;

  if (process.env.ENABLE_SQL_EXPLORER !== "true") return res.status(403).json({ error: "SQL Explorer is disabled" });
  if (typeof sql !== "string" || !/^\s*select\b/i.test(sql) || /app_user|load_file|outfile|dumpfile|sleep|benchmark/i.test(sql))
    return res.status(403).json({ error: "Only safe SELECT queries are allowed" });

  db.query(sql, (e, rows) => {
    if (e) return fail(res, e);
    res.json(rows);
  });
});

// Serve index for any other route
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`🏥 Healthcare Management System running at http://localhost:${PORT}`);
});

// ─── SQL EXPLORER (Admin) ─────────────────────────────────────────────────────
// NOTE: In production, restrict this endpoint to admin users only.
