-- ============================================================
-- Healthcare Management System (FINAL MATCHED VERSION)
-- ============================================================

CREATE DATABASE IF NOT EXISTS healthcare_system;
USE healthcare_system;

-- Drop tables in correct order
DROP TABLE IF EXISTS Doctor_Phone;
DROP TABLE IF EXISTS Patient_Allergies;
DROP TABLE IF EXISTS Health_Recommendation;
DROP TABLE IF EXISTS Test_Report;
DROP TABLE IF EXISTS Prescription;
DROP TABLE IF EXISTS Appointment;
DROP TABLE IF EXISTS Doctor;
DROP TABLE IF EXISTS Patient;

-- ─── PATIENT ────────────────────────────────────────────────
CREATE TABLE Patient (
  Patient_ID VARCHAR(20) PRIMARY KEY,
  First_Name VARCHAR(50) NOT NULL,
  Last_Name VARCHAR(50) NOT NULL,
  DOB DATE NOT NULL,
  Gender VARCHAR(10),
  Phone_Number VARCHAR(15),
  Email VARCHAR(100) UNIQUE,
  Blood_Group VARCHAR(5)
);

-- ─── DOCTOR ─────────────────────────────────────────────────
CREATE TABLE Doctor (
  Doctor_ID VARCHAR(20) PRIMARY KEY,
  Name VARCHAR(100) NOT NULL,
  Specialization VARCHAR(100),
  Qualification VARCHAR(100),
  Department VARCHAR(100),
  Availability VARCHAR(50)
);

-- ─── APPOINTMENT ────────────────────────────────────────────
CREATE TABLE Appointment (
  Appointment_ID VARCHAR(30) PRIMARY KEY,
  Patient_ID VARCHAR(20),
  Doctor_ID VARCHAR(20),
  Date DATE,
  Time TIME,
  Status VARCHAR(20),
  Reason TEXT,
  Consult_Notes TEXT,
  Fees DECIMAL(10,2),

  FOREIGN KEY (Patient_ID) REFERENCES Patient(Patient_ID),
  FOREIGN KEY (Doctor_ID) REFERENCES Doctor(Doctor_ID)
);

-- ─── PRESCRIPTION ───────────────────────────────────────────
CREATE TABLE Prescription (
  Prescription_ID VARCHAR(30) PRIMARY KEY,
  Appointment_ID VARCHAR(30),
  Issue_Date DATE,
  Medicine_Name VARCHAR(100),
  Dosage VARCHAR(50),
  Frequency VARCHAR(50),
  Duration VARCHAR(50),
  Instructions TEXT,

  FOREIGN KEY (Appointment_ID) REFERENCES Appointment(Appointment_ID)
);

-- ─── TEST REPORT ────────────────────────────────────────────
CREATE TABLE Test_Report (
  Report_ID VARCHAR(30) PRIMARY KEY,
  Appointment_ID VARCHAR(30),
  Test_Name VARCHAR(100),
  Test_Date DATE,
  Result TEXT,
  Normal_Range VARCHAR(50),
  Status VARCHAR(20),
  Lab_Name VARCHAR(100),
  Remarks TEXT,

  FOREIGN KEY (Appointment_ID) REFERENCES Appointment(Appointment_ID)
);

-- ─── HEALTH RECOMMENDATION ─────────────────────────────────
CREATE TABLE Health_Recommendation (
  Rec_ID VARCHAR(30) PRIMARY KEY,
  Patient_ID VARCHAR(20),
  Rec_Type VARCHAR(50),
  Recommendation TEXT,
  Priority VARCHAR(20),
  Rule_Triggered VARCHAR(100),
  Status VARCHAR(20),
  Valid_Until DATE,

  FOREIGN KEY (Patient_ID) REFERENCES Patient(Patient_ID)
);

-- ─── PATIENT ALLERGIES ─────────────────────────────────────
CREATE TABLE Patient_Allergies (
  Patient_ID VARCHAR(20),
  Allergy VARCHAR(100),
  PRIMARY KEY (Patient_ID, Allergy),

  FOREIGN KEY (Patient_ID) REFERENCES Patient(Patient_ID)
);

