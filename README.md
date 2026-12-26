# Backend API Documentation

This README documents the User and Captain APIs available in this backend.

**Base URL:** `http://localhost:3000`

---

# 1. User Registration API

## 1.1 Endpoint Overview

The User Registration API allows a new user to create an account by providing their first name, last name, email, and password.

During registration:

- Request data is validated using `express-validator`.
- The password is hashed using `bcrypt`.
- A new user is stored in MongoDB.
- An authentication JWT token is generated.
- The API returns the JWT token and user details.

## 1.2 API Details

| Property | Value |
|---|---|
| HTTP Method | `POST` |
| Endpoint | `/users/register` |
| Full URL | `http://localhost:3000/users/register` |
| Content-Type | `application/json` |
| Authentication | Not required |

## 1.3 Request Body

```json
{
  "fullname": {
    "firstname": "Mouli",
    "lastname": "Pati"
  },
  "email": "mouli@gmail.com",
  "password": "123456"
}
```

## 1.4 Request Parameters and Validation

| Field | Data Type | Required | Validation |
|---|---|---|---|
| `fullname` | Object | Yes | Must contain `firstname` |
| `fullname.firstname` | String | Yes | Minimum 3 characters |
| `fullname.lastname` | String | No | Optional; minimum 3 characters if provided |
| `email` | String | Yes | Must be a valid email |
| `password` | String | Yes | Minimum 6 characters |

## 1.5 Success Response

**Status Code:** `201 Created`

```json
{
  "token": "YOUR_JWT_TOKEN",
  "user": {
    "_id": "67653a8f9d1234567890abcd",
    "fullname": {
      "firstname": "Mouli",
      "lastname": "Pati"
    },
    "email": "mouli@gmail.com",
    "createdAt": "2026-12-20T10:00:00.000Z",
    "updatedAt": "2026-12-20T10:00:00.000Z"
  }
}
```

The token, MongoDB ID, and timestamps are generated dynamically. The password should not be included in the response.

## 1.6 HTTP Status Codes

| Status Code | Description |
|---|---|
| `201` | User successfully registered |
| `400` | Request validation failed |
| `500` | Unexpected server or database error |

## 1.7 How to Test Using Postman

1. Select the `POST` method.
2. Enter `http://localhost:3000/users/register`.
3. Navigate to **Body → raw → JSON**.
4. Enter the registration JSON shown above.
5. Click **Send** and check the response.

---

# 2. User Login API

## 2.1 Endpoint Overview

The User Login API authenticates an existing user using their email and password.

During login:

- Request data is validated using `express-validator`.
- The user is searched in MongoDB using their email address.
- The stored hashed password is retrieved from MongoDB.
- The entered password is compared with the stored hash using `bcrypt`.
- If the credentials are valid, a JWT authentication token is generated.
- The API returns the token and user details.

## 2.2 API Details

| Property | Value |
|---|---|
| HTTP Method | `POST` |
| Endpoint | `/users/login` |
| Full URL | `http://localhost:3000/users/login` |
| Content-Type | `application/json` |
| Authentication | Not required |

## 2.3 Request Body

```json
{
  "email": "mouli@gmail.com",
  "password": "123456"
}
```

## 2.4 Request Parameters and Validation

| Field | Data Type | Required | Validation |
|---|---|---|---|
| `email` | String | Yes | Must be a valid email |
| `password` | String | Yes | Minimum 6 characters |

The email must belong to an existing user, and the password must match the password used during registration.

## 2.5 Login Authentication Process

1. Validate the request body.
2. Find the user using `User.findOne({ email })`.
3. Retrieve the password using `.select("+password")`.
4. Compare the entered password using `user.comparePassword(password)`.
5. If the password matches, generate a JWT using `user.generateAuthToken()`.
6. Return the token and user information.

## 2.6 Success Response

**Status Code:** `200 OK`

```json
{
  "message": "Login successful",
  "token": "YOUR_JWT_TOKEN",
  "user": {
    "_id": "67653a8f9d1234567890abcd",
    "fullname": {
      "firstname": "Mouli",
      "lastname": "Pati"
    },
    "email": "mouli@gmail.com",
    "createdAt": "2026-12-20T10:00:00.000Z",
    "updatedAt": "2026-12-20T10:00:00.000Z"
  }
}
```

The response is illustrative. The token and user details are generated dynamically. The password should not be included in the response.

