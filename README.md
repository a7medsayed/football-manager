# Football Online Manager API

A fantasy football manager system built with NestJS that allows users to manage their teams and buy players.

## Features

- **Single Login/Register Flow**: Users authenticate with email and password. New users are automatically registered.
- **Automatic Team Creation**: Upon registration, users receive a team with:
  - $5,000,000 budget
  - 20 players (3 GK, 6 DEF, 6 MID, 5 ATT)
  - Team creation happens in the background
- **Transfer Market**:
  - Filter transfers by team name, player name, and price range
  - Add/remove players from transfer list with custom asking price
  - Buy players at 95% of asking price
  - Teams must maintain 15-25 players at all times

## Tech Stack

- **Backend**: Node.js with NestJS framework
- **Database**: SQLite with TypeORM
- **Authentication**: JWT with Passport.js
- **Validation**: class-validator & class-transformer

## Setup Instructions

### Prerequisites

- Node.js (v18.18+ recommended, v20+ for best compatibility)
- npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd football-manager
```

2. Install dependencies:
```bash
npm install --legacy-peer-deps
```

3. Start the application:
```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication

#### POST `/auth`
Single endpoint for login/register. If the email doesn't exist, creates a new account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "jwt-token-here",
  "isNewUser": true
}
```

#### GET `/auth/profile`
Get current user's profile (requires authentication).

**Headers:** `Authorization: Bearer <token>`

### Teams

#### GET `/teams/my-team`
Get current user's team with all players.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "id": "team-uuid",
  "name": "FC United 1234",
  "budget": 5000000,
  "totalPlayers": 20,
  "players": [
    {
      "id": "player-uuid",
      "name": "John Smith",
      "country": "Brazil",
      "age": 25,
      "position": "Midfielder",
      "marketValue": 1000000
    }
  ]
}
```

### Transfers

#### GET `/transfers`
Get all players on the transfer list with optional filters.

**Query Parameters:**
- `teamName` - Filter by team name (partial match)
- `playerName` - Filter by player name (partial match)
- `minPrice` - Minimum asking price
- `maxPrice` - Maximum asking price

**Example:** `GET /transfers?playerName=John&minPrice=500000&maxPrice=1500000`

#### POST `/transfers/list`
Add a player to the transfer list.

**Request Body:**
```json
{
  "playerId": "player-uuid",
  "askingPrice": 1500000
}
```

#### DELETE `/transfers/list/:playerId`
Remove a player from the transfer list.

#### POST `/transfers/buy`
Buy a player from the transfer market (pays 95% of asking price).

**Request Body:**
```json
{
  "transferId": "transfer-uuid"
}
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `JWT_SECRET` | Secret for JWT signing | football-manager-secret-key |

## Database

The application uses SQLite for simplicity. The database file `football-manager.db` is created automatically in the project root when the application starts.

## Time Report

| Section | Time Spent | Description |
|---------|------------|-------------|
| Project Setup | 15 min | Initialize NestJS, install dependencies |
| Database Entities | 20 min | Design and create User, Team, Player, Transfer entities |
| Authentication Module | 25 min | JWT strategy, single login/register flow |
| Teams Module | 20 min | Team creation with background processing, player generation |
| Transfer Market | 30 min | Filtering, add/remove from list, buy functionality with validations |
| Documentation | 10 min | README with setup instructions and API documentation |
| **Total** | **~2 hours** | |

## Project Structure

```
src/
├── auth/
│   ├── auth.controller.ts    # Auth endpoints
│   ├── auth.service.ts       # Auth business logic
│   ├── auth.module.ts        # Auth module config
│   ├── jwt.strategy.ts       # JWT authentication strategy
│   └── dto/
│       └── auth.dto.ts       # Auth DTOs
├── teams/
│   ├── teams.controller.ts   # Team endpoints
│   ├── teams.service.ts      # Team business logic (incl. background creation)
│   └── teams.module.ts       # Teams module config
├── transfers/
│   ├── transfers.controller.ts  # Transfer market endpoints
│   ├── transfers.service.ts     # Transfer business logic
│   ├── transfers.module.ts      # Transfers module config
│   └── dto/
│       └── transfer.dto.ts      # Transfer DTOs
├── entities/
│   ├── user.entity.ts        # User entity
│   ├── team.entity.ts        # Team entity
│   ├── player.entity.ts      # Player entity
│   ├── transfer.entity.ts    # Transfer entity
│   └── index.ts              # Entity exports
├── app.module.ts             # Root module
└── main.ts                   # Application bootstrap
```

## Business Rules

1. **Player Count**: Teams must have between 15 and 25 players at all times
2. **Transfer Price**: Buyers pay 95% of the asking price
3. **Self-Purchase**: Users cannot buy their own players
4. **Budget Check**: Purchases are only allowed if the buyer has sufficient budget
5. **Single Listing**: A player can only be listed once on the transfer market

## License

This project is for demonstration purposes.
