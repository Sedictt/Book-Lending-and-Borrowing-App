# 📚 BOOQY - Application Flow Documentation

## 🎯 **System Overview**
Booqy is a smart academic book exchange platform for PLV students that enables secure book lending and borrowing through a credit-based system with real-time monitoring and integrated chat functionality.

---

## 🏗️ **SYSTEM ARCHITECTURE FLOWCHART**

```
┌─────────────────────────────────────────────────────────────────┐
│                        BOOQY SYSTEM                            │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (HTML/CSS/JS) ←→ Backend (Node.js/Express) ←→ MySQL  │
│                                                                 │
│  • Modern UI/UX Design     • RESTful API Endpoints    • User    │
│  • Real-time Updates       • Authentication System    • Books   │
│  • Responsive Design       • Credit Management        • Trans   │
│  • Interactive Components  • Chat System              • Chats   │
│  • Animation System        • Notification System      • Feedback│
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 **USER AUTHENTICATION FLOW**

### **Registration Process**
```
START → Landing Page
  ↓
User clicks "Register"
  ↓
Registration Modal Opens
  ↓
User fills form:
  • First Name, Last Name
  • PLV Email (@plv.edu.ph)
  • Password, Confirm Password
  • Student ID, Course, Year Level
  ↓
Form Validation:
  • Email format check
  • PLV domain validation
  • Password strength check
  • Required fields validation
  ↓
Submit Registration
  ↓
Backend Processing:
  • Check email uniqueness
  • Hash password
  • Create user record
  • Set initial credits (100)
  ↓
Verification Choice Modal:
  • Email OTP
  • Document Upload
  ↓
Verification Process:
  ├─ Email OTP: Send code → Verify → Mark verified
  └─ Document: Upload → Admin review → Mark verified
  ↓
Registration Complete → Auto Login → Dashboard
```

### **Login Process**
```
START → Landing Page
  ↓
User clicks "Login"
  ↓
Login Modal Opens
  ↓
User enters:
  • PLV Email
  • Password
  ↓
Form Validation & Submit
  ↓
Backend Authentication:
  • Verify credentials
  • Generate JWT token
  • Return user data
  ↓
Success: Store token → Load Dashboard
Failure: Show error message
```

---

## 📖 **BOOK MANAGEMENT FLOW**

### **Add Book Process**
```
Dashboard → Books Section → "Add Book" Button
  ↓
Add Book Modal Opens
  ↓
User fills book details:
  • Title, Author, ISBN
  • Edition, Course Code, Subject
  • Condition (Excellent/Good/Fair)
  • Description
  • Book Cover Image (optional)
  ↓
Credit Requirement Selection:
  • Auto-suggestion based on condition:
    - Excellent → 120 credits
    - Good → 100 credits
    - Fair → 80 credits
  • Manual override (50-500 range)
  ↓
Form Validation & Submit
  ↓
Backend Processing:
  • Validate all fields
  • Process image upload
  • Save to database
  • Set book as available
  ↓
Success: Close modal → Refresh book list → Toast notification
```

### **Edit Book Process**
```
Book Card → "Edit" Button (Owner only)
  ↓
Edit Book Modal Opens
  ↓
Form pre-populated with current data:
  • All book fields filled
  • Current image preview
  • Current credit requirements
  ↓
User modifies fields
  ↓
Smart suggestions update based on condition changes
  ↓
Submit Changes
  ↓
Backend Processing:
  • Ownership verification
  • Field validation
  • Update database record
  • Handle image replacement
  ↓
Success: Close modal → Refresh book list → Toast notification
```

### **Browse Books Process**
```
Dashboard → Books Section
  ↓
Load Available Books:
  • Fetch from database
  • Filter by availability
  • Sort by relevance
  ↓
Display Book Cards:
  • Book information
  • Credit requirements
  • Condition indicators
  • Borrow button status
  ↓
Credit Check for each book:
  ├─ Sufficient Credits: Enable borrow button
  └─ Insufficient Credits: Disable button + visual indicator
  ↓
