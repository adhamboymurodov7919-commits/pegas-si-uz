from auth.supabase_service import get_supabase


def get_profile(user_id: str):
    """Return PEGAS user profile from Supabase profiles table."""
    client = get_supabase()

    response = (
        client.table("profiles")
        .select("id,email,full_name,role,created_at")
        .eq("id", user_id)
        .single()
        .execute()
    )

    return response.data
