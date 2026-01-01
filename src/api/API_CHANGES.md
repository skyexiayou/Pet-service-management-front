# API Client Changes Summary

## Overview
This document summarizes all the API endpoint path corrections and enhancements made to the frontend API client (`api.js`) to match the backend Spring Boot implementation.

## Key Changes

### 1. Request/Response Interceptors Added
- **Request Interceptor**: Automatically adds JWT token to Authorization header
- **Response Interceptor**: Handles errors, checks token expiration, and validates responses
- **Error Handling**: Unified error handling with Chinese error messages

### 2. Authentication API Corrections

| Old Path | New Path | Method | Notes |
|----------|----------|--------|-------|
| `/auth/login` | `/login` | POST | Removed `/auth` prefix |
| `/auth/register` | `/register` | POST | Removed `/auth` prefix |
| N/A | `/captcha` | GET | Added captcha endpoint |

**Removed endpoints:**
- `/auth/current-user`
- `/auth/update`
- `/auth/change-password`

### 3. User API Corrections

| Old Path | New Path | Method | Notes |
|----------|----------|--------|-------|
| `/users/info?userId={id}` | `/users/info?userId={id}` | GET | No change |
| N/A | `/users/info?userId={id}` | PUT | Added update endpoint |
| `/users/{id}` | `/users/{id}` | GET | No change |
| N/A | `/users` | GET | Added get all users |

### 4. Pet API Corrections

| Old Path | New Path | Method | Notes |
|----------|----------|--------|-------|
| `/pets?userId={id}` | `/pets/user/{userId}` | GET | Changed query param to path param |
| N/A | `/pets/user/{userId}/page` | GET | Added pagination support |
| `/pets/{id}` | `/pets/{id}` | GET | No change |
| N/A | `/pets/{id}/detail` | GET | Added detail endpoint with service records |
| `/pets` | `/pets` | POST | No change |
| `/pets/{id}` | `/pets/{id}` | PUT | No change |

### 5. Appointment API Corrections

| Old Path | New Path | Method | Notes |
|----------|----------|--------|-------|
| `/appointments?userId={id}` | `/appointments/user/{userId}` | GET | Changed query param to path param |
| `/appointments/{id}` | `/appointments/{id}` | GET | Renamed to getAppointmentDetail |
| `/appointments` | `/appointments` | POST | No change |
| `/appointments/{id}/cancel` | `/appointments/{id}/cancel` | PUT | No change |

### 6. Order API Corrections

| Old Path | New Path | Method | Notes |
|----------|----------|--------|-------|
| `/orders?userId={id}` | `/orders/user/{userId}` | GET | Changed query param to path param |
| `/orders/{id}` | `/orders/{id}` | GET | Renamed to getOrderDetail |
| `/orders/{id}/pay` | `/orders/{id}/pay` | PUT | Changed from POST to PUT |
| N/A | `/orders/appointment` | POST | Added create order from appointment |
| N/A | `/orders/products` | POST | Added create order from products |

### 7. Service APIs Enhanced

**Beauty Service API:**
- `/beauty` - Get all beauty services
- `/beauty/{id}` - Get beauty service detail

**Foster Service API:**
- `/foster` - Get all foster services
- `/foster/{id}` - Get foster service detail

**Medical Service API:**
- `/medical` - Get all medical services
- `/medical/{id}` - Get medical service detail

### 8. Product API Added

New product API endpoints:
- `GET /products` - Get all products
- `GET /products/page` - Get products with pagination
- `GET /products/{id}` - Get product by ID
- `GET /products/type/{type}` - Get products by type
- `GET /products/type/{type}/page` - Get products by type with pagination
- `GET /products/store/{storeId}/page` - Get products by store with pagination
- `POST /products` - Create product (admin)
- `PUT /products/{id}` - Update product (admin)
- `DELETE /products/{id}` - Delete product (admin)

### 9. Leave Application API Added

New leave application API endpoints (admin only):
- `GET /leave/applications` - Get all leave applications
- `GET /leave/applications?status={status}` - Get leave applications by status
- `GET /leave/applications/{id}` - Get leave application detail
- `PUT /leave/applications/{id}/approve` - Approve leave application
- `PUT /leave/applications/{id}/reject` - Reject leave application

### 10. Utility Functions Added

New `apiUtils` export with helper functions:
- `getErrorMessage(code)` - Get Chinese error message by error code
- `isAuthenticated()` - Check if user is logged in
- `getCurrentUserInfo()` - Get current user info from localStorage
- `saveUserInfo(userInfo)` - Save user info to localStorage
- `clearAuth()` - Clear authentication data
- `getBaseUrl()` - Get API base URL

## Error Code Mapping

The following error codes are now mapped to Chinese messages:

| Code | Message |
|------|---------|
| 4 | 请先获取验证码 |
| 5 | 验证码错误 |
| 7 | 账号或密码错误 |
| 8 | 用户账户已被封禁 |
| 11 | 账号已存在 |
| 12 | 手机号已被注册 |
| 13 | 邮箱已被注册 |
| 401 | 未授权，请先登录 |
| 403 | 权限不足 |
| 404 | 请求的资源不存在 |
| 500 | 服务器内部错误 |

## Token Handling

- Token is automatically added to all requests via Authorization header
- Token expiration is detected and handled automatically
- On token expiration, user is redirected to login page
- localStorage is cleared on logout or token expiration

## Response Format

All API responses follow this format:
```javascript
{
  code: 0,           // 0 = success, other = error code
  message: "string", // Response message
  data: {}          // Response data
}
```

## Breaking Changes

?? **Important**: The following changes may require updates to existing view components:

1. **Pet API**: `getPets(userId)` → `getPetsByUserId(userId)`
2. **Appointment API**: `getAppointments(userId)` → `getAppointmentsByUserId(userId)`
3. **Order API**: `getOrders(userId)` → `getOrdersByUserId(userId)`
4. **Order API**: `getOrderById(orderId)` → `getOrderDetail(orderId)`
5. **Appointment API**: `getAppointmentById(apptId)` → `getAppointmentDetail(apptId)`
6. **Beauty API**: `getBeautyItems()` → `getBeautyServices()`

## Next Steps

View components need to be updated to use the new API method names and paths. Refer to the requirements and design documents for implementation details.
