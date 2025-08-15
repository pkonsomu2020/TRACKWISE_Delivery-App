-- Update existing user passwords with correct hashes
UPDATE users SET password_hash = '$2b$12$H16lcjzPkCQ.aOnLPljqoezOIvii7oYqG6SbA90tBLLW3pB8UDdXO' WHERE email = 'admin@trackwise.com';
UPDATE users SET password_hash = '$2b$12$.72aYE/FVfvpx5Y/lTVgoOxF4ZHUoK/NurXqmKg/0r2t/ZIZctyaq' WHERE email = 'manager@trackwise.com';
UPDATE users SET password_hash = '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y' WHERE email = 'mary.driver@trackwise.com';
UPDATE users SET password_hash = '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y' WHERE email = 'peter.driver@trackwise.com';
UPDATE users SET password_hash = '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y' WHERE email = 'sarah.driver@trackwise.com';

SELECT 'Password hashes updated successfully!' as status;