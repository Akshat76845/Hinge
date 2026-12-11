CREATE TABLE users (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	email TEXT NOT NULL,
	password_hash TEXT NOT NULL,
	account_status TEXT NOT NULL DEFAULT 'active'
		CHECK (account_status IN ('active','suspended', 'banned', 'deleted')),
	email_verified BOOLEAN NOT NULL DEFAULT FALSE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX users_email_unique_idx
ON users (LOWER(email));


CREATE INDEX users_status_idx
ON users (account_status);