Search & Filter Options:
  • Text search (title, author, subject)
  • Course filter
  • Condition filter
  • Credit range filter
```

---

## 🤝 **BORROWING/LENDING TRANSACTION FLOW**

### **Borrow Request Process**
```
Book Card → "Borrow" Button
  ↓
Credit Validation:
  ├─ Insufficient Credits: Show error message
  └─ Sufficient Credits: Continue
  ↓
Borrow Request Modal Opens
  ↓
User fills request form:
  • Reason for borrowing (min 10 chars)
  • Contact information
  • Address for pickup/delivery
  • Pickup method (Campus/Meetup/Delivery)
  • Preferred pickup location
  • Expected return date
  • Borrow duration (1 week - 1 month)
  ↓
Form Validation & Submit
  ↓
Backend Processing:
  • Credit requirement check
  • Active borrows limit check (max 3)
  • Create transaction record
  • Set status to 'pending'
  • Send notification to lender
  ↓
Success: Close modal → Show confirmation → Refresh books
```

### **Lender Approval Process**
```
Lender receives notification
  ↓
Navigate to Requests Section
  ↓
View Incoming Requests Tab
  ↓
Request Card displays:
  • Borrower information
  • Book details
  • Request message
  • Contact information
  • Pickup preferences
  • Duration and return date
  ↓
Lender Decision:
  ├─ APPROVE:
  │   ↓
  │   Click "Approve" → Confirmation dialog
  │   ↓
  │   Backend Processing:
  │   • Update status to 'approved'
  │   • Create chat room
  │   • Send notification to borrower
  │   • Update book availability
  │   ↓
  │   Auto-redirect to Active Chats
  │
  └─ REJECT:
      ↓
      Click "Reject" → Reason dialog
      ↓
      Backend Processing:
      • Update status to 'rejected'
      • Store rejection reason
      • Send notification to borrower
      • Keep book available
```

### **Book Pickup Process**
```
Transaction Approved → Chat Communication
  ↓
Lender and Borrower coordinate:
  • Meeting location
  • Pickup time
  • Contact details exchange
  ↓
Physical Book Exchange
  ↓
Lender marks as "Borrowed":
  • Navigate to Monitoring → Active tab
  • Find transaction
  • Click "Mark as Borrowed"
  ↓
Backend Processing:
  • Update status to 'borrowed'
  • Record pickup date
  • Start return countdown
  • Send confirmation notifications
```

### **Book Return Process**
```
Return Date Approaches → System notifications
  ↓
Physical Book Return
  ↓
Lender processes return:
  • Navigate to Monitoring → Active tab
  • Find transaction
  • Click "Process Return"
  ↓
Return Assessment Modal:
  • Book condition evaluation
  • Return timeliness check
  • Optional notes
  ↓
Submit Return Processing
  ↓
Backend Processing:
  • Update status to 'returned'
  • Record return date and condition
  • Calculate timeliness
  • Trigger feedback phase
  • Make book available again
```

---

## ⭐ **FEEDBACK & RATING SYSTEM FLOW**

### **Feedback Submission Process**
```
Transaction Status: 'returned'
  ↓
Both parties can provide feedback
  ↓
Navigate to Monitoring → Pending Feedback tab
  ↓
Feedback Form:
  • Overall rating (1-5 stars)
  • Book condition rating (1-5 stars)
  • Return timeliness rating (1-5 stars)
  • Written feedback (optional)
  ↓
Submit Feedback
  ↓
Backend Processing:
  • Store feedback record
  • Calculate credit adjustments:
    - 5-star rating: +3 credits
    - 4-star rating: +1 credit
    - 2-star or below: -2 credits
    - On-time return: +2 credits
    - Late return: -1 credit per day (max -10)
    - Excellent condition: +1 credit
    - Damaged condition: -5 credits
  • Update user credits
  • Update transaction status to 'completed'
  • Send notifications
