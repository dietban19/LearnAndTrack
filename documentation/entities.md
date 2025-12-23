## A. Auth & Profiles (Core)

You’ll lean on **Supabase `auth.users`** for base user identity.

### 1. `auth.users` (Supabase built-in)

**What it is:** Core user account
**Key fields (already there):**

- `id` – primary key
- `email`
- `created_at`
- `raw_user_meta_data` – you can store `role` here initially (`TEACHER`, `PARENT`, `STUDENT`)

---

### 2. `teacher_profiles`

**One per teacher**

- `id` (uuid, pk)
- `user_id` (fk → `auth.users.id`, unique)
- `display_name`
- `school_name` (optional)
- `created_at`

---

### 3. `parent_profiles`

**One per parent**

- `id` (uuid, pk)
- `user_id` (fk → `auth.users.id`, unique)
- `display_name`
- `created_at`

---

### 4. `student_profiles`

**One per student**

- `id` (uuid, pk)
- `user_id` (fk → `auth.users.id`, nullable, because some students might not log in)
- `display_name`
- `external_id` (optional, like student number)
- `created_at`

---

## B. Classroom & Learning (Core)

### 5. `classrooms`

**A teacher’s class (e.g., “3A Homeroom”)**

- `id` (uuid, pk)
- `teacher_id` (fk → `teacher_profiles.id`)
- `organization_id` (fk → `organizations.id`, nullable)
- `name` (e.g., “Grade 3A”)
- `grade` (text or small enum)
- `created_at`

---

### 6. `enrollments`

**Link students to classes**

- `id` (uuid, pk)
- `classroom_id` (fk → `classrooms.id`)
- `student_id` (fk → `student_profiles.id`)
- `created_at`
- Unique constraint: `(classroom_id, student_id)`

---

### 7. `parent_child_links`

**Which parent is linked to which student**

- `id` (uuid, pk)
- `parent_id` (fk → `parent_profiles.id`)
- `student_id` (fk → `student_profiles.id`)
- `created_at`
- Unique constraint: `(parent_id, student_id)`

---

### 8. `assignments`

**Work given to a class**

- `id` (uuid, pk)
- `classroom_id` (fk → `classrooms.id`)
- `title`
- `description`
- `due_at` (timestamptz, nullable)
- `created_at`
- `created_by_teacher_id` (fk → `teacher_profiles.id`)

Later you can add:

- `skill_tags` as a jsonb or a join table.

---

### 9. `submissions`

**Student submissions for assignments**

- `id` (uuid, pk)
- `assignment_id` (fk → `assignments.id`)
- `student_id` (fk → `student_profiles.id`)
- `submitted_at`
- `content_url` (file in Supabase storage, or text answer)
- `status` (`SUBMITTED`, `LATE`, `MISSING` – can be derived, but you can store for convenience)

Unique constraint: `(assignment_id, student_id)`

---

### 10. `class_invites`

**Optional but very useful for onboarding**

Used when a teacher invites parents/students via code or link.

- `id` (uuid, pk)
- `classroom_id` (fk → `classrooms.id`)
- `code` (short unique string)
- `role` (`PARENT` or `STUDENT`)
- `student_id` (nullable, if bundling parent → specific child)
- `expires_at`
- `created_at`
- `accepted_by_user_id` (nullable)

---

## C. Parent Reminders & Notifications (Your Differentiator)

### 11. `reminders`

**Parent-configured reminders for assignments**

- `id` (uuid, pk)
- `parent_id` (fk → `parent_profiles.id`)
- `student_id` (fk → `student_profiles.id`)
- `assignment_id` (fk → `assignments.id`)
- `remind_at` (timestamptz)
- `type` (`DUE_SOON`, `LATE_WARNING`, etc.)
- `created_at`

---

### 12. `notification_preferences`

**How a user wants to be notified**

- `id` (uuid, pk)
- `user_id` (fk → `auth.users.id`, unique)
- `email_enabled` (bool)
- `push_enabled` (bool)
- `default_reminder_offset_minutes` (int, e.g., 1440 for 1 day)
- `created_at`
- `updated_at`