## 2.7 Error Responses

### Invalid Email or Password

**Status Code:** `401 Unauthorized`

```json
{
  "message": "Invalid email or password"
}
```

The same message is returned for an unknown email and an incorrect password.

### Validation Error

**Status Code:** `400 Bad Request`

```json
{
  "errors": [
    {
      "type": "field",
      "value": "invalid-email",
      "msg": "Invalid Email",
      "path": "email",
      "location": "body"
    }
  ]
}
```

## 2.8 HTTP Status Codes

| Status Code | Description |
|---|---|
| `200` | User successfully logged in |
| `400` | Request validation failed |
| `401` | Invalid email or password |
| `500` | Unexpected server or database error |

## 2.9 How to Test Using Postman

1. Select the `POST` method.
2. Enter `http://localhost:3000/users/login`.
3. Navigate to **Body → raw → JSON**.
4. Enter the registered user's email and password.
5. Click **Send**.
6. Copy the JWT token from the successful response for authenticated requests.

---

# 3. User Profile API

## 3.1 Endpoint Overview

The User Profile API retrieves the profile information of the currently authenticated user.

During the profile request:

- The client sends a JWT token.
- The `authUser` middleware extracts the token from the Authorization header or cookie.
- The token is checked against the blacklist.
- The JWT is verified using `JWT_SECRET`.
- The user is retrieved from MongoDB using the decoded user ID.
- The authenticated user is attached to `req.user`.
- The controller returns the user's profile.

## 3.2 API Details

| Property | Value |
|---|---|
| HTTP Method | `GET` |
| Endpoint | `/users/profile` |
| Full URL | `http://localhost:3000/users/profile` |
| Authentication | Required |

## 3.3 Request Headers

Send the JWT token in the Authorization header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Alternatively, the token can be sent using the `token` cookie if cookie-based authentication is configured.

## 3.4 Authentication Process

1. Send a GET request to `/users/profile`.
2. The `authUser` middleware extracts the JWT token.
3. The middleware checks whether the token exists and is not blacklisted.
4. `jwt.verify()` validates the token.
5. `User.findById()` retrieves the authenticated user.
6. The user document is attached to `req.user`.
7. `getUserProfile` returns `req.user`.

## 3.5 Success Response

**Status Code:** `200 OK`

```json
{
  "_id": "67653a8f9d1234567890abcd",
  "fullname": {
    "firstname": "Mouli",
    "lastname": "Pati"
  },
  "email": "mouli@gmail.com",
  "createdAt": "2026-12-20T10:00:00.000Z",
  "updatedAt": "2026-12-20T10:00:00.000Z"
}
```

The returned profile fields depend on the User schema and query projection.

## 3.6 Error Response

**Status Code:** `401 Unauthorized`

If the token is missing, invalid, expired, or blacklisted:

```json
{
  "message": "Unauthorized"
}
```

## 3.7 HTTP Status Codes

| Status Code | Description |
|---|---|
| `200` | User profile retrieved successfully |
| `401` | Missing, invalid, expired, or blacklisted token |
| `500` | Unexpected server or database error |

## 3.8 How to Test Using Postman

1. Select the `GET` method.
2. Enter `http://localhost:3000/users/profile`.
3. Open the **Authorization** tab.
4. Select **Bearer Token**.
5. Paste the JWT token received from login.
6. Click **Send**.
7. A valid token should return the authenticated user's profile.

---

# 4. User Logout API

## 4.1 Endpoint Overview

The User Logout API logs out the currently authenticated user and blacklists the JWT token provided in the cookie or Authorization header.

During logout:

- The JWT token is extracted from the cookie or Authorization header.
- The token is stored in the `BlacklistToken` collection in MongoDB.
- The authentication cookie is cleared.
- The authentication middleware rejects future requests that use the blacklisted token.

The blacklist schema uses a MongoDB TTL index to automatically remove blacklisted tokens after 24 hours.

## 4.2 API Details

| Property | Value |
|---|---|
| HTTP Method | `GET` |
| Endpoint | `/users/logout` |
| Full URL | `http://localhost:3000/users/logout` |
| Authentication | Required |

## 4.3 Request Headers

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Alternatively, the token can be provided through the `token` cookie.

## 4.4 Logout Authentication Process

1. Send a GET request to `/users/logout`.
2. The token is extracted from the cookie or