```

---

## 💬 **INTEGRATED CHAT SYSTEM FLOW**

### **Chat Creation & Management**
```
Transaction Approved
  ↓
Auto-create chat room:
  • Link to transaction
  • Add borrower and lender
  • Send system welcome message
  ↓
Chat Interface:
  • Real-time messaging
  • Message read status
  • System milestone messages
  • Report functionality
  ↓
Message Flow:
  User types message → Submit
  ↓
  Backend Processing:
  • Store message
  • Update read status
  • Send real-time notification
  ↓
  Display in chat interface
```

### **Chat Reporting System**
```
User encounters inappropriate behavior
  ↓
Click "Report" in chat
  ↓
Report Modal:
  • Report category selection:
    - Spam
    - Harassment
    - Inappropriate content
    - Scam attempt
    - Other
  • Detailed description
  ↓
Submit Report
  ↓
Backend Processing:
  • Store report record
  • Flag for admin review
  • Notify moderation team
  • Track report status
```

---

## 📊 **MONITORING & DASHBOARD FLOW**

### **Real-Time Monitoring System**
```
User navigates to Monitoring section
  ↓
Auto-refresh system activates:
  • 30-second intervals
  • Only when section is visible
  • Silent background updates
  ↓
Four monitoring tabs:
  ├─ Active Transactions:
  │   • Status: approved, borrowed
  │   • Actions: mark borrowed, process return
  │
  ├─ Pending Feedback:
  │   • Status: returned
  │   • Actions: submit feedback
  │
  ├─ Completed:
  │   • Status: completed
  │   • View only (history)
  │
  └─ Overdue:
      • Past due date books
      • Escalation actions
```

### **Manual Refresh Process**
```
User clicks "Refresh" button
  ↓
Show loading animation (spinning icon)
  ↓
Fetch latest transaction data
  ↓
Update all tabs simultaneously:
  • Re-filter transactions for each tab
  • Re-render transaction cards
  • Update badge counts
  • Update last refresh timestamp
  ↓
Show success/error notification
  ↓
Remove loading animation
```

---

## 👤 **PROFILE MANAGEMENT FLOW**

### **Profile View Process**
```
User clicks Profile in navigation
  ↓
Load profile data:
  • User information
  • Credits balance
  • Verification status
  • Statistics (books lent, borrowed, etc.)
  ↓
Display Profile Dashboard:
  • Profile card with avatar
  • Credits display with animation
  • Verification badge
  • Activity statistics
  • Recent activity feed
```

### **Profile Settings Process**
```
Profile → Settings button
  ↓
Settings Modal:
  • Personal information editing
  • Password change
  • Verification management
  • Notification preferences
  ↓
Verification Management:
  • View current status
  • Re-verify account
  • Change verification method
  • Upload new documents
```

---

## 🔔 **NOTIFICATION SYSTEM FLOW**

### **Real-Time Notifications**
```
System Event Triggers:
  • New borrow request
  • Request approved/rejected
  • Book borrowed
  • Return reminder
  • Feedback received
  • Chat message
  ↓
Backend Processing:
  • Create notification record
  • Determine recipient
  • Set notification type and priority
  ↓
Frontend Update:
  • Update badge counts
  • Show toast notification
  • Add to notification list
  ↓
User Interaction:
  • Click notification → Navigate to relevant section
  • Mark as read → Update status
  • Clear all → Bulk status update
```

---

## 🎨 **UI/UX INTERACTION FLOWS**

### **Navigation Flow**
```
Landing Page (Unauthenticated)
  ├─ Login Modal
  ├─ Register Modal
  └─ Browse Books (limited view)

Dashboard (Authenticated)
  ├─ Home: Welcome + Quick stats
  ├─ Books: Browse, Add, Manage books
  ├─ Requests: Incoming, Outgoing, Chats
  ├─ Monitoring: Active, Feedback, Completed, Overdue
  ├─ Profile: View profile, Settings
  └─ Notifications: View all notifications
```

### **Modal System Flow**
```
Trigger Action (button click, etc.)
  ↓
