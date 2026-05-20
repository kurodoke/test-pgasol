export interface Department {
  departmentId: number;
  departmentName: string;
}

export interface Employee {
  employeeId: number;
  employeeName: string;
  departmentId: number;
  departmentName?: string;
}

export interface Spending {
  spendingId: number;
  employeeId: number;
  employeeName?: string;
  spendingDate: string;
  value: number;
}

export interface SpendingReportRow {
  employeeName: string;
  departmentName: string;
  spendingDate: string;
  value: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  role: string;
  username: string;
}

export interface ReportFilter {
  year?: number;
  month?: number;
  minValue?: number;
  maxValue?: number;
}
