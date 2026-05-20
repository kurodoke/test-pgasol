# Test PGAS Solution 

---

## Prerequisites

Pastikan semua tools berikut sudah terinstall:

| Tool | Versi |
|------|-------|
| [.NET SDK](https://dotnet.microsoft.com/download) | 8.0 atau lebih baru |
| [Node.js](https://nodejs.org/) | 18.x atau lebih baru |
| [MySQL](https://dev.mysql.com/downloads/mysql/) | 8.0 atau lebih baru |

---

## 1. Setup Database

### 1.1 Buat Database

Buka MySQL client (MySQL Workbench, DBeaver, atau command line), lalu buat database:

```sql
CREATE DATABASE `test-pgasol` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `test-pgasol`;
```

### 1.2 Buat Tabel

Jalankan file `database/create_table.sql`:

```sql
-- Departments
CREATE TABLE IF NOT EXISTS Departments (
    department_id INT PRIMARY KEY AUTO_INCREMENT,
    department_name VARCHAR(100) NOT NULL
);

-- Employees
CREATE TABLE IF NOT EXISTS Employees (
    employee_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_name VARCHAR(100) NOT NULL,
    department_id INT,
    CONSTRAINT fk_employee_department
        FOREIGN KEY (department_id)
        REFERENCES Departments(department_id)
        ON DELETE CASCADE
);

-- Spendings
CREATE TABLE IF NOT EXISTS Spendings (
    spending_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    spending_date DATE,
    value DECIMAL(12,2),
    CONSTRAINT fk_spending_employee
        FOREIGN KEY (employee_id)
        REFERENCES Employees(employee_id)
        ON DELETE CASCADE
);

-- Users
CREATE TABLE IF NOT EXISTS users (
    user_id INT NOT NULL AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin','User') NOT NULL DEFAULT 'User',
    PRIMARY KEY (user_id)
);
```

Atau jalankan langsung via command line:

```bash
mysql -u root -p "test-pgasol" < database/create_table.sql
```

### 1.3 Insert Data

Jalankan file `database/insert_data.sql` untuk mengisi data dummy:

```bash
mysql -u root -p "test-pgasol" < database/insert_data.sql
```

---

## 2. Konfigurasi Backend

Edit file `test-pgasol.Server/appsettings.json` dan sesuaikan dengan database:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=localhost;Port=3306;Database=test-pgasol;User=root;Password=;CharSet=utf8mb4;"
}
```

---

## 3. Jalankan Aplikasi

### 3.1 Install Node dependencies (frontend)

```bash
cd test-pgasol.client
npm install
```

### 3.2 Jalankan Backend (Terminal 1)

```bash
cd test-pgasol.Server
dotnet run --launch-profile https
```

Backend akan berjalan di:
- **HTTPS:** `https://localhost:7294`
- **HTTP:** `http://localhost:5294`

### 3.3 Jalankan Frontend (Terminal 2)

```bash
cd test-pgasol.client
npm run dev
```

Frontend akan berjalan di: `http://localhost:5173`

Buka browser dan akses: **http://localhost:5173**

---

## 4. Akun Login

| Role | Username | Password |
|------|----------|----------|
| **Admin** | `admin` | `Admin@123` |
| **User** | `user` | `User@123` |

---

## 5. Screenshot Query

#### Soal 1. Membuat Tabel

![Soal 1](database\query_create_table.PNG)

#### Soal 2. Menampilkan Isi Data

![Soal 2a](database\query_select_departements.PNG)
![Soal 2b](database\query_select_employees.PNG)
![Soal 2c](database\query_select_spendings.PNG)

#### Soal 3. Menampilkan Data Gabungan (Join)

![Soal 3](database\query_select_join.PNG)

#### Soal 4. Menampilkan Data Gabungan (Join) dengan Pengurutan

![Soal 4](database\query_select_join_asc.PNG)

#### Soal 4. Menampilkan Data dengan Filter Tahun 2020 - 2025

![Soal 4](database\query_filter.PNG)