Modal Opens:
  • Backdrop overlay
  • Modal content loads
  • Focus management
  • Escape key handling
  ↓
User Interaction:
  ├─ Form submission → Process → Close modal
  ├─ Cancel button → Close modal
  └─ Backdrop click → Close modal
  ↓
Modal Closes:
  • Remove from DOM
  • Restore focus
  • Update parent component if needed
```

---

## 🔄 **ERROR HANDLING & RECOVERY FLOWS**

### **Network Error Handling**
```
API Request Fails
  ↓
Error Detection:
  • Network timeout
  • Server error (5xx)
  • Client error (4xx)
  • Connection lost
  ↓
Error Response:
  • Show user-friendly error message
  • Provide retry option
  • Log error for debugging
  • Maintain app state
  ↓
Recovery Options:
  ├─ Auto-retry (for transient errors)
  ├─ Manual retry button
  └─ Fallback to cached data
```

### **Form Validation Flow**
```
User Input → Real-time Validation
  ↓
Validation Rules:
  • Required fields
  • Format validation (email, dates)
  • Length constraints
  • Custom business rules
  ↓
Validation Result:
  ├─ Valid: Green indicator, enable submit
  └─ Invalid: Red indicator, show error message
  ↓
Form Submission:
  ├─ Client-side validation passes → Submit to server
  └─ Client-side validation fails → Block submission
  ↓
Server-side Validation:
  ├─ Valid: Process request
  └─ Invalid: Return error messages
```

---

## 📈 **CREDIT SYSTEM FLOW**

### **Credit Calculation Process**
```
User Action Triggers Credit Change:
  • Feedback received
  • Book returned (on time/late)
  • Book condition assessment
  ↓
Credit Calculation Rules:
  • Feedback ratings:
    - 5 stars: +3 credits
    - 4 stars: +1 credit
    - ≤2 stars: -2 credits
  • Return timeliness:
    - On time: +2 credits
    - Late: -1 credit per day (max -10)
  • Book condition:
    - Excellent: +1 credit
    - Damaged: -5 credits
  ↓
Backend Processing:
  • Calculate total credit change
  • Update user credits (minimum 0)
  • Log credit history
  • Send notification
  ↓
Frontend Update:
  • Update credits display
  • Show credit change notification
  • Animate credit counter
```

### **Credit Requirement Enforcement**
```
User attempts to borrow book
  ↓
Credit Check:
  • Get user's current credits
  • Get book's credit requirement
  • Compare values
  ↓
Result:
  ├─ Sufficient Credits:
  │   • Enable borrow button
  │   • Allow request submission
  │   • Show green credit indicator
  │
  └─ Insufficient Credits:
      • Disable borrow button
      • Show red credit indicator
      • Display "Insufficient credits" message
      • Suggest ways to earn credits
```

---

## 🔒 **SECURITY & AUTHENTICATION FLOWS**

### **JWT Token Management**
```
User Login Success
  ↓
Server generates JWT token:
  • User ID, email, role
  • Expiration time
  • Secret key signature
  ↓
Client receives token:
  • Store in localStorage
  • Include in API headers
  • Auto-refresh before expiration
  ↓
API Request Flow:
  Request → Add Authorization header → Server validates → Response
  ↓
Token Expiration:
  • Detect expired token
  • Redirect to login
  • Clear stored data
```

### **Route Protection Flow**
```
User navigates to protected route
  ↓
Authentication Check:
  • Verify JWT token exists
  • Validate token signature
  • Check expiration
  ↓
Authorization Result:
  ├─ Valid Token: Allow access
  └─ Invalid/Missing Token: Redirect to login
  ↓
API Endpoint Protection:
  • Middleware validates token
  • Extract user information
  • Verify permissions
  • Allow/deny request
```

---

## 📱 **RESPONSIVE DESIGN FLOW**

### **Device Adaptation Process**
```
Page Load → Detect Screen Size
  ↓
