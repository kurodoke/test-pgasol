-- Departments
INSERT INTO Departments (department_name) VALUES
('Human Resources'),
('Finance'),
('IT'),
('Marketing'),
('Operations');

-- Employees
INSERT INTO Employees (employee_name, department_id) VALUES
('Rizky', 1),
('Farhan', 2),
('Naufal', 3),
('Keisha', 4),
('Rendra', 5),
('Fikri', 3),
('Budi', 2),
('Bagas', 1),
('Nadine', 4),
('Rafi', 5);

-- Spendings
INSERT INTO Spendings (employee_id, spending_date, value) VALUES
(1, '2018-03-10', 120000.00),
(1, '2020-01-05', 150000.00),
(1, '2022-03-09', 180000.00),
(1, '2025-01-14', 220000.00),

(2, '2019-07-15', 350000.00),
(2, '2020-02-10', 450000.00),
(2, '2022-04-17', 350000.00),
(2, '2025-02-22', 510000.00),

(3, '2020-03-15', 700000.00),
(3, '2023-05-21', 1250000.00),
(3, '2025-03-03', 980000.00),

(4, '2020-04-20', 250000.00),
(4, '2023-06-05', 540000.00),
(4, '2025-04-18', 150000.00),

(5, '2021-05-12', 320000.00),
(5, '2023-07-13', 210000.00),
(5, '2026-01-10', 400000.00),

(6, '2021-06-18', 980000.00),
(6, '2023-08-19', 430000.00),
(6, '2027-06-25', 850000.00),

(7, '2021-07-25', 150000.00),
(7, '2024-09-02', 760000.00),

(8, '2021-08-30', 275000.00),
(8, '2024-10-16', 190000.00),

(9, '2022-01-11', 450000.00),
(9, '2024-11-08', 870000.00),

(10, '2022-02-14', 620000.00),
(10, '2024-12-27', 310000.00);

-- Users
--   admin/Admin@123
--   user/User@123
INSERT INTO users (username, password_hash, role) VALUES
  ('admin', '$2a$12$jV3wUynGV4pa4DX8fTUztOiJNt7XCVlqdk0qURN.WTC2cmaa9mQT2', 'Admin'),
  ('user',  '$2a$12$eGIQ9hOkrsbJpejxKiv53.SdtXN3ZgVFMXUrxAfB1O0m1xi1xG/Qe', 'User');