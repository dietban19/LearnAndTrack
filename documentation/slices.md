## Table of Contents

- [Slice 0: Teacher Creates Account (Foundation)](#slice-0-teacher-creates-account-foundation)
- [Slice 1: Teacher Creates Class](#slice-1-teacher-creates-class)
- [Slice 2: Student Invite & Signup](#slice-2-student-invite--signup)
- [Slice 3: Parent Invite & Signup](#slice-3-parent-invite--signup)
- [Slice 4: Teacher Creates Assignment](#slice-4-teacher-creates-assignment)

---

# Slice 0: Teacher Creates Account (Foundation)

**Goal**
A teacher can sign up and land in a meaningful, usable state.

### User Intent

“I want to use this.”

### UX Flow

1. Teacher opens app
2. Clicks **Sign up**
3. Enters email + password
4. Selects role: **Teacher**
5. Account created
6. Redirected to **Teacher Dashboard (empty state)**

### Empty State Matters

The dashboard must say:

> “Create your first class”

Not:

> “Welcome”

This sets the mental model.

## Backend / SQL Behavior (Basic)

When the teacher signs up:

1. **Firebase Authentication**

   - Firebase creates the user
   - Returns a unique `firebase_uid` and email

2. **App User Creation (SQL)**

   - Backend verifies Firebase ID token
   - Create a row in `app_users`:

     - `firebase_uid`
     - `email`
     - `role = 'TEACHER'`

3. **Teacher Profile Creation (SQL)**

   - Create a row in `teacher_profiles`:

     - `user_id` → `app_users.id`
     - `display_name`

4. **Access Setup**

   - Teacher is authorized to access teacher-only routes
   - No classes or organizations created yet

---

# Slice 1: Teacher Creates Class

## Goal

A logged-in teacher can create their first class and see it on their dashboard, ready to use for assignments.

---

## User Intent

“I want to set up my class so I can start giving work to my students.”

---

## UX Flow

1. Teacher is logged in and on **Teacher Dashboard (empty state)**
2. Clicks **“Create your first class”** (or **“New Class”**)
3. Fills in:

   - Class name (required)
   - Grade (optional)

4. Clicks **Create**
5. Sees:

   - Confirmation
   - New class listed on dashboard

6. Can click into the class to view its (empty) Class Page

---

## Backend / SQL Behavior (Basic)

When the teacher submits the **Create Class** form:

1. **Auth Check (Firebase)**

   - Frontend gets current Firebase ID token.
   - Sends request to backend endpoint (e.g. `POST /api/classes`) with:

     - `Authorization: Bearer <idToken>`
     - Body: `{ name, grade }`

2. **Verify Token (Backend)**

   - Backend uses Firebase Admin SDK to verify the ID token.
   - Extracts:

     - `firebase_uid`
     - `email`

3. **Lookup App User in SQL (Supabase/Postgres)**

   - Query `app_users` using `firebase_uid`.
   - Ensure:

     - User exists
     - `role = 'TEACHER'`

4. **Lookup Teacher Profile**

   - Query `teacher_profiles` by `user_id = app_users.id`.

5. **Insert Class Row**

   - Insert into `classrooms` table:

     - `teacher_id` → `teacher_profiles.id`
     - `name` → class name from form
     - `grade` → optional

6. **Return Class Data**

   - Backend returns the newly created class record.
   - Frontend updates Teacher Dashboard to show the new class.

---

## Resulting State

- The teacher now has at least one class in `classrooms` tied to their `teacher_profiles.id`.
- Teacher Dashboard is no longer empty and can drive the next step:

  > “Create your first assignment for this class”

---

Here’s the updated slice using **Option 2 (code + teacher approval)**, matching the style of your other slices and wired for **Firebase auth + SQL backend**.

You can paste this right into your doc.

---

# Slice 2: Student Invite & Signup

## Goal

A teacher can share a join code with students. Students can request to join a class using that code, and the teacher must approve each request before the student gains access.

---

## User Intent

**Teacher:**
“I want my students to join my class, but I want control over who actually gets in.”

**Student:**
“My teacher gave me a code and I want to join the class.”

---

## UX Flow

### Teacher: Get Join Code

1. Teacher opens a **Class Page**
2. Sees a **Class Join Code** (e.g., `MATH-7A-93KD`)

   - Either auto-generated when the class was created (Slice 1)
   - Or generated the first time they open the class

3. Teacher shares this code with students (in person, LMS post, email, etc.)

---

### Student: Request to Join Class

1. Student opens app
2. Clicks **“Join a class”**
3. Enters the **Class Join Code**
4. If not logged in:

   - Student signs up or logs in via Firebase (email/Google)

5. App shows:

   - “You are requesting to join: [Class Name] with [Teacher Name]”

6. Student clicks **Confirm request**
7. Student sees:

   - **“Pending approval from your teacher”** message

8. Student’s **Student Dashboard** will not show the class yet (or shows as “Pending”)

---

### Teacher: Approve or Reject Join Requests

1. Teacher opens **Class Page**
2. Sees two sections:

   - **Enrolled Students**
   - **Pending Requests**

3. Each pending request shows:

   - Student name
   - Student email (from Firebase)

4. Teacher clicks **Approve** or **Reject**:

   - On **Approve**:

     - Student is added to Enrolled Students list

   - On **Reject**:

     - Request disappears; student is not added

5. Once approved, the student sees the class and its assignments on their **Student Dashboard**.

---

## Backend / SQL Behavior (Basic)

### 1. Join Code on Class

In `classrooms` table, add a `join_code` column:

```sql
alter table classrooms add column join_code text unique;
```

- When class is created (Slice 1) or first viewed:

  - Backend generates a random `join_code` if it’s null.
  - Saves it to `classrooms.join_code`.

- Teacher UI just reads and displays this code.

---

### 2. Student Requests to Join (Creates Pending Enrollment)

When student submits the join code:

1. **Auth Check (Firebase)**

   - Frontend gets Firebase ID token.
   - Calls backend endpoint `POST /api/join-class`:

     ```json
     {
       "joinCode": "MATH-7A-93KD"
     }
     ```

     with `Authorization: Bearer <idToken>`.

2. **Verify Token (Backend)**

   - Using Firebase Admin:

     - Verify token
     - Extract `firebase_uid`, `email`.

3. **Lookup or Create App User**

   - Query `app_users` by `firebase_uid`.
   - If not found → insert row:

     - `firebase_uid`
     - `email`
     - `role = 'STUDENT'`.

4. **Lookup or Create Student Profile**

   - Query `student_profiles` by `user_id = app_users.id`.
   - If not found → insert row:

     - `user_id`
     - `display_name` (use name from Firebase or email).

5. **Find Classroom by Join Code**

   ```sql
   select * from classrooms where join_code = $1;
   ```

6. **Insert Pending Enrollment (Not Real Enrollment Yet)**

Create a table:

```sql
create table pending_enrollments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references classrooms(id) on delete cascade,
  student_id uuid not null references student_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (classroom_id, student_id)
);
```

On join request:

```sql
insert into pending_enrollments (classroom_id, student_id)
values ($1, $2)
on conflict (classroom_id, student_id) do nothing;
```

7. **Return Response**

   - Backend responds with something like:

     ```json
     { "status": "PENDING", "className": "...", "teacherName": "..." }
     ```

   - Frontend shows **“Pending approval”** state.

---

### 3. Teacher Approves or Rejects (Move from Pending → Enrolled)

You also have the `enrollments` table:

```sql
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references classrooms(id) on delete cascade,
  student_id uuid not null references student_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (classroom_id, student_id)
);
```

When teacher clicks **Approve** on a pending student:

1. **Auth Check (Teacher)**

   - Backend verifies Firebase ID token.
   - Looks up `app_users` by `firebase_uid`.
   - Confirms `role = 'TEACHER'`.
   - Confirms this teacher owns this class.

2. **Move Pending → Enrolled**

   - Read `pending_enrollments` row by `id`.
   - Insert into `enrollments`:

     - `classroom_id`
     - `student_id`

   - Delete row from `pending_enrollments`.

3. **Return Updated Class Data**

   - Backend responds with updated enrolled + pending student lists.

When teacher clicks **Reject**:

- Simply delete the `pending_enrollments` row.
- No `enrollments` row is created.

---

## Resulting State

- Only students **approved by the teacher** end up in `enrollments`.
- `pending_enrollments` acts as a “gatekeeper” for join requests.
- If a student shares the code with someone else:

  - That person can only get to **pending**, not fully in the class.
  - Teacher has full control over who actually joins.

---

If you want next, we can:

- Do a similar **Slice for Parent Invite & Signup (also with approval)**
- Or move on to **Slice: Teacher Creates Assignment** and wire it into enrolled students.

# Slice 3: Parent Invite & Signup

## Goal

A teacher can invite a parent for a specific student, and that parent can sign up and get linked to that child’s data in a controlled, safe way.

---

## User Intent

**Teacher:**
“I want this child’s parent/guardian to see their assignments and communicate with me.”

**Parent:**
“My child’s teacher invited me. I want to see what my kid needs to do.”

---

## UX Flow

### Teacher: Send Parent Invite

1. Teacher opens **Class Page**
2. Opens a specific **Student Detail** view (for “Alex”, for example)
3. Clicks **“Invite Parent”**
4. Enters:

   - Parent email (required)
   - Optional name

5. Clicks **Send invite**
6. Sees:

   - Parent invite listed with status **“Pending”**

The system generates an invite link like:

> `https://yourapp.com/parent-invite/<inviteToken>`

(You can send this via email later; for now it just needs to exist.)

---

### Parent: Accept Invite & Sign Up

1. Parent opens the invite link (from email or teacher sharing it)
2. Sees:

   - “You’ve been invited as a parent for [Student Name] in [Class Name] by [Teacher Name]”

3. Parent clicks **“Continue”**
4. If not logged in:

   - Parent signs up / logs in via Firebase (email/password or Google)
   - Ideally uses the same email the teacher entered

5. After login:

   - Backend verifies the invite and email
   - Parent sees **confirmation screen**:

     > “You’re now connected to [Student Name].”

6. Parent is redirected to **Parent Dashboard**, where they see that child and their assignments.

If the email does not match the invite email, you can either:

- Block it (“You must sign in with [invited-email]”), or
- Allow it but show a warning / require teacher approval later (optional, later).

---

## Backend / SQL Behavior (Basic)

### Tables Involved

```sql
-- Parent profile
create table parent_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now(),
  unique (user_id)
);

-- Parent-child link
create table parent_child_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references parent_profiles(id) on delete cascade,
  student_id uuid not null references student_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (parent_id, student_id)
);

-- Parent invite
create table parent_invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,          -- random string used in URL
  student_id uuid not null references student_profiles(id) on delete cascade,
  email text not null,                 -- email teacher entered
  status text not null default 'PENDING' check (status in ('PENDING','ACCEPTED','EXPIRED','CANCELLED')),
  created_at timestamptz not null default now()
);
```

---

### 1. Teacher Sends Invite

When teacher submits parent email for a student:

1. **Auth Check (Teacher)**

   - Backend verifies Firebase token.
   - Looks up `app_users` by `firebase_uid`.
   - Confirms `role = 'TEACHER'` and that this teacher owns the class/student.

2. **Create Parent Invite**

   - Generate a random `token` (e.g. UUID or short hash).
   - Insert into `parent_invites`:

     ```sql
     insert into parent_invites (token, student_id, email)
     values ($1, $2, $3);
     ```

3. **Return Invite Link**

   - Backend returns:

     - `inviteUrl = https://yourapp.com/parent-invite/<token>`

   - Teacher UI shows “Invite sent / link created”.

(Email sending can be a later slice; for now the existence of the token + URL is enough.)

---

### 2. Parent Opens Invite Link

When parent visits `GET /parent-invite/:token`:

1. Backend looks up `parent_invites` by `token`.
2. If:

   - Not found → show “Invalid or expired invite”.
   - `status != 'PENDING'` → show “Already used / expired”.

3. If valid:

   - Return the invite info to frontend:

     - `studentName`, `className`, `teacherName`, `inviteEmail`.

Frontend shows the invite confirmation screen.

---

### 3. Parent Signs Up / Logs In (Firebase)

On the invite page:

- If not logged in:

  - Parent signs up via Firebase (email/password or Google).
  - After signup, frontend retrieves Firebase ID token and calls backend to **accept invite**.

- If already logged in:

  - Frontend directly calls backend to accept invite.

---

### 4. Accept Invite (Link Parent ↔ Child)

Endpoint: `POST /api/parent-invite/accept`

**Request:**

- Headers: `Authorization: Bearer <idToken>`
- Body: `{ token }`

**Backend Steps:**

1. **Verify Firebase Token**

   - Use Firebase Admin to verify token.
   - Extract `firebase_uid`, `email` (this is the parent’s logged-in email).

2. **Lookup Invite**

   - Find `parent_invites` by `token` and `status = 'PENDING'`.
   - If not found, error.

3. **Optional Email Match Check (Recommended)**

   - If `invite.email` ≠ `decoded.email`, you can:

     - Reject: “Please sign in with [invite.email] to accept this invite.”
     - Or flag for future teacher review (later feature).

4. **Lookup or Create App User (Role = PARENT)**

   - Check `app_users` by `firebase_uid`.
   - If none:

     ```sql
     insert into app_users (firebase_uid, email, role)
     values ($1, $2, 'PARENT')
     returning *;
     ```

5. **Lookup or Create Parent Profile**

   - Query `parent_profiles` by `user_id = app_users.id`.
   - If none:

     ```sql
     insert into parent_profiles (user_id, display_name)
     values ($1, $2)
     returning *;
     ```

6. **Create Parent–Child Link**

   - Insert into `parent_child_links`:

     - `parent_id` → `parent_profiles.id`
     - `student_id` → `parent_invites.student_id`

   - If one already exists, do nothing.

7. **Mark Invite as Accepted**

   ```sql
   update parent_invites
   set status = 'ACCEPTED'
   where id = $1;
   ```

8. **Return Context**

   - Return:

     - Parent profile
     - Child info (student id/name)

   - Frontend redirects to **Parent Dashboard** showing that child.

---

## Resulting State

- `app_users` has a row for the parent with `role = 'PARENT'`.
- `parent_profiles` stores parent’s display info.
- `parent_child_links` connects the parent to the specific student.
- `parent_invites.status` is now `ACCEPTED`.
- Parent can see:

  - The invited child
  - That child’s classes and assignments

- Teacher can see:

  - On the student detail page: linked parents instead of just “Pending invite”.

Perfect, this is a big core slice. Here’s **Teacher Creates Assignment** in the same style as your other slices, wired for Firebase-auth + your SQL backend.

---

# Slice 4: Teacher Creates Assignment

## Goal

A logged-in teacher can create an assignment for a specific class, and that assignment becomes visible to enrolled students (and their parents).

---

## User Intent

“I want to give my class some work with a clear due date.”

---

## UX Flow

1. Teacher is logged in and opens a **Class Page**

   - Sees class name and list of current assignments (possibly empty)

2. Clicks **“New Assignment”**
3. Fills in:

   - Title (required)
   - Description / instructions (optional but encouraged)
   - Due date & time (optional but recommended)

4. Clicks **Create / Publish**
5. Redirected to:

   - Assignment detail page **or**
   - Class page with the new assignment listed at the top

6. Enrolled students (and their parents) now see this assignment in:

   - Student Dashboard / Class Assignments
   - Parent Dashboard / Child’s Assignments
   - Class calendar views (later slice)

---

## Backend / SQL Behavior (Basic)

### Tables Involved

You’ll need an `assignments` table, plus you’ll reuse `classrooms`, `enrollments`, `student_profiles`, `parent_child_links` etc.

```sql
create table assignments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references classrooms(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  created_at timestamptz not null default now()
);
```

Later you can add things like `status`, `max_points`, `skill_tags`, etc.

---

### 1. Teacher Clicks “New Assignment”

Frontend navigates to something like:
`/classes/:classId/assignments/new`

Before showing the form, frontend should either:

- Fetch class info via backend (to confirm ownership), or
- Trust route and let backend validate on submit.

---

### 2. Submit Assignment Form

When the teacher submits:

**Request:**

- `POST /api/classes/:classId/assignments`
- Headers:

  - `Authorization: Bearer <idToken>` (Firebase ID token)

- Body:

  ```json
  {
    "title": "Math Homework #1",
    "description": "Complete questions 1–10 in the workbook.",
    "dueAt": "2025-12-20T23:59:00Z" // optional
  }
  ```

---

### 3. Backend: Verify Auth & Teacher Ownership

On `POST /api/classes/:classId/assignments`:

1. **Verify Firebase ID Token**

   - Use Firebase Admin SDK.
   - Extract `firebase_uid`, `email`.

2. **Lookup App User**

   - Query `app_users` by `firebase_uid`.
   - Ensure:

     - User exists
     - `role = 'TEACHER'`

   - If not, return 403.

3. **Lookup Teacher Profile**

   - Query `teacher_profiles` where `user_id = app_users.id`.

4. **Confirm Teacher Owns the Class**

   - Query `classrooms` where:

     - `id = :classId`
     - `teacher_id = teacher_profiles.id`

   - If not found, return 404/403.

---

### 4. Insert Assignment Row

If all checks pass:

```sql
insert into assignments (classroom_id, title, description, due_at)
values ($1, $2, $3, $4)
returning *;
```

Where:

- `$1` = `classId` from URL
- `$2` = `title`
- `$3` = `description`
- `$4` = `dueAt` (nullable)

Backend returns the created assignment object.

---

### 5. Expose Assignment to Students & Parents

You don’t need to insert anything extra here for students/parents; visibility comes from **queries** based on existing relationships:

- Students see assignments where:

  - They are in `enrollments` for `classrooms.id = assignments.classroom_id`.

- Parents see assignments where:

  - They are linked via `parent_child_links` → `student_id`
  - That student has `enrollments` in the class

So the **Student Dashboard** and **Parent Dashboard** will:

- Query assignments via joins on `enrollments` and `parent_child_links`.

You can add a later slice for notifications (e.g., send “New assignment posted” notifications), but it’s not required for the core slice.

---

## Resulting State

- A new row exists in `assignments` for that class.
- Teacher Class Page lists the assignment under that class.
- Students enrolled in the class can now see the assignment in their dashboard.
- Parents linked to those students can see the assignment in their child’s assignment list.
