# ExpenseSplit

ExpenseSplit is a full-stack shared-expense app. Create groups, invite registered members by email, record equal or custom expense splits, view member balances, and record or follow suggested settlements.

All amounts are displayed in Indian rupees (INR). Existing numeric amounts are shown as rupees without conversion.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB running locally or a MongoDB connection string

## Run locally

1. Configure the backend:

   ```powershell
   cd Backend
   Copy-Item .env.example .env
   ```

   Set strong, different values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `Backend/.env`. Update `MONGO_URI` if MongoDB is not using the local default.

2. Start the API:

   ```powershell
   npm install
   npm run dev
   ```

   The API listens on port `5001` by default. Check `http://localhost:5001/api/health`.

3. In a second terminal, start the web app:

   ```powershell
   cd Frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   Open the Vite URL shown in the terminal (configured for port `5174`). If you change the web app's origin, set the same origin in `Backend/.env` as `CLIENT_URL`.

## Main API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/groups`, `POST /api/groups`, `GET /api/groups/:groupId`
- `POST /api/groups/:groupId/members`, `DELETE /api/groups/:groupId/members/:userId`
- `GET /api/expenses/:groupId`, `POST /api/expenses/:groupId`
- `GET /api/expenses/:groupId/balances`, `GET /api/expenses/:groupId/settlements`
- `GET /api/settlements/:groupId`, `POST /api/settlements/:groupId`

Authenticated routes accept the access token returned by login or registration. The app also uses an HTTP-only refresh cookie to restore sessions. Amounts are stored and calculated to two decimal places. A member with financial history cannot be removed, and settlement amounts cannot exceed the outstanding balance between the two members.

## Checks

```powershell
cd Backend
npm test

cd ..\Frontend
npm run lint
npm run build
```
