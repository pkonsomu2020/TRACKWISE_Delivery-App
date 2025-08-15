-- SQL script to create default admin user in Traccar
-- Run this if you need to manually create the admin user

-- First, delete any existing admin users
DELETE FROM tc_users WHERE login = 'admin' OR email = 'admin@localhost';

-- Create the default admin user
INSERT INTO tc_users (name, login, email, password, salt, administrator, readonly, devicelimit, userlimit, devicereadonly, limitcommands, fixedemail, token, totpdisable, temporary, expirationtime) 
VALUES (
    'Administrator',           -- name
    'admin',                  -- login (username)
    'admin@localhost',        -- email
    'D33DCA55ABD4CC5A9F6B9D4D1C7D2E1A',  -- password hash for 'admin'
    '000102030405060708090A0B0C0D0E0F',   -- salt
    1,                        -- administrator (true)
    0,                        -- readonly (false)
    -1,                       -- devicelimit (unlimited)
    -1,                       -- userlimit (unlimited)
    0,                        -- devicereadonly (false)
    0,                        -- limitcommands (false)
    0,                        -- fixedemail (false)
    NULL,                     -- token
    0,                        -- totpdisable (false)
    0,                        -- temporary (false)
    NULL                      -- expirationtime
);

-- Verify the user was created
SELECT id, name, login, email, administrator FROM tc_users WHERE login = 'admin';