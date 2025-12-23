# Product Requirements Document

## Introduction

.

## Target User

Elementary teachers, school organizations, parents, students

## PRFAQ

PRFAQ

## Scope/Requirements

- User authentication with role-based access (teacher, parent, student, admin)
- Teachers can operate independently without joining an organization
- Teachers can create classes
- Teachers can create and publish assignments
- Students can view and submit assignments
- Parents can view assignments and due dates
- Parents and students will get reminders for due dates
- Teachers can invite students and parents via invite links or codes
- Teachers can message parents in a contextual thread
- System sends notifications for assignments, reminders, and messages
- Calendar view auto-populated from assignments

### Organization Support (Optional)

- Teacher can create an organization
- Teacher can join an organization via invite code
- Organization roles: Owner, Admin, Teacher
- Classes remain owned by teachers even when linked to organizations
- Classes can be transferred to different teachers

---

## User Stories

### Teacher

- As a teacher, I want to create a class so I can organize my students.
- As a teacher, I want to create and publish assignments so students know what to work on.
- As a teacher, I want to invite parents so they can stay informed.
- As a teacher, I want to message parents about specific assignments.
- As a teacher, I want to use the app without joining an organization.
- As a teacher, I want to be able to create organization or join an existing organization.

### Parent

- As a parent, I want to see my child’s assignments so I can help them stay on track.
- As a parent, I want to set reminders and warnings for due dates.
- As a parent, I want to message the teacher with questions.

### Student

- As a student, I want to see my tasks so I know what to do.
- As a student, I want to submit my assignments online.

### Organization

- As a teacher, I want to create an organization so I can collaborate with other teachers.
- As an admin, I want to invite teachers to an organization and assign roles.

---

## Non Functional Requirements

- System must support concurrent usage by multiple teachers, parents, and students
- Role-based access control must be enforced at all times
- Assignments and submissions must load in under 2 seconds under normal usage
- Prevent file uploads over a defined size limit (e.g., 100 MB)
- Rate-limit invites and notifications per user to prevent abuse
- Data isolation between teachers and organizations must be enforced
- System must be mobile-responsive for parents and students

---

## KPIs / Metrics

- Number of active teachers
- Number of classes created
- Number of assignments created
- Parent invite acceptance rate
- Number of parent reminders set
- Daily active users (DAU)
- Average time to create an assignment
- Message response rate between teachers and parents

---

## Teacher Flow 1: First-Time Teacher Setup (Solo, No Organization)

### User Intent

“I just signed up. I want to start using this immediately.”

### UX Steps

1. Teacher signs up
2. Lands on Empty Dashboard
3. Message: “Create your first class”
4. Clicks Create Class
5. Enters:
   - Class name
   - Grade (optional)
6. Class is created
7. Redirected to class overview

### Domain / System Actions

- Create User
- Create TeacherProfile
- Create Classroom (no organizationId)
- Set teacher as teacher of class

### Why This Flow Matters

- Zero friction
- No organization decision upfront
- Teacher sees value immediately

---

## Teacher Flow 2: Create Assignment (Core Daily Flow)

### User Intent

“I want to give my class work.”

### UX Steps

1. Teacher opens dashboard
2. Clicks New Assignment
3. Selects:
   - Class
   - Title
   - Instructions
   - Due date
4. Clicks Publish
5. Sees confirmation screen

### UX Result

Assignment appears:

- On teacher dashboard
- On student task lists
- On parent dashboards
- On calendars

### Domain / System Actions

- Create Assignment
- Link to Classroom
- Trigger Notification events:
  - Students
  - Parents
- Add calendar entries

### Engineering Insight

This flow touches many entities but must feel instant.  
That’s why assignment creation is your core performance and UX focus.

---

## Teacher Flow 3: Invite Students & Parents

### User Intent

“I want students and parents in my class.”

### UX Steps

1. Teacher opens class
2. Clicks Invite
3. Chooses:
   - Student
   - Parent
4. System generates invite link/code
5. Teacher shares link
6. Parent/student accepts

### Domain / System Actions

- Create pending invite
- On accept:
  - Create StudentProfile or ParentProfile
  - Create Enrollment
  - Create ParentChildLink (if parent)

### Important Design Rule

Teacher never manually manages parent accounts.  
Invites keep this scalable.

---

## Teacher Flow 4: View Student Progress

### User Intent

“How is this student doing overall?”

### UX Steps

1. Teacher opens class
2. Clicks student name
3. Sees:
   - Assignments
   - Submission status
   - Notes
   - Optionally adds note

### Domain / System Actions

- Query assignments by class
- Query submissions by student
- Create optional Note entity

### Why This Flow Exists

Teachers think in students, not tables.  
This flow defines how your data is queried and grouped.

---

## Teacher Flow 5: Message a Parent (Contextual)

### User Intent

“I need to talk to a parent about a specific assignment.”

### UX Steps

1. Teacher opens assignment
2. Clicks “Message Parent”
3. Message thread opens
4. Teacher sends message

### Domain / System Actions

- Create MessageThread
- Link thread to:
  - Assignment
  - Student
  - Parent
- Create Message
- Notify parent

### Key Insight

Messaging is never standalone.  
It’s always contextual.

---

## Teacher Flow 6: Join an Organization

### User Intent

“My school uses this platform.”

### UX Steps

1. Teacher opens settings
2. Clicks “Join Organization”
3. Enters invite code
4. Sees org name + role
5. Accepts

### Domain / System Actions

- Create OrganizationMembership
- Assign role
- Do not move existing classes

### UX Rule

Joining an org should never feel risky.  
Teacher data stays theirs.

---

## Teacher Flow 7: Start an Organization

### User Intent

“I want to use this with my school or team.”

### UX Steps

1. Teacher opens settings
2. Clicks “Start Organization”
3. Enters org name
4. Becomes Owner
5. Organization dashboard unlocked

### Domain / System Actions

- Create Organization
- Create OrganizationMembership with role OWNER

---

## How These Flows Guide Your Engineering Decisions

From just these flows, you already know:

- Which entities are required
- Which relationships are optional
- Which actions are critical paths
- Where performance and permissions matter

This is why flows come before schema, but schema comes immediately after.

---

## Student Flows

### Student Flow 1: First-Time Student Setup (Join Class)

**User Intent:** “My teacher told me to join the class.”

**UX Steps**

1. Student opens invite link or enters invite code
2. Signs up or logs in
3. Sees confirmation: “You’re in Ms. Smith’s class”
4. Redirected to Student Home

**UX Rules**

- No organization concepts shown
- No settings required
- Minimal text, clear confirmation

**Domain / System Actions**

- Create User with role STUDENT
- Create StudentProfile
- Create Enrollment linking student to class
- Grant read access to class assignments

---

### Student Flow 2: Student Home (Daily Entry Point)

**User Intent:** “What do I need to do today?”

**UX Steps**

1. Student logs in
2. Lands on Student Dashboard
3. Sees:
   - Today’s tasks
   - Upcoming assignments
   - Simple status indicators

**UX Rules**

- Visual indicators (icons, colors)
- No grades overview by default
- No overwhelming lists

**Domain / System Actions**

- Fetch assignments by enrolled classes
- Filter by due date and submission status
- Compute task status (due, late, submitted)

---

### Student Flow 3: View Assignment

**User Intent:** “What is this assignment?”

**UX Steps**

1. Student clicks assignment
2. Sees:
   - Title
   - Instructions
   - Due date
   - Submission status

**UX Rules**

- Instructions readable at elementary level
- No parent or teacher-only metadata

**Domain / System Actions**

- Fetch Assignment
- Fetch student’s Submission (if exists)

---

### Student Flow 4: Submit Assignment

**User Intent:** “I finished my work and want to turn it in.”

**UX Steps**

1. Student clicks Submit
2. Uploads file or types response
3. Clicks Confirm
4. Sees success message

**UX Rules**

- One primary action only
- Clear confirmation
- No multi-step forms

**Domain / System Actions**

- Create Submission
- Store uploaded content
- Update submission status
- Notify teacher

---

### Student Flow 5: See Submission Status

**User Intent:** “Did I turn this in?”

**UX Steps**

1. Student opens assignment
2. Sees status:
   - Submitted
   - Late
   - Missing

**UX Rules**

- No judgment language
- Simple labels

**Domain / System Actions**

- Compute submission state based on timestamps

---

### Student Flow 6: Notifications (Passive)

**User Intent:** “I want to know when something is due.”

**UX Steps**

1. Student receives notification:
   - New assignment
   - Upcoming due date
2. Clicking notification opens assignment

**UX Rules**

- No notification configuration for students
- Controlled by teacher/parent

**Domain / System Actions**

- Trigger notification events
- Deep link to assignment

---

### Student Flow 7: Multiple Classes (If Applicable)

**User Intent:** “I have more than one class.”

**UX Steps**

1. Student dashboard groups assignments by class
2. Student can switch class filter

**UX Rules**

- Flat structure
- No nested menus

**Domain / System Actions**

- Fetch assignments by all enrollments

---