-- ─── DOCTOR PHONE ──────────────────────────────────────────
CREATE TABLE Doctor_Phone (
  Doctor_ID VARCHAR(20),
  Phone_Number VARCHAR(15),
  PRIMARY KEY (Doctor_ID, Phone_Number),

  FOREIGN KEY (Doctor_ID) REFERENCES Doctor(Doctor_ID)
);

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- ─── DOCTORS ────────────────────────────────────────────────
INSERT INTO Doctor (Doctor_ID, Name, Specialization, Qualification, Department, Availability) VALUES
('D101', 'Dr. Arjun Mehta',     'Cardiologist',       'MD, DM Cardiology',   'Cardiology',    'Morning'),
('D102', 'Dr. Priya Sharma',    'General Physician',  'MBBS, MD',            'General',       'All Day'),
('D103', 'Dr. Rohan Desai',     'Orthopedist',        'MS Ortho',            'Orthopedics',   'Afternoon'),
('D104', 'Dr. Neha Joshi',      'Dermatologist',      'MBBS, MD Derma',      'Dermatology',   'Morning & Evening'),
('D105', 'Dr. Vikram Patil',    'Neurologist',        'MD, DM Neurology',    'Neurology',     'Evening');

-- ─── DOCTOR PHONES ──────────────────────────────────────────
INSERT INTO Doctor_Phone VALUES
('D101', '9876543210'),
('D102', '9876543211'),
('D103', '9876543212'),
('D104', '9876543213'),
('D105', '9876543214');

-- ─── PATIENTS ───────────────────────────────────────────────
INSERT INTO Patient (Patient_ID, First_Name, Last_Name, DOB, Gender, Phone_Number, Email, Blood_Group) VALUES
('P101', 'Aditi',   'Kulkarni', '1995-06-15', 'Female', '9845012345', 'aditi@gmail.com',  'B+'),
('P102', 'Rahul',   'Sharma',   '1988-03-22', 'Male',   '9845012346', 'rahul@gmail.com',  'O+'),
('P103', 'Sneha',   'Patil',    '2000-11-05', 'Female', '9845012347', 'sneha@gmail.com',  'A+'),
('P104', 'Amit',    'Verma',    '1975-08-30', 'Male',   '9845012348', 'amit@gmail.com',   'AB+'),
('P105', 'Pooja',   'Nair',     '1992-01-18', 'Female', '9845012349', 'pooja@gmail.com',  'O-');

-- ─── PATIENT ALLERGIES ──────────────────────────────────────
INSERT INTO Patient_Allergies VALUES
('P101', 'Penicillin'),
('P102', 'Dust'),
('P104', 'Pollen'),
('P104', 'Shellfish');

-- ─── APPOINTMENTS ───────────────────────────────────────────
INSERT INTO Appointment (Appointment_ID, Patient_ID, Doctor_ID, Date, Time, Status, Reason, Consult_Notes, Fees) VALUES
('A1001', 'P101', 'D102', '2026-04-20', '10:00:00', 'Completed',  'Fever and cold',          'Prescribed rest and medication',     500.00),
('A1002', 'P102', 'D101', '2026-04-22', '11:30:00', 'Completed',  'Chest pain',              'ECG normal, advised lifestyle change', 800.00),
('A1003', 'P103', 'D104', '2026-04-24', '09:00:00', 'Scheduled',  'Skin rash',               '',                                   600.00),
('A1004', 'P101', 'D103', '2026-04-25', '14:00:00', 'Scheduled',  'Knee pain',               '',                                   700.00),
('A1005', 'P104', 'D105', '2026-04-18', '16:00:00', 'Completed',  'Headache and dizziness',  'MRI recommended',                    900.00),
('A1006', 'P105', 'D102', '2026-04-26', '10:30:00', 'Pending',    'Routine checkup',         '',                                   400.00),
('A1007', 'P102', 'D103', '2026-04-15', '13:00:00', 'Completed',  'Back pain',               'Physiotherapy advised',              650.00),
('A1008', 'P103', 'D102', '2026-04-28', '11:00:00', 'Scheduled',  'Fever',                   '',                                   500.00);

