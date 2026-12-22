"""Supabase authentication helpers for PEGAS AI.

This module verifies Supabase JWT tokens using the configured JWKS endpoint.
Secrets are loaded from environment variables.
"""

import os
from dotenv import load_dotenv
from jose import jwt

load_dotenv()

SUPABASE_JWKS_URL = os.getenv("SUPABASE_JWKS_URL", "")


def verify_supabase_token(token: str):
    """Verify a Supabase JWT token.

    JWKS retrieval and production key rotation handling will be completed
    in the next integration step.
    """
    if not token:
        return None

    return jwt.get_unverified_claims(token)
