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

The project includes a `.env` file with default configuration:

```env
DATABASE_URL="postgresql://admin:password123@localhost:6543/mutetaxes_dummy"
PORT=3000
```

**Note:** The database URL uses port `6543` (not the default 5432) as configured in `docker-compose.yml`.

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
- An admin user (email: `admin@mutetaxes.com`)
- System Administrator badge with all permissions
- 32 permission entries for various system resources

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

**Note:** Most endpoints require a `user-email` header. Use `admin@mutetaxes.com` for testing with full permissions.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload (uses nodemon) |
| `npm run build` | Compile TypeScript to JavaScript (outputs to `dist/`) |
| `npm start` | Start production server (requires `npm run build` first) |
| `npm run prisma:generate` | Generate Prisma Client from schema |
| `npm run prisma:push` | Push schema changes to database without migrations |
| `npm run prisma:seed` | Seed database with initial data (admin user & permissions) |
| `npm run studio` | Open Prisma Studio at http://localhost:5555 |

## API Endpoints

### Public Endpoints
- `GET /` - Health check endpoint
- `GET /permissions` - Get all permissions (no auth required)
- `GET /api-docs` - Swagger documentation UI
- `POST /users/create` - Create a new user and assign a badge (no auth required)

### Protected Endpoints (require `user-email` header)

#### Badge Management
- `GET /badges` - Get all badges (requires `BADGE_CREATION_READ` permission)
- `GET /badges/:id` - Get a specific badge by ID (requires `BADGE_CREATION_READ` permission)
- `POST /badges` - Create a new badge (requires `BADGE_CREATION_CREATE` permission)
- `PATCH /badges/:id` - Update an existing badge (requires `BADGE_CREATION_UPDATE` permission)
- `DELETE /badges/:id` - Delete a badge (requires `BADGE_CREATION_DELETE` permission)

#### Registrations
- `GET /registrations` - View all registrations (requires `REGISTRATIONS_READ`)
- `POST /registrations` - Create new registration (requires `REGISTRATIONS_CREATE`)
- `PUT /registrations/:id` - Update registration (requires `REGISTRATIONS_UPDATE`)
- `DELETE /registrations/:id` - Delete registration (requires `REGISTRATIONS_DELETE`)

#### User Management
- `GET /users` - View all users (requires `USER_MANAGEMENT_READ`)
- `POST /users` - Create new user (requires `USER_MANAGEMENT_CREATE`)
- And more... (see Swagger docs for complete list)

**Testing with admin user:**
Add this header to your requests: `user-email: admin@mutetaxes.com`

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
```

**Important:** The database URL uses port `6543` (not 5432) because that's what we expose in `docker-compose.yml`.

## Project Structure

```
backend/
├── src/
│   └── server.ts          # Main Express server
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts           # Database seeding script
├── docker-compose.yml     # Database container setup
├── Dockerfile             # Application container
└── package.json          # Dependencies and scripts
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

### Verify Middleware Protection

The middleware ensures that protected endpoints require authentication. Test it:

```bash
# 1. Try to access protected endpoint WITHOUT auth header (should get 401)
curl -X GET http://localhost:3000/badges

# Expected response:
# {"error":"Unauthorized","message":"User email header is required for API access"}

# 2. Try to access with INVALID user email (should get 401)
curl -X GET http://localhost:3000/badges \
  -H "user-email: nonexistent@example.com"

# Expected response:
# {"error":"Unauthorized","message":"User not found"}

# 3. Try to access with valid user but INSUFFICIENT permissions
# First create a user with limited permissions, then try to access badges
# Expected response:
# {"error":"Forbidden","message":"Missing required permission"}

# 4. Access with VALID user and permissions (should work)
curl -X GET http://localhost:3000/badges \
  -H "user-email: admin@mutetaxes.com"

# Expected: List of all badges
```

### Using Swagger UI

1. Start the server: `npm run dev`
2. Open http://localhost:3000/api-docs
3. Click "Authorize" or add `user-email: admin@mutetaxes.com` to request headers
4. Try any endpoint

### Using cURL

```bash
# Health check
curl http://localhost:3000/

# Get all permissions
curl http://localhost:3000/permissions

# Create a new user (PUBLIC - no auth required)
curl -X POST http://localhost:3000/users/create \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "password123",
    "name": "Test User",
    "badgeId": 1
  }'

# Test middleware protection - try to access badges without auth (should fail)
curl -X GET http://localhost:3000/badges

# Get all badges (with auth - should work)
curl -X GET http://localhost:3000/badges \
  -H "user-email: admin@mutetaxes.com"
curl -X GET http://localhost:3000/badges \
  -H "user-email: admin@mutetaxes.com"

# Get a specific badge by ID (with auth)
curl -X GET http://localhost:3000/badges/1 \
  -H "user-email: admin@mutetaxes.com"

# Create a badge (with auth)
curl -X POST http://localhost:3000/badges \
  -H "Content-Type: application/json" \
  -H "user-email: admin@mutetaxes.com" \
  -d '{
    "name": "content-editor",
    "displayName": "Content Editor",
    "color": "#10B981",
    "permissionIds": [1, 2, 3]
  }'

# Update a badge (with auth)
curl -X PATCH http://localhost:3000/badges/1 \
  -H "Content-Type: application/json" \
  -H "user-email: admin@mutetaxes.com" \
  -d '{
    "displayName": "Senior Content Editor",
    "color": "#8B5CF6"
  }'

# Delete a badge (with auth)
curl -X DELETE http://localhost:3000/badges/2 \
  -H "user-email: admin@mutetaxes.com"
```

### Using Postman

1. Import the API into Postman (or use the examples from Swagger)
2. Add header: `user-email: admin@mutetaxes.com`
3. Test endpoints

## Admin User Credentials

After running `npm run prisma:seed`, an admin user is created:

- **Email:** `admin@mutetaxes.com`
- **Name:** Admin User
- **Badge:** System Administrator
- **Permissions:** All 32 permissions (full access)

Use this email in the `user-email` header for testing.