---

### 13. `notifications`

**Log of notifications sent (for debugging/analytics)**

- `id` (uuid, pk)
- `user_id` (fk → `auth.users.id`)
- `type` (`ASSIGNMENT_PUBLISHED`, `REMINDER`, `MESSAGE`)
- `data` (jsonb – context like assignment id)
- `sent_at`
- `channel` (`EMAIL`, `PUSH`, etc.)

You don’t need this at MVP, but it’s nice to have later.

---

## D. Messaging / Communication

### 14. `message_threads`

**Conversation context (usually about a student or assignment)**

- `id` (uuid, pk)
- `classroom_id` (fk → `classrooms.id`, nullable)
- `student_id` (fk → `student_profiles.id`, nullable)
- `assignment_id` (fk → `assignments.id`, nullable)
- `created_by_user_id` (fk → `auth.users.id`)
- `created_at`

You can keep it flexible so threads can be tied to student, assignment, or class.

---

### 15. `messages`

**Individual messages in a thread**

- `id` (uuid, pk)
- `thread_id` (fk → `message_threads.id`)
- `sender_user_id` (fk → `auth.users.id`)
- `body` (text)
- `created_at`
- `read_at` (nullable)

This gives you teacher ↔ parent messaging with context.

---

## E. Organizations & Roles (Optional / Later)

### 16. `organizations`

**School / group / org (optional)**

- `id` (uuid, pk)
- `name`
- `created_by_teacher_id` (fk → `teacher_profiles.id`)
- `created_at`

---

### 17. `organization_memberships`

**Which users belong to an organization**

- `id` (uuid, pk)
- `organization_id` (fk → `organizations.id`)
- `user_id` (fk → `auth.users.id`)
- `role` (`OWNER`, `ADMIN`, `TEACHER`)
- `created_at`
- Unique constraint: `(organization_id, user_id)`

---

### 18. `organization_invites`

**Invite teachers to join an org**

- `id` (uuid, pk)
- `organization_id` (fk → `organizations.id`)
- `email` (or generic `code`)
- `role`
- `code`
- `expires_at`
- `accepted_by_user_id` (nullable)
- `created_at`

---

## F. “Nice to Have Later” Academic/Behavior Features

These are not needed for MVP but fit your future ideas.

### 19. `lesson_plans`

**Weekly/daily plans linked to classes and assignments**

- `id` (uuid, pk)
- `classroom_id` (fk → `classrooms.id`)
- `teacher_id` (fk → `teacher_profiles.id`)
- `title`
- `date`
- `content` (text/json)
- `created_at`

---

### 20. `skills`

**Optional list of skills/standards used to tag assignments**

- `id` (uuid, pk)
- `label` (e.g., “Reading Comprehension”, “Multiplication”)
- `grade_level` (optional)
- `organization_id` (optional, if org-specific)

### 21. `assignment_skills`

**Join table: assignments ↔ skills**

- `assignment_id` (fk → `assignments.id`)
- `skill_id` (fk → `skills.id`)
- pk could be `(assignment_id, skill_id)`

---

### 22. `behavior_events`

**Behavior/engagement events (ClassDojo-like)**

- `id` (uuid, pk)
- `student_id` (fk → `student_profiles.id`)
- `classroom_id` (fk → `classrooms.id`)
- `teacher_id` (fk → `teacher_profiles.id`)
- `type` (e.g., `POSITIVE`, `NEEDS_IMPROVEMENT` or refer to `behavior_types`)
- `tag` (e.g., “Participation”, “Respect”)
- `note`
- `created_at`

---

## How to Use This List Without Overwhelming Yourself

If you want a **minimal MVP table set**, I’d start with:

**Must-have for Slice 1 & 2 (teacher, student, parent basic):**

1. `teacher_profiles`
2. `parent_profiles`
3. `student_profiles`
4. `classrooms`
5. `enrollments`
6. `parent_child_links`
7. `assignments`
8. `submissions`
9. `class_invites` (for clean onboarding)
10. `reminders` (if you want parent features early)
