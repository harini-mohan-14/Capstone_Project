# SMART WASTE MANAGEMENT SYSTEM

## Project Description

Smart Waste Management System is a MERN stack web application that allows citizens to report garbage problems in their areas and track the status of their reports. Administrators can view all submitted reports and update their collection status.

## Features

### User Features

- User registration and login
- Report garbage problems
- View personal waste reports
- Edit or delete reports while their status is Reported
- Track report status
- View Eco Points and achievement badges for collected reports
- Take the environmental awareness quiz and see the best score on this browser
- View area-wise collection schedules when schedule data is configured
- Submit a rating and feedback once for each collected report
- Secure user authentication

### Admin Features

- Admin login
- View all waste reports
- Filter reports by status
- Update report status
- Delete waste reports
- View report counts by status

## Technologies Used

- Frontend: React.js, CSS, React Router
- Backend: Node.js, Express.js
- Database: MongoDB
- ODM: Mongoose
- Authentication: JWT and bcrypt
- API Testing: Postman
- Development Tool: Visual Studio Code

## Project Structure

```text
Smart_Waste_Management/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── server.js
│   └── package.json
│
├── screenshots/
│   ├── login.png
│   ├── report-garbage.png
│   ├── my-reports.png
│   └── admin-dashboard.png
│
└── README.md
```

## Setup Instructions

### 1. Requirements

Install the following:
- Node.js
- MongoDB
- Visual Studio Code

### 2. Backend Setup

Open a terminal and run:

```bash
cd server
npm install
```

Create a `.env` file inside the server folder with these variable names:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend:

```bash
node server.js
```

Backend URL:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal and run:

```bash
cd client
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |

### Waste Reports

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/reports` | Create a waste report |
| GET | `/api/reports/my` | View own reports |
| PUT | `/api/reports/my/:id` | Update own report |
| DELETE | `/api/reports/my/:id` | Delete own report |
| GET | `/api/reports` | Admin: view all reports |
| PATCH | `/api/reports/:id/status` | Admin: update report status |
| PATCH | `/api/reports/:id/schedule` | Admin: schedule report collection |
| DELETE | `/api/reports/:id` | Admin: delete a report |

Protected endpoints require a valid JWT token.

### Collection Feedback

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/collection-feedback/mine` | View your submitted collection feedback |
| POST | `/api/collection-feedback` | Submit a rating and comment for one of your collected reports |
| GET | `/api/collection-feedback/admin` | Admin: view submitted collection feedback |

Collection feedback endpoints require a valid JWT token. A report can receive one feedback submission from its owner after its status is `Collected`.

## Eco Hub Details

The user-only Eco Hub is available from the navigation after login. It derives 10 Eco Points per currently collected report and unlocks badges at 1, 5, and 10 collected reports. Quiz attempts display their score; the best score is stored in the user's browser.

## Authenticated Sidebar

After login, users and administrators use a responsive left-side navigation. User-only links include Submit Waste Report, My Reports, and Feedback; Dashboard routes to the existing home page for users and the existing Admin Dashboard for administrators.

Report History and Waste Analytics are read-only views derived from the existing report APIs. Notifications summarize current report statuses and are not a persisted notification inbox. Profile displays the session user's account details. Collection Schedule uses the configured local schedule list; Feedback opens the existing Eco Hub feedback section. Login and registration retain the public navigation.

Area-wise schedules are configured in `client/src/data/collectionSchedules.js`. Add entries with this shape:

```js
{
  area: 'Area name',
  day: 'Monday',
  time: '7:00–9:00 AM',
  wasteTypes: ['Household']
}
```

Only verified local collection schedules should be added; the schedule list is empty until area data is supplied.

## Test Login Accounts

### User Account
- Email: `[USER_EMAIL]`
- Password: `[USER_PASSWORD]`

### Admin Account
- Email: `[ADMIN_EMAIL]`
- Password: `[ADMIN_PASSWORD]`

**Note:** Do not publish real passwords in a publicly accessible README.

## Waste Report Details

Each waste report contains:

- Area
- Landmark
- Description
- Waste Type: Household, Plastic, Construction, Other
- Status: Reported, In Progress, Collected
- Reported By
- Date

## AI-Assisted Development

The prompts below are suggested examples for documentation. They are not exact historical prompts used during development.

### 1. Backend Development

**Suggested example prompt:**

"Help me create a MERN stack backend for a Smart Waste Management System."

**What I changed or corrected:**

Organized the backend into separate models, controllers, routes and middleware. Tested the API endpoints using Postman.

### 2. Authentication and Authorization

**Suggested example prompt:**

"Help me implement JWT authentication and role-based access for users and admins."

**What I changed or corrected:**

Tested user login, admin login and protected routes. Corrected access permissions based on user roles.

### 3. Frontend Integration and Debugging

**Suggested example prompt:**

"Help me debug React frontend integration with Express APIs."

**What I changed or corrected:**

Tested API requests and corrected frontend API integration, error handling and navigation.

## AI Usage Documentation

### Suggested AI Prompts

These are suggested examples because the exact original prompts are unavailable. They are not claimed as prompts used during development.

1. **React frontend development**
   - **Suggested prompt:** "Help me build the Register, Login, Report Garbage, My Reports, and Admin Dashboard pages for my Smart Waste Management System. Follow the existing design and connect the pages to the backend using Fetch API and async/await."
   - **Purpose:** This prompt is intended to request help with React page structure, design, and backend integration.

2. **Node.js, Express, and MongoDB API development and debugging**
   - **Suggested prompt:** "Review my Node.js and Express backend with MongoDB/Mongoose. Help implement and debug the user and waste-report APIs, including validation and clear error handling. Reuse existing routes and controllers, and preserve working features."
   - **Purpose:** This prompt is intended to request help developing and debugging backend APIs.

3. **JWT authentication and role-based authorization debugging**
   - **Suggested prompt:** "Review my authentication and authorization flow. Check bcrypt password hashing, JWT validation, protected routes, User report ownership, and Admin-only access. Suggest minimal fixes and do not expose secrets."
   - **Purpose:** This prompt is intended to request help checking authentication and role permissions.

## Screenshots

The following screenshots show the main pages of the Smart Waste Management System:

1. Login Page – `screenshots/login.png`
2. Report Garbage Page – `screenshots/report-garbage.png`
3. My Reports Page – `screenshots/my-reports.png`
4. Admin Dashboard – `screenshots/admin-dashboard.png`

## Testing Results

### Frontend Checks

- ESLint (`npm run lint`): Passed.
- Production build (`npm run build`): Passed.

### Manual Backend and API Checks

The following checks were performed manually using Postman:

- MongoDB health check: Passed.
- User registration and login: Passed.
- bcrypt password hashing and JWT authentication: Passed.
- User waste-report create, view, update, and delete (CRUD): Passed.
- User report ownership and access restrictions: Passed.
- Input validation and error handling: Passed.
- Admin login: Passed (HTTP 200).
- Admin view-all and status-filter APIs: Passed (HTTP 200).
- Admin report status update and delete APIs: Passed (HTTP 200).
- User attempts to access Admin-only endpoints: Denied (HTTP 403).

### Backend Automated Tests

Backend automated tests are not configured in this project.

## Deployment Status

The application currently runs locally:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

MongoDB Atlas connectivity and production hosting remain unverified. Live deployment is pending.