-- ─── PRESCRIPTIONS ──────────────────────────────────────────
INSERT INTO Prescription (Prescription_ID, Appointment_ID, Issue_Date, Medicine_Name, Dosage, Frequency, Duration, Instructions) VALUES
('PR1001', 'A1001', '2026-04-20', 'Paracetamol 500mg',   '1 tablet',  'Twice daily',   '5 days',  'Take after food'),
('PR1002', 'A1001', '2026-04-20', 'Cetirizine 10mg',     '1 tablet',  'Once daily',    '3 days',  'Take at night'),
('PR1003', 'A1002', '2026-04-22', 'Aspirin 75mg',        '1 tablet',  'Once daily',    '30 days', 'Take after breakfast'),
('PR1004', 'A1005', '2026-04-18', 'Amitriptyline 10mg',  '1 tablet',  'Once daily',    '15 days', 'Take at bedtime, avoid driving'),
('PR1005', 'A1007', '2026-04-15', 'Ibuprofen 400mg',     '1 tablet',  '3 times daily', '7 days',  'Take with food, avoid empty stomach');

-- ─── TEST REPORTS ────────────────────────────────────────────
INSERT INTO Test_Report (Report_ID, Appointment_ID, Test_Name, Test_Date, Result, Normal_Range, Status, Lab_Name, Remarks) VALUES
('R1001', 'A1001', 'CBC (Complete Blood Count)', '2026-04-20', 'WBC: 9.5, RBC: 4.8', '4.5-11.0 x10^9/L', 'Normal',   'City Diagnostics',  'All values within range'),
('R1002', 'A1002', 'ECG',                        '2026-04-22', 'Normal sinus rhythm', 'Normal',            'Normal',   'HeartCare Lab',     'No abnormalities detected'),
('R1003', 'A1005', 'MRI Brain',                  '2026-04-19', 'Mild tension pattern','Normal',            'Abnormal', 'NeuroScan Centre',  'Follow-up in 2 weeks recommended'),
('R1004', 'A1007', 'X-Ray Lumbar Spine',         '2026-04-15', 'L4-L5 mild disc bulge','Normal alignment', 'Abnormal', 'City Diagnostics',  'Physiotherapy recommended');

-- ─── HEALTH RECOMMENDATIONS ─────────────────────────────────
INSERT INTO Health_Recommendation (Rec_ID, Patient_ID, Rec_Type, Recommendation, Priority, Rule_Triggered, Status, Valid_Until) VALUES
('RC1001', 'P101', 'Lifestyle',  'Avoid exposure to known allergens: Penicillin. Always inform doctors before any prescription.', 'High',   'HasAllergies',   'Active', '2026-05-25'),
('RC1002', 'P102', 'Lifestyle',  'Use anti-dust covers on pillows and mattresses. Avoid dusty environments.',                     'Medium', 'HasAllergies',   'Active', '2026-05-25'),
('RC1003', 'P104', 'Screening',  'Annual cardiac health checkup recommended for patients 45+.',                                   'High',   'Age>=45',        'Active', '2026-05-25'),
('RC1004', 'P104', 'Follow-up',  'Abnormal MRI results detected. Follow-up consultation required within 2 weeks.',               'High',   'AbnormalTest',   'Active', '2026-05-10'),
('RC1005', 'P105', 'Wellness',   'Maintain regular exercise (30 mins/day), balanced diet, and adequate sleep (7-8 hrs).',        'Low',    'GeneralWellness', 'Active', '2026-05-25'),
('RC1006', 'P101', 'Wellness',   'Maintain regular exercise (30 mins/day), balanced diet, and adequate sleep (7-8 hrs).',        'Low',    'GeneralWellness', 'Active', '2026-05-25');

-- ============================================================
SELECT 'Database setup complete (FINAL MATCHED VERSION)' AS Status;