## What This Tells You as an Engineer

From student flows alone, you know:

- Student permissions are mostly read-only
- Submissions are the only write action
- Student UX must be extremely constrained
- Most logic is derived (status, filters)

This helps you:

- Simplify authorization logic
- Reduce UI complexity
- Avoid overbuilding features students don’t need

---

## Parent Flows

### Parent Flow 1: First-Time Parent Setup (Join via Invite)

**User Intent:** “My child’s teacher invited me. I want to see what’s going on.”

**UX Steps**

1. Parent opens invite link or enters invite code
2. Signs up or logs in
3. Sees confirmation:
   - Child name
   - Class name
   - Teacher name
4. Redirected to Parent Home

**UX Rules**

- No school or organization concepts shown
- Clear confirmation of which child/class they joined
- Simple language

**Domain / System Actions**

- Create User with role PARENT
- Create ParentProfile
- Create ParentChildLink
- Grant read access to child’s classes and assignments

---

### Parent Flow 2: Parent Home Dashboard (Primary Entry Point)

**User Intent:** “What does my child need to do?”

**UX Steps**

1. Parent logs in
2. Lands on Parent Dashboard
3. Sees:
   - List of children
   - Upcoming assignments (by child)
   - Alerts requiring attention

**UX Rules**

- All children visible in one place
- No clutter
- Clear deadlines

**Domain / System Actions**

- Fetch children linked to parent
- Fetch assignments for each child
- Aggregate due dates and statuses

---

### Parent Flow 3: View Assignment Details

**User Intent:** “What is this assignment and when is it due?”

**UX Steps**

1. Parent clicks an assignment
2. Sees:
   - Assignment title
   - Description
   - Due date
   - Submission status
   - Teacher notes (if visible)

**UX Rules**

- Plain language
- No grading jargon
- Clear emphasis on due date

**Domain / System Actions**

- Fetch Assignment
- Fetch student’s Submission status
- Enforce teacher-defined visibility rules

---

### Parent Flow 4: Set Reminders & Warnings (Key Differentiator)

**User Intent:** “I don’t want to forget about this.”

**UX Steps**

1. Parent opens assignment
2. Clicks Add Reminder
3. Chooses:
   - Reminder time (e.g., 1 day before)
   - Warning threshold (e.g., late)
4. Saves preferences

**UX Rules**

- Defaults provided
- Minimal configuration
- Clear confirmation

**Domain / System Actions**

- Create Reminder
- Schedule notification jobs
- Link reminder to assignment + child

---

### Parent Flow 5: Receive Notifications

**User Intent:** “I want to be notified at the right time.”

**UX Steps**

1. Parent receives:
   - Due date reminder
   - Late warning
   - Teacher message
2. Clicking notification opens relevant screen

**UX Rules**

- Notifications are actionable
- No spam
- Easy deep links

**Domain / System Actions**

- Trigger notifications
- Respect user notification preferences
- Rate-limit notifications

---

### Parent Flow 6: Message Teacher (Contextual)

**User Intent:** “I have a question about this assignment.”

**UX Steps**

1. Parent opens assignment
2. Clicks Message Teacher
3. Thread opens
4. Parent sends message

**UX Rules**

- Always contextual (never empty inbox)
- No direct teacher directory browsing

**Domain / System Actions**

- Create or fetch MessageThread
- Create Message
- Notify teacher

---

### Parent Flow 7: Multiple Children

**User Intent:** “I have more than one child.”

**UX Steps**

1. Parent dashboard lists all children
2. Assignments grouped by child
3. Calendar shows combined view

**UX Rules**

- Easy child switching
- No duplicate navigation

**Domain / System Actions**

- Aggregate assignments across ParentChildLink
- Maintain child-specific context

---

### Parent Flow 8: Notification Preferences (Optional)

**User Intent:** “I want to control how I’m notified.”

**UX Steps**

1. Parent opens settings
2. Configures:
   - Email vs push
   - Reminder defaults
3. Saves preferences

**UX Rules**

- Optional
- Sensible defaults

**Domain / System Actions**

- Update user notification preferences

---

## What This Tells You as an Engineer

From parent flows:

- Parents are read-only + reminders + messaging
- They never modify assignments
- Their value comes from aggregation + alerts
- Most logic is derived, not created

This helps:

- Keep permissions simple
- Avoid feature creep
- Optimize notification infrastructure

---

## What You Can Do Next

If you want, I can:

- Combine teacher + student + parent flows into a single system diagram
- Map these flows to API endpoints
- Help you design the notification system
- Help you write acceptance criteria per flow

Just tell me what you want next.
