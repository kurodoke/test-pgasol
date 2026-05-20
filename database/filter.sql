SELECT 
    e.employee_name, 
    d.department_name, 
    s.spending_date, 
    s.value
FROM spendings s
JOIN employees e ON s.employee_id = e.employee_id
JOIN departments d ON e.department_id = d.department_id
WHERE YEAR(s.spending_date) BETWEEN 2020 AND 2025
  AND s.value BETWEEN 100000.00 AND 200000.00 
ORDER BY s.spending_date ASC;