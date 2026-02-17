# MuteTaxes Backend

A Node.js/Express backend application with PostgreSQL database using Prisma ORM.

## Prerequisites

- Node.js (v18 or higher)
- Docker and Docker Compose
- npm or yarn

## Quick Start

### 1. Install Dependencies

Navigate to the backend directory and install dependencies:

```bash
cd backend
npm install
```

### 2. Environment Setup

Copy the `.env.example` file to create your `.env` file:

```bash
cp .env.example .env
```

The `.env` file should contain:

```env
DATABASE_URL="postgresql://admin:password123@localhost:6543/mutetaxes_dummy"
PORT=3000
JWT_ACCESS_SECRET="your-access-token-secret-here"
JWT_REFRESH_SECRET="your-refresh-token-secret-here"
```

**Note:** The database URL uses port `6543` (not the default 5432) as configured in `docker-compose.yml`.

**Security:** The JWT secrets should be strong random strings. Generate them using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Start the Database

Start the PostgreSQL database using Docker Compose:

```bash
docker-compose up -d
```

This will:

- Start a PostgreSQL 15 database container
- Expose it on port `6543` (host) → `5432` (container)
- Create a volume for persistent data storage

Verify the database is running:

```bash
docker-compose ps
```

### 4. Set Up Database Schema

Initialize the database with schema and seed data:

```bash
# Generate Prisma client
npm run prisma:generate

# Push schema to database
npm run prisma:push

# Seed the database with initial data (creates admin user and permissions)
npm run prisma:seed
```

The seed script creates:

- An admin user (email: `admin@mutetaxes.com`, password: `secure_password_123`)
- System Administrator badge with all permissions
- 32 permission entries for various system resources

**Important:** Passwords are hashed using bcrypt before being stored in the database.

### 5. Start the Development Server

Start the development server with hot-reload:

```bash
npm run dev
```

The API server will start on `http://localhost:3000`

### 6. Access API Documentation

Open your browser and navigate to:

**Swagger UI:** http://localhost:3000/api-docs

Here you can:

- View all available API endpoints
- Test endpoints interactively
- See request/response schemas

**Authentication:**

1. Use the `/auth/login` endpoint to get your JWT tokens
2. Click the "Authorize" button in Swagger UI
3. Enter `Bearer <your_access_token>` in the authorization field
4. Now you can test protected endpoints

## Available Scripts

| Script                    | Description                                                |
| ------------------------- | ---------------------------------------------------------- |
| `npm run dev`             | Start development server with hot reload (uses nodemon)    |
| `npm run build`           | Compile TypeScript to JavaScript (outputs to `dist/`)      |
| `npm start`               | Start production server (requires `npm run build` first)   |
| `npm run prisma:generate` | Generate Prisma Client from schema                         |
| `npm run prisma:push`     | Push schema changes to database without migrations         |
| `npm run prisma:seed`     | Seed database with initial data (admin user & permissions) |
| `npm run studio`          | Open Prisma Studio at http://localhost:5555                |

## API Endpoints

### Authentication Endpoints (Public)

- `POST /auth/login` - Login and receive JWT tokens
- `POST /auth/refresh` - Refresh access token using refresh token

### Public Endpoints

- `GET /` - Health check endpoint
- `GET /permissions` - Get all permissions (no auth required)
- `GET /api-docs` - Swagger documentation UI
- `POST /users/create` - Create a new user and assign a badge (no auth required)

### Protected Endpoints (require JWT Bearer token)

#### Badge Management

- `GET /badges` - Get all badges (requires `BADGE_CREATION_READ` permission)
- `GET /badges/:id` - Get a specific badge by ID (requires `BADGE_CREATION_READ` permission)
- `POST /badges` - Create a new badge (requires `BADGE_CREATION_CREATE` permission)
- `PATCH /badges/:id` - Update an existing badge (requires `BADGE_CREATION_UPDATE` permission)
- `DELETE /badges/:id` - Delete a badge (requires `BADGE_CREATION_DELETE` permission)

**Authentication Flow:**

1. Login with email/password to get JWT tokens
2. Add `Authorization: Bearer <accessToken>` header to protected requests
3. When access token expires (15 minutes), use refresh token to get a new one

## Database Management

### Prisma Studio

To open a visual database manager:

```bash
cd backend
npx prisma studio
```

This will open Prisma Studio at `http://localhost:5555`

### Environment Variables

The application uses these environment variables (defined in `.env`):

```env
DATABASE_URL="postgresql://admin:password123@localhost:6543/mutetaxes_dummy"
PORT=3000
JWT_ACCESS_SECRET="your-secure-access-secret"
JWT_REFRESH_SECRET="your-secure-refresh-secret"
```

**Important:**

- The database URL uses port `6543` (not 5432) because that's what we expose in `docker-compose.yml`
- Never commit your `.env` file to git (it's in `.gitignore`)
- Use strong random strings for JWT secrets in production

## Project Structure

```
backend/
├── src/
│   ├── server.ts              # Main Express server
│   ├── controllers/
│   │   ├── auth.controller.ts # Authentication logic
│   │   ├── badge.controller.ts
│   │   └── user.controller.ts
│   ├── middleware/
│   │   └── authorize.ts       # JWT auth & permissions
│   └── routes/
│       ├── auth.routes.ts     # Login & refresh token
│       ├── badge.routes.ts
│       └── user.routes.ts
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Database seeding script
├── docker-compose.yml         # Database container setup
├── Dockerfile                 # Application container
├── .env                       # Environment variables (gitignored)
├── .env.example               # Environment template
└── package.json               # Dependencies and scripts
```

## Development Workflow

1. **Code Changes:** Make changes to TypeScript files in `src/`
2. **Auto-Reload:** Development server automatically restarts (via nodemon)
3. **Database Changes:**
   - Update `prisma/schema.prisma`
   - Run `npm run prisma:push` to apply changes
   - Run `npm run prisma:generate` to update Prisma Client
4. **Database Inspection:** Use `npm run studio` to view/edit data
5. **API Testing:** Use Swagger UI at http://localhost:3000/api-docs
6. **Build for Production:** Run `npm run build` to compile TypeScript

## Troubleshooting

### Port Conflicts

If you get "EADDRINUSE" errors:

```bash
# Check what's running on port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID)
Stop-Process -Id <PID> -Force
```

### Database Connection Issues

**Problem:** Cannot connect to database

**Solution:**

1. Verify Docker containers are running:

   ```bash
   docker-compose ps
   ```

2. Check container logs:

   ```bash
   docker-compose logs db
   ```

3. Restart containers:

   ```bash
   docker-compose down
   docker-compose up -d
   ```

4. Verify database URL in `.env` uses port `6543`:
   ```env
   DATABASE_URL="postgresql://admin:password123@localhost:6543/mutetaxes_dummy"
   ```

### TypeScript Compilation Errors

**Problem:** Build fails with TypeScript errors

**Solution:**

1. Check the error messages in the terminal
2. Ensure all imports are correct
3. Run `npm install` to ensure dependencies are installed
4. Clear the `dist/` folder and rebuild:
   ```bash
   rm -rf dist
   npm run build
   ```

### Prisma Client Issues

**Problem:** Prisma Client errors or type mismatches

**Solution:**

```bash
npm run prisma:generate
```

### Docker Build Fails

**Problem:** `docker-compose up -d` fails

**Solution:**

1. Ensure `npm run build` works locally first
2. Check Dockerfile for syntax errors
3. Clear Docker cache:
   ```bash
   docker-compose down
   docker system prune -a
   docker-compose up -d --build
   ```

## Testing the API

### Authentication Flow

First, login to get your JWT tokens:

```bash
# Login with admin credentials
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@mutetaxes.com",
    "password": "secure_password_123"
  }'

# Response will include:
# {
#   "success": true,
#   "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": { "id": 1, "email": "admin@mutetaxes.com", ... }
# }
```

Save the `accessToken` and use it in subsequent requests.

### Verify JWT Authentication

Test that JWT authentication is working correctly:

```bash
# 1. Try to access protected endpoint WITHOUT token (should get 401)
curl -X GET http://localhost:3000/badges

# Expected response:
# {"error":"Unauthorized","message":"Authorization header with Bearer token is required"}

# 2. Try to access with INVALID token (should get 401)
curl -X GET http://localhost:3000/badges \
  -H "Authorization: Bearer invalid-token"

# Expected response:
# {"error":"Unauthorized","message":"Invalid or expired access token"}

# 3. Access with VALID token (should work)
curl -X GET http://localhost:3000/badges \
  -H "Authorization: Bearer <your_access_token>"

# Expected: List of all badges
```

### Refresh Access Token

When your access token expires (after 15 minutes):

```bash
curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "<your_refresh_token>"
  }'

# Response:
# {
#   "success": true,
#   "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
# }
```

### Using Swagger UI

1. Start the server: `npm run dev`
2. Open http://localhost:3000/api-docs
3. Login using the `/auth/login` endpoint:
   - Click on the endpoint
   - Try it out
   - Enter credentials: `admin@mutetaxes.com` / `secure_password_123`
   - Execute and copy the `accessToken` from the response
4. Click the "Authorize" button (top right)
5. Enter `Bearer <your_access_token>` (include the word "Bearer" and a space)
6. Click "Authorize" and "Close"
7. Now you can test any protected endpoint

### Using cURL

```bash
# Health check
curl http://localhost:3000/

# Get all permissions
curl http://localhost:3000/permissions

# Login to get JWT tokens
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@mutetaxes.com",
    "password": "secure_password_123"
  }'

# Save the accessToken from the response, then use it in protected endpoints:

# Get all badges (with JWT auth)
curl -X GET http://localhost:3000/badges \
  -H "Authorization: Bearer <your_access_token>"

# Get a specific badge by ID
curl -X GET http://localhost:3000/badges/1 \
  -H "Authorization: Bearer <your_access_token>"

# Create a badge
curl -X POST http://localhost:3000/badges \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_access_token>" \
  -d '{
    "name": "content-editor",
    "displayName": "Content Editor",
    "color": "#10B981",
    "permissionIds": [1, 2, 3]
  }'

# Update a badge
curl -X PATCH http://localhost:3000/badges/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_access_token>" \
  -d '{
    "displayName": "Senior Content Editor",
    "color": "#8B5CF6"
  }'

# Delete a badge
curl -X DELETE http://localhost:3000/badges/2 \
  -H "Authorization: Bearer <your_access_token>"

# Refresh your access token when it expires
curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "<your_refresh_token>"
  }'
```

### Using Postman

1. **Login:**
   - Create a POST request to `http://localhost:3000/auth/login`
   - Set body to JSON:
     ```json
     {
       "email": "admin@mutetaxes.com",
       "password": "secure_password_123"
     }
     ```
   - Send and copy the `accessToken` from response

2. **Use Token for Protected Endpoints:**
   - Create a new request (e.g., GET `http://localhost:3000/badges`)
   - Go to "Authorization" tab
   - Select "Bearer Token" type
   - Paste your access token
   - Send request

3. **Save Token as Variable (Optional):**
   - In Postman, create an environment
   - Add a variable `accessToken`
   - Use test script in login request to auto-save token:
     ```javascript
     pm.environment.set("accessToken", pm.response.json().accessToken);
     ```
   - Use `{{accessToken}}` in Authorization header

## Admin User Credentials

After running `npm run prisma:seed`, an admin user is created:

- **Email:** `admin@mutetaxes.com`
- **Password:** `secure_password_123`
- **Name:** Super Admin
- **Badge:** System Administrator
- **Permissions:** All 32 permissions (full access)

**Important:** Change the admin password in production!

### Login Flow:

```bash
# 1. Login to get tokens
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@mutetaxes.com","password":"secure_password_123"}'

# 2. Use the accessToken in Authorization header
curl -X GET http://localhost:3000/badges \
  -H "Authorization: Bearer <your_access_token>"
```