CSS Media Queries Apply:
  • Mobile (≤768px): Stack layout, larger touch targets
  • Tablet (769px-1024px): Hybrid layout
  • Desktop (≥1025px): Full layout with sidebars
  ↓
Component Adjustments:
  • Navigation: Hamburger menu on mobile
  • Cards: Single column on mobile, grid on desktop
  • Modals: Full screen on mobile, centered on desktop
  • Tables: Horizontal scroll on mobile
  ↓
Touch Interactions:
  • Larger buttons on mobile
  • Swipe gestures
  • Touch-friendly spacing
```

---

## 🎯 **PERFORMANCE OPTIMIZATION FLOWS**

### **Loading Optimization**
```
Page Request
  ↓
Critical Resource Loading:
  • HTML structure
  • Critical CSS (inline)
  • Essential JavaScript
  ↓
Progressive Enhancement:
  • Non-critical CSS (external)
  • Feature JavaScript
  • Images (lazy loading)
  • Fonts (web fonts)
  ↓
Caching Strategy:
  • Static assets: Long-term cache
  • API responses: Short-term cache
  • Images: Browser cache + CDN
```

### **Real-Time Update Optimization**
```
Auto-refresh System
  ↓
Smart Refresh Logic:
  • Only refresh visible sections
  • Batch multiple updates
  • Debounce rapid changes
  ↓
Memory Management:
  • Clear intervals on page unload
  • Cleanup event listeners
  • Remove unused DOM elements
  ↓
Network Optimization:
  • Silent background requests
  • Error retry with backoff
  • Request deduplication
```

---

## 🎉 **SUCCESS STATES & COMPLETION FLOWS**

### **Transaction Completion Flow**
```
Book Successfully Returned
  ↓
Both parties submit feedback
  ↓
System Processing:
  • Calculate final credits
  • Update user profiles
  • Archive transaction
  • Generate completion certificates
  ↓
Success Notifications:
  • Transaction completed
  • Credits updated
  • Thank you messages
  • Encourage future participation
  ↓
Post-Completion:
  • Book becomes available again
  • Users can leave additional reviews
  • Transaction appears in history
  • Statistics updated
```

---

## 📋 **ADMIN & MODERATION FLOWS**

### **Content Moderation Process**
```
User Report Submitted
  ↓
Admin Dashboard Alert
  ↓
Review Process:
  • View reported content
  • Check user history
  • Assess severity
  ↓
Moderation Actions:
  ├─ Warning: Send warning message
  ├─ Temporary Suspension: Limit access
  ├─ Permanent Ban: Revoke access
  └─ No Action: Mark as resolved
  ↓
Follow-up:
  • Notify reporting user
  • Update moderation logs
  • Monitor user behavior
```

---

## 🔄 **CONTINUOUS IMPROVEMENT FLOWS**

### **Analytics & Feedback Collection**
```
User Interactions → Data Collection
  ↓
Analytics Processing:
  • User engagement metrics
  • Feature usage statistics
  • Error rate monitoring
  • Performance metrics
  ↓
Insights Generation:
  • Popular features
  • Pain points identification
  • User journey analysis
  • Conversion rates
  ↓
Improvement Planning:
  • Feature enhancement priorities
  • Bug fix scheduling
  • UX optimization opportunities
  • New feature development
```

---

## 🎯 **CONCLUSION**

This comprehensive flowchart documentation covers all major user journeys, system processes, and technical flows within the Booqy application. It serves as a complete reference for:

- **Developers**: Understanding system architecture and implementation details
- **Designers**: Mapping user experience and interaction patterns  
- **Testers**: Identifying test scenarios and edge cases
- **Stakeholders**: Visualizing business processes and user value
- **Maintainers**: Troubleshooting and system optimization

The Booqy platform successfully combines modern web technologies with intuitive user experience design to create a comprehensive book exchange ecosystem that serves the PLV academic community effectively.

---

**📚 Booqy - Smart Academic Book Exchange for PLV**  
*Connecting students through knowledge sharing*
