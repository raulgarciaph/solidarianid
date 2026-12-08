# GraphQL API — Request Examples

> **Base URL**: `http://localhost:3004/graphql`  
> **WebSocket URL** (subscriptions): `ws://localhost:3000/graphql`  
> **Protocol**: `graphql-ws`

---

## Authentication

Protected operations require a `Bearer` token in the HTTP header:

```http
Authorization: Bearer <accessToken>
```

The `accessToken` is returned by `userLogin` or `createUser`.

---

## Legend

| Symbol | Meaning                                                     |
| ------ | ----------------------------------------------------------- |
| 🔓     | Public — no authentication required                         |
| 🔒     | Protected — `Authorization: Bearer <token>` header required |
| 📡     | WebSocket subscription                                      |

---

## Queries

### 🔓 `getUserById` — Get a user by ID

```graphql
query GetUserById($id: ID!) {
  getUserById(id: $id) {
    id
    name {
      name
      surname
      surname2
    }
    email
    username
    birthdate
    userIconUrl
  }
}
```

**Variables:**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

### 🔒 `me` — Get the currently authenticated user

```graphql
query Me {
  me {
    id
    name {
      name
      surname
      surname2
    }
    email
    username
    birthdate
    userIconUrl
  }
}
```

> No variables. Identity is resolved from the JWT token.

---

### 🔓 `communityComments` — Get comments in a community

```graphql
query CommunityComments($communityId: ID!, $limit: Int, $offset: Int) {
  communityComments(communityId: $communityId, limit: $limit, offset: $offset) {
    id
    content
    userID
    username
    timestamp
  }
}
```

**Variables:**

```json
{
  "communityId": "550e8400-e29b-41d4-a716-446655440001",
  "limit": 20,
  "offset": 0
}
```

> `limit` defaults to `50`, `offset` defaults to `0`.

---

### 🔓 `userComments` — Get all comments made by a user

```graphql
query UserComments($userId: ID!, $limit: Int, $offset: Int) {
  userComments(userId: $userId, limit: $limit, offset: $offset) {
    id
    content
    userID
    username
    timestamp
  }
}
```

**Variables:**

```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "limit": 10,
  "offset": 0
}
```

---

## Mutations

### 🔓 `userLogin` — Log in and get an access token

```graphql
query UserLogin($input: LoginInput!) {
  userLogin(input: $input) {
    accessToken
    user {
      id
      username
      email
      name {
        name
        surname
      }
    }
  }
}
```

**Variables:**

```json
{
  "input": {
    "email": "user@example.com",
    "password": "mypassword"
  }
}
```

---

### 🔓 `createUser` — Register a new account

```graphql
mutation CreateUser($input: CreateUserInput!) {
  createUser(input: $input) {
    accessToken
    user {
      id
      username
      email
      name {
        name
        surname
        surname2
      }
      birthdate
    }
  }
}
```

**Variables:**

```json
{
  "input": {
    "name": "María",
    "surname": "García",
    "surname2": "López",
    "email": "maria@example.com",
    "username": "maria.garcia",
    "birthdate": "1995-06-15",
    "password": "securepassword123"
  }
}
```

> `surname2` is optional.

---

### 🔒 `updateUser` — Update the authenticated user's own data

```graphql
mutation UpdateUser($input: UpdateUserInput!) {
  updateUser(input: $input) {
    id
    name {
      name
      surname
      surname2
    }
    username
    birthdate
  }
}
```

**Variables:**

```json
{
  "input": {
    "username": "new.username",
    "name": "Carlos",
    "birthdate": "1990-01-20"
  }
}
```

> All fields are optional. Only the authenticated user can update their own data (identity is resolved from the JWT).  
> `username` rules: 8–40 chars, only letters, numbers, `.` and `_`.  
> `birthdate` must be ISO 8601 format (`YYYY-MM-DD`).

---

### 🔒 `sendComment` — Post a comment to a community board

```graphql
mutation SendComment($input: SendCommentInput!) {
  sendComment(input: $input) {
    id
    content
    userID
    username
    timestamp
  }
}
```

**Variables:**

```json
{
  "input": {
    "communityId": "550e8400-e29b-41d4-a716-446655440001",
    "content": "Great initiative! Looking forward to participating."
  }
}
```

> The author's user ID is resolved from the JWT — it is **not** passed in the input.  
> The operation validates that the user exists (user-service) and then publishes a `community.comment.sent` Kafka event.

---

## Subscriptions

Subscriptions require a WebSocket connection using the `graphql-ws` protocol.  
In the **Apollo Sandbox** or **Postman**, switch to WebSocket mode and connect to `ws://localhost:3000/graphql`.

---

### 🔓 📡 `communityCommentAdded` — Real-time comments in a community

```graphql
subscription CommunityCommentAdded($communityId: ID!) {
  communityCommentAdded(communityId: $communityId) {
    id
    content
    userID
    username
    timestamp
  }
}
```

**Variables:**

```json
{
  "communityId": "550e8400-e29b-41d4-a716-446655440001"
}
```

> Emits a `CommentType` event every time a new comment is posted to that community.

---

### 🔓 📡 `userCommentAdded` — Real-time comments made by a specific user

```graphql
subscription UserCommentAdded($userId: ID!) {
  userCommentAdded(userId: $userId) {
    id
    content
    userID
    username
    timestamp
  }
}
```

**Variables:**

```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000"
}
```

> Emits a `CommentType` event every time that user posts a comment in any community.

---

## End-to-end flow example

```
1. createUser  (🔓)  →  receive accessToken
2. userLogin   (🔓)  →  receive accessToken  (alternative to step 1)
3. Open WS subscription communityCommentAdded  (🔓 📡)
4. sendComment (🔒)  →  triggers the subscription event in step 3
```

---

## Response types reference

### `UserType`

| Field         | Type                | Nullable |
| ------------- | ------------------- | -------- |
| `id`          | `ID`                | No       |
| `name`        | `UserNameType`      | No       |
| `email`       | `String`            | No       |
| `username`    | `String`            | No       |
| `birthdate`   | `String` (ISO 8601) | No       |
| `userIconUrl` | `String`            | Yes      |

### `UserNameType`

| Field      | Type     | Nullable |
| ---------- | -------- | -------- |
| `name`     | `String` | No       |
| `surname`  | `String` | No       |
| `surname2` | `String` | Yes      |

### `CommentType`

| Field       | Type                | Nullable |
| ----------- | ------------------- | -------- |
| `id`        | `ID`                | No       |
| `content`   | `String`            | No       |
| `userID`    | `String`            | No       |
| `username`  | `String`            | No       |
| `timestamp` | `String` (ISO 8601) | No       |

### `UserLoginPayload`

| Field         | Type       | Nullable |
| ------------- | ---------- | -------- |
| `accessToken` | `String`   | No       |
| `user`        | `UserType` | No       |
