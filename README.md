# EasySplit

EasySplit is a MERN application for tracking shared expenses with friends or
roommates. It helps a group record who paid, calculate each person's share, see
who owes whom, and keep a history of suggested settlements. Amounts are shown
in Indian rupees (INR).

**Public repository:** [github.com/dandegowthami/EasySplit](https://github.com/dandegowthami/EasySplit)

## The problem and user workflow

Shared costs are easy to lose track of when they are split across messages,
notes, or memory. EasySplit keeps expenses and balances together:

1. Register or sign in, then create a group.
2. Add group members who already have EasySplit accounts.
3. Record an expense and choose an equal split or enter each member's exact
   share. Custom shares must add up to the expense total.
4. Review expenses, member balances, and suggested settlements.
5. Record a suggested settlement to update the group's settlement history.

## Features

- Account registration and login with show/hide password controls.
- Group creation, member management, and group expense history.
- Equal and custom expense splits, calculated to the nearest paise.
- Balance summaries and suggested settlements between members.
- Settlement history and user-level expense/settlement views.
- Input validation, authentication, and user-facing error and action feedback.
- Responsive interface for desktop and smaller screens.

## Technology

- **MongoDB** with **Mongoose** for persistent data.
- **Node.js** and **Express 5** for the REST API.
- **React 19**, **React Router**, and **Vite** for the web client.
- **Axios** for API requests.

## Application architecture

```text
Frontend (React + Vite)
  Pages and components -> auth context / Axios client -> Express REST API
                                                     |
Backend (Node.js + Express)                          |
  Routes -> middleware -> controllers -> services -> Mongoose -> MongoDB
```

The frontend is a single-page application with public, protected, and not-found
routes. The backend separates route definitions, request handling, business
logic, and MongoDB models. Browser authentication uses HTTP-only access and
refresh cookies; refresh-token hashes are stored in MongoDB, and refresh-token
rotation is atomic. Cookie-authenticated state-changing requests are checked
against the configured frontend origin.

### Main API routes

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Groups | `GET /api/groups`, `POST /api/groups`, `GET /api/groups/:groupId`, `POST /api/groups/:groupId/members`, `DELETE /api/groups/:groupId/members/:userId`, `DELETE /api/groups/:groupId` |
| Expenses | `GET /api/expenses/user`, `GET /api/expenses/:groupId`, `POST /api/expenses/:groupId`, `GET /api/expenses/:groupId/balances`, `GET /api/expenses/:groupId/settlements`, `DELETE /api/expenses/:expenseId` |
| Settlements | `GET /api/settlements/user`, `GET /api/settlements/:groupId`, `POST /api/settlements/:groupId` |

## Screenshots

### Home page

![EasySplit home page](docs/screenshots/homepage.png)

### Sign in

![EasySplit sign-in page](docs/screenshots/login.png)

### Create an account

![EasySplit registration page](docs/screenshots/register.png)

## Setup and run locally

### Prerequisites

- Node.js 20.19+ or 22.12+.
- npm.
- MongoDB running locally, or a MongoDB connection string.

### 1. Get the project

```powershell
git clone https://github.com/dandegowthami/EasySplit.git
cd EasySplit
```

### 2. Configure and start the backend

In a PowerShell terminal from the project root:

```powershell
cd Backend
Copy-Item .env.example .env
```

Edit `Backend/.env`. Set strong, different values for
`JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; update `MONGO_URI` if MongoDB is
not using the local default. Keep `.env` private and do not commit secrets.
Then install dependencies and start the API:

```powershell
npm install
npm run dev
```

The API listens on port `5001` by default. Check
`http://localhost:5001/api/health`.

### 3. Configure and start the frontend

Open a second PowerShell terminal at the project root:

```powershell
cd Frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal (the project is configured for port
`5174`). Set `CLIENT_URL` in `Backend/.env` to the exact frontend origin.
`VITE_API_URL` defaults to `http://localhost:5001/api`.

For deployments where the frontend and API are on different sites, set
`COOKIE_SAME_SITE=none` and serve both over HTTPS; the API sets `Secure`
automatically for this setting. Set `COOKIE_DOMAIN` only when both hosts share
a parent domain and need a shared cookie domain. The default
`COOKIE_SAME_SITE=strict` is suitable for local development and same-site
deployments.

## Tests and checks

Run backend tests:

```powershell
cd Backend
npm test
```

Run frontend lint and production build:

```powershell
cd Frontend
npm run lint
npm run build
```

Backend tests cover route mounting and authentication gates, authentication
sessions, expense split calculations, settlement validation, and group cleanup.
The frontend lint and build commands check the React client.

## Code0 development experience

The assessment requests use of the
[Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0).
The following are specific Code0-assisted development activities, with
verification performed against the resulting code and tests:

1. **Group cleanup and financial integrity:** Code0 helped address group and
   member cleanup behavior. The result was independently checked with backend
   regression tests covering cleanup and financial rules.
2. **Browser authentication sessions:** Code0 helped move browser sessions to
   configurable HTTP-only cookies and handle refresh-token rotation. The
   authentication session tests and API route tests were run to verify
   session and authentication behavior.
3. **Action feedback:** Code0 helped surface logout and expense-deletion
   outcomes to users. The affected frontend components and their lint/build
   checks were reviewed.

## Known limitations

- EasySplit records settlement information; it does not transfer money or
  integrate with a payment gateway.
- Members must have registered accounts before they can be added to a group.
- Members with financial history cannot be removed, and settlement amounts
  cannot exceed the outstanding balance between the two members.
- A MongoDB instance is required. No deployed application or live demo is
  currently provided.
- Route, business-logic, and frontend checks are included, but authenticated
  CRUD workflows have not been verified against a remote MongoDB deployment.

## Submission

- **GitHub repository:** [https://github.com/dandegowthami/EasySplit](https://github.com/dandegowthami/EasySplit)
- **Screenshots:** [Home page](docs/screenshots/homepage.png),
  [sign in](docs/screenshots/login.png), and
  [registration](docs/screenshots/register.png).
