# Database Design

Aurora's relational schema lives in [backend/schemas/schema.sql](../backend/schemas/schema.sql) and is tracked for versioned migration in [backend/migrations/001_initial.sql](../backend/migrations/001_initial.sql).

## Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o| creator_profiles : "has optional"
    users ||--o| freelance_profiles : "has optional"
    users ||--o{ portfolio_items : "owns"
    users ||--o{ videos : "publishes"
    users ||--o{ video_likes : "likes"
    users ||--o{ saved_videos : "saves"
    users ||--o{ video_comments : "writes"
    users ||--o{ follows : "follows / followed by"
    users ||--o{ projects : "posts as client"
    users ||--o{ applications : "submits as freelancer"
    videos ||--o{ video_likes : "receives"
    videos ||--o{ saved_videos : "bookmarked in"
    videos ||--o{ video_comments : "contains"
    projects ||--o{ applications : "receives"
    applications ||--o{ work_messages : "threads"
```

## Key Tables

- **`users`**: Unified identity (`id`, `email`, `username`, `password_hash`, `initial_selection`, `enabled_modes`, `active_mode`, `interests`, `privacy_settings`).
- **`creator_profiles`**: Creator-specific metadata (`tagline`, `creator_bio`, `primary_category`) keyed by `user_id`.
- **`freelance_profiles` & `portfolio_items`**: Freelance headline, skills JSON array, experience, hourly range, availability, and portfolio showcase items.
- **`videos`**: Short-form reels with `source_type` (`demo` vs `uploaded`), `video_url`, `status` (`draft` vs `published`), `category`, `tags`, and `views_count`.
- **`video_likes`, `saved_videos`, `follows`, `video_comments`**: Social graph and interactions linked directly to `user_id` so switching modes never affects social history.
- **`projects`, `applications`, `work_messages`**: Freelance marketplace listings, proposals, and client–freelancer messaging threads.
- **`content_reports` & `notifications`**: Safety/moderation intake and user alerts.
