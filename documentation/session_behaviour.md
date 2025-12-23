## Authenticated Session Behavior (All Users)

### Goal

Ensure that every page knows **who** is logged in, **what role** they have, and **what data** to load from the database.

---

### High-Level Flow (Frontend)

On app load or route change:

1. **Check Firebase Auth**

   - Call Firebase to see if a user is currently logged in.
   - If no user → redirect to **Login/Signup** page.

2. **Get ID Token**

   - If a user exists, get their Firebase ID token:

     - `idToken = await currentUser.getIdToken()`

3. **Call Backend with Token**

   - Send a request to your backend (e.g., `/api/me`) with:

     - `Authorization: Bearer <idToken>`

---

### Backend Behavior (Basic)

When `/api/me` (or similar) is called:

1. **Verify Firebase Token**

   - Use Firebase Admin SDK to verify the ID token.
   - Extract:

     - `firebase_uid`
     - `email`

2. **Lookup App User in SQL (Supabase/Postgres)**

   - Query `app_users` by `firebase_uid`.
   - Get:

     - `id` (your internal user id)
     - `role` (`TEACHER`, `PARENT`, `STUDENT`, etc.)

3. **Load Role-Specific Profile**

   - If `role = TEACHER` → fetch `teacher_profiles` row.
   - If `role = PARENT` → fetch `parent_profiles` row.
   - If `role = STUDENT` → fetch `student_profiles` row.

4. **Return Session Context**

   - Return a JSON payload like:

     ```json
     {
       "userId": "<app_users.id>",
       "role": "TEACHER",
       "profile": { ... }
     }
     ```

   - Frontend stores this in state (e.g., React context / store).

---

### Usage in the App

- **Teacher dashboard**

  - Uses `role = TEACHER` and `userId` to load teacher classes.

- **Parent dashboard**

  - Uses `role = PARENT` to load linked children and their assignments.

- **Student dashboard**

  - Uses `role = STUDENT` to load enrolled classes and tasks.

If the backend cannot find an `app_users` row for the `firebase_uid`, you can:

- Treat the user as **not onboarded** yet
- Redirect to a **role selection / onboarding** flow

---
