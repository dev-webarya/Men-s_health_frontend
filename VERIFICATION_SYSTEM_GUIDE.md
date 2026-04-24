# Verification-Based Authentication System - Implementation Guide

## Overview
This document provides a complete guide to the verification-based authentication system implemented for the Men's Health Clinic platform.

## Architecture Overview

### Core Components

1. **Backend (FastAPI)**
   - Location: `backend_api_examples.py` (template provided)
   - Features:
     - User registration with `is_verified=false`
     - Login verification check
     - Admin endpoints for user management
     - JWT token-based authentication

2. **Frontend Service Layer**
   - Location: `src/services/api.js`
   - Functions:
     - `authService.register()` - Create new user account
     - `authService.login()` - Login with verification check
     - `adminService.getPatients()` - Fetch patient list
     - `adminService.getDoctors()` - Fetch doctor list
     - `adminService.verifyUser()` - Approve/reject user

3. **React Hooks**
   - Location: `src/hooks/useVerification.js`
   - Hooks:
     - `useVerification()` - Check user verification status
     - `useAdminVerification()` - Handle approve/reject
     - `useAdminUsers()` - Fetch and filter users
     - `useDashboardStats()` - Get verification statistics
     - `useAdminProfile()` - Manage admin account

## User Flow

### Registration to Login Flow
```
1. User registers → Created with is_verified=false
2. System sends verification notification
3. Admin reviews pending users
4. Admin approves/rejects user
5. User notified of approval/rejection
6. Approved user can login
7. Unapproved user gets error message
```

### Verification Statuses
- **pending**: User registered, awaiting admin review
- **approved**: Admin approved, user can login
- **rejected**: Admin rejected, user cannot login

## Files Created/Modified

### New Files Created

1. **src/modules/admin/ChangePassword.jsx**
   - Admin password change functionality
   - Password strength indicators
   - Security tips and requirements

2. **src/modules/admin/AdminDashboard.jsx**
   - System statistics dashboard
   - Verification metrics (patients/doctors)
   - Quick action buttons
   - System status monitoring
   - Recent activity log

3. **src/modules/admin/DoctorsVerification.jsx**
   - Doctor approval/rejection interface
   - Status filtering and search
   - Real-time status updates
   - Rejection reason modal

4. **src/modules/admin/PatientsVerification.jsx**
   - Patient approval/rejection interface
   - Parallel to DoctorsVerification
   - Blue-themed UI

5. **src/modules/admin/AdminProfile.jsx**
   - Admin account management
   - View and edit profile
   - Success/error messaging

6. **src/hooks/useVerification.js**
   - Custom React hooks for verification logic
   - State management for users, stats, profile

7. **src/services/api.js**
   - Centralized API communication layer
   - Axios interceptors for token handling
   - Error handling and response normalization

8. **src/components/ProtectedRoute.jsx**
   - Route protection wrappers
   - Pending verification UI
   - Admin-only route protection

9. **backend_api_examples.py**
   - FastAPI backend template
   - Complete verification implementation reference
   - Database models and schemas

### Modified Files

1. **src/routes.jsx**
   - Added routes for new admin pages
   - `/admin/profile` - Admin profile
   - `/admin/change-password` - Change password
   - `/admin/patients` - Patient verification
   - `/admin/doctors` - Doctor verification

2. **src/modules/admin/AdminLayout.jsx**
   - Updated navigation menu
   - Added new menu items for profile, password, patient/doctor verification

3. **src/components/privacy/VerificationBadge.jsx** (enhanced)
   - Added StatusBadge component
   - Support for multiple status types

4. **src/context/AuthContext.jsx** (previous changes)
   - Added `is_verified` field to user objects

5. **src/pages/auth/PatientLogin.jsx** (previous changes)
   - Added verification error handling

6. **src/pages/auth/DoctorLogin.jsx** (previous changes)
   - Added verification error handling

## API Endpoints (Backend)

### Authentication Endpoints
- `POST /register` - Create new user (is_verified=false)
- `POST /login` - Login with verification check
- `POST /logout` - Clear session

### Admin Endpoints
- `GET /admin/patients?status=pending` - Get pending patients
- `GET /admin/patients?status=approved` - Get approved patients
- `GET /admin/doctors?status=pending` - Get pending doctors
- `GET /admin/doctors?status=approved` - Get approved doctors
- `PUT /admin/verify-user/{id}` - Approve/reject user
- `GET /admin/dashboard-stats` - Get dashboard statistics
- `PUT /admin/profile` - Update admin profile
- `POST /admin/change-password` - Change admin password

## Component Usage Examples

### Using Protected Routes
```jsx
import ProtectedRoute, { AdminProtectedRoute } from './components/ProtectedRoute';

<Route element={<ProtectedRoute />}>
  <Route path="/dashboard" element={<Dashboard />} />
</Route>

<Route element={<AdminProtectedRoute />}>
  <Route path="/admin/users" element={<Users />} />
</Route>
```

