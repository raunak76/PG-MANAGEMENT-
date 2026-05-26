# StayEase Room Assignment & Management Walkthrough

This document outlines the architecture, database mechanics, and UI components implemented for the **Room Assignment & Management System**.

---

## 1. System Architecture & Flow

```mermaid
flowchart TD
    subgraph Admin Portal
        A[Rooms Management Page] -->|Create/Edit/Delete| B(RoomsManager Component)
        B -->|API Requests| C[/api/admin/rooms/[id]/]
        D[Student Detail Page] -->|Assign/Unassign| E(AssignRoomForm Component)
        E -->|API Request| F[/api/admin/students/[id]/]
      end

      subgraph Backend & DB
        C -->|Drizzle mutations| G[(Neon PostgreSQL Database)]
        F -->|Validation & Update| G
      end

      subgraph Resident Portal
        G -->|Dynamic Fetch| H[Student Dashboard]
      end
```

---

## 2. Implemented Features

### 🏢 A. Dynamic Room Dashboard (`/admin/rooms`)
Integrated the **Rooms Management Dashboard** inside the core rooms route [app/admin/rooms/page.tsx](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/app/admin/rooms/page.tsx), delegating state interactions to [components/admin/RoomsManager.tsx](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/components/admin/RoomsManager.tsx):
- **Metrics Summary Bar:** Instantly counts total rooms, occupied rooms, available rooms, and rooms under maintenance.
- **Dynamic Rooms Grid:** Each room card displays:
  - **Room details:** Room number, floor number, climate control (AC vs Non-AC), and sharing type.
  - **Occupants Progress Indicator:** A smooth linear visualizer illustrating `occupants/capacity` beds filled.
  - **Current Resident Roster:** Live list of names of all boarded students.
  - **Quick Action Triggers:** Pencil (Edit) and Trash (Delete) buttons embedded directly into cards.
- **Create & Edit Modals:** Popup forms allowing the admin to easily customize all variables (floor selection, sharing level, rent amounts, AC toggle, status, custom description, and custom checkboxes for modern amenities like WiFi, Balcony, attached washrooms, and study desks).

### 🏷️ B. Robust Database Mutations REST API
Built dedicated room mutation endpoints inside [app/api/admin/rooms/[id]/route.ts](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/app/api/admin/rooms/[id]/route.ts) supporting:
- **`PATCH /api/admin/rooms/[id]`**: Zod-validated data input updating room number, floors, pricing, or amenities safely.
- **`DELETE /api/admin/rooms/[id]`**: Safe deletion rules ensuring a room is **never deleted while residents are active inside it**, preventing broken foreign key relations.

### 🛡️ C. Automated Validation & Assignment Logic
Created student room allocation actions in [app/api/admin/students/[id]/route.ts](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/app/api/admin/students/[id]/route.ts) enforcing:
- **Capacity Limits:** Prevent assigning students to a room once the occupants count equals capacity (Single = 1, Double = 2, Triple = 3).
- **Maintenance Blockers:** Prevent assigning students to any room currently under maintenance.
- **State Recalculations:** Automatically sets room status to `'occupied'` when full, and resets back to `'available'` once space opens up (e.g. unboarding).
- **Clean Unassignment:** Allows admins to clear a student's room assignment (`roomId = null`) to check them out.

### 👥 D. Interactive Student Boarding UI
Upgraded the Student Detail screen [app/admin/students/[id]/page.tsx](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/app/admin/students/%5Bid%5D/page.tsx) with a **Room Boarding & Assignment card**:
- Implements the [AssignRoomForm.tsx](file:///c:/Users/Raunak%20Kumar/OneDrive/Desktop/PG%20MANAGEMENT/my-apps/components/admin/AssignRoomForm.tsx) Client Component.
- Displays full current residence parameters (climate, type, cost) or clear unboarded warning alerts.
- Provides a select dropdown containing only **assignable rooms** (rooms with open beds and not under maintenance) and an **Assign Room** action trigger.
- Provides a secondary **Unassign** button allowing rapid checkout.

### 📊 E. Seamless Statistics Sync
Because stats are queried dynamically using direct DB queries in the Admin Dashboard, assigning/unassigning residents or updating room statuses propagates immediately!

---

## 3. Visual Checks & Build Status
- **TypeScript Compiler Checks (`npx tsc --noEmit`):** Flawless build with **exit code 0** (zero warnings or errors).
- **Next.js Dev Server:** Active and running normally on `http://localhost:3000`.
