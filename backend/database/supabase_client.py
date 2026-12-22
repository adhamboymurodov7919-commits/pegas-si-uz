import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY")


def get_supabase_config():
    return {
        "url": SUPABASE_URL,
        "key": SUPABASE_KEY,
    }