### Using Verification Hooks
```jsx
import { useVerification, useAdminUsers } from './hooks/useVerification';

function MyComponent() {
  const { isVerified, loading } = useVerification();
  const { users, handleVerifyUser } = useAdminUsers('patients');
  
  // Component logic
}
```

### Using API Service
```jsx
import { authService, adminService } from './services/api.js';

// Login with verification
const response = await authService.login(email, password);
if (!response.success) {
  console.log(response.message); // "User not verified"
}

// Get pending patients
const patients = await adminService.getPatients('pending');
```

## Setup Instructions

### 1. Backend Setup (FastAPI)
```bash
# Install dependencies
pip install fastapi uvicorn sqlalchemy psycopg2-binary python-dotenv pyjwt passlib

# Create models from template (backend_api_examples.py)
# Set up PostgreSQL database
# Configure environment variables
# Run migrations
# Start server

uvicorn main:app --reload
```

### 2. Frontend Setup
```bash
# Install dependencies (already done)
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### 3. Environment Variables
```
# Frontend (.env)
VITE_API_URL=http://localhost:8000/api

# Backend (.env)
DATABASE_URL=postgresql://user:password@localhost/dbname
JWT_SECRET=your-secret-key
JWT_EXPIRATION=24
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
EMAIL_ADDRESS=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

## Integration Checklist

- [ ] Backend FastAPI server implemented
- [ ] Database setup with User and Doctor models
- [ ] JWT authentication middleware
- [ ] Email notification system
- [ ] Admin verification endpoints
- [ ] Frontend routes configured
- [ ] Protected routes tested
- [ ] Verification flow end-to-end tested
- [ ] Approval/rejection workflow tested
- [ ] Dashboard statistics tested
- [ ] Error handling tested
- [ ] UI/UX validation

## Features Implemented

### Patient/Doctor Features
- ✅ Registration with pending verification status
- ✅ Verification status badge display
- ✅ Login error messages for unverified users
- ✅ Profile view with verification status

### Admin Features
- ✅ Dashboard with verification statistics
- ✅ Patient verification/approval interface
- ✅ Doctor verification/approval interface
- ✅ Search and filter by verification status
- ✅ Bulk action support (future enhancement)
- ✅ Admin profile management
- ✅ Password change functionality
- ✅ Recent activity log
- ✅ System status monitoring

### System Features
- ✅ Protected routes for authenticated users
- ✅ Route protection for unverified users
- ✅ Admin-only route protection
- ✅ Axios interceptors for token handling
- ✅ Error response normalization
- ✅ Loading states and error handling

## Best Practices

1. **Security**
   - Never store tokens in localStorage (use httpOnly cookies if possible)
   - Validate user verification status on every sensitive operation
   - Implement rate limiting on authentication endpoints
   - Use HTTPS in production

2. **Performance**
   - Implement pagination for user lists
   - Cache dashboard statistics
   - Use debouncing for search filters
   - Lazy load admin pages

3. **User Experience**
   - Show clear error messages for verification issues
   - Provide email notification for approval/rejection
   - Display pending status with timeline
   - Allow users to check status anytime

4. **Code Quality**
   - Keep API service layer thin
   - Centralize error handling
   - Use TypeScript for type safety (future)
   - Write unit tests for hooks and services

## Troubleshooting

### Issue: Build fails with "axios not found"
**Solution**: `npm install axios`

### Issue: Protected routes not blocking unverified users
**Solution**: Check that `is_verified` field is being set correctly in AuthContext

### Issue: Admin endpoints returning 401
**Solution**: Verify JWT token is being sent in Authorization header

### Issue: Verification status not updating in real-time
**Solution**: Call `handleVerifyUser` callback after API response, or implement WebSocket for real-time updates

## Next Steps

1. **Backend Implementation**
   - Implement FastAPI endpoints based on template
   - Set up PostgreSQL database
   - Configure JWT and security middleware

2. **Email Notifications**
   - Integrate email service (SendGrid, Mailgun, etc.)
   - Send verification status change notifications
   - Send account approval/rejection emails

3. **Advanced Features**
   - Bulk verification operations
   - Verification document upload and review
   - Verification timeline/history
   - Automatic re-verification after period
   - SMS verification option

4. **Monitoring & Analytics**
   - Track verification completion times
   - Monitor approval/rejection rates
   - User funnel analysis
   - Performance metrics

## Documentation Files

- **Frontend Architecture**: This file
- **Backend Template**: `backend_api_examples.py`
- **API Service**: `src/services/api.js`
- **Custom Hooks**: `src/hooks/useVerification.js`
- **Protected Routes**: `src/components/ProtectedRoute.jsx`

## Support & Maintenance

For questions or issues:
1. Check the troubleshooting section above
2. Review component examples in DoctorsVerification/PatientsVerification
3. Refer to backend_api_examples.py for API patterns
4. Check browser console for frontend errors
5. Review server logs for backend errors

---
**Last Updated**: 2024
**Status**: Ready for Backend Implementation
