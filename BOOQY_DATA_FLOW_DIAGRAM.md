# Booqy Data Flow Diagram (DFD)
## Smart Academic Book Exchange Platform

### Context Diagram (Level 0)

```mermaid
flowchart TD
    subgraph "External Entities"
        STUDENT[👤 PLV Student]
        ADMIN[👨‍💼 System Admin]
        EMAIL_SYS[📧 Email System]
    end
    
    subgraph "Booqy System"
        BOOQY_SYSTEM[🎯 Booqy Platform<br/>Book Exchange System]
    end
    
    %% Data Flows
    STUDENT -->|Registration Data<br/>Book Listings<br/>Borrow Requests<br/>Messages<br/>Feedback| BOOQY_SYSTEM
    BOOQY_SYSTEM -->|Book Catalog<br/>Transaction Status<br/>Notifications<br/>Chat Messages<br/>Credit Updates| STUDENT
    
    ADMIN -->|User Verification<br/>Content Moderation<br/>System Config| BOOQY_SYSTEM
    BOOQY_SYSTEM -->|User Reports<br/>System Analytics<br/>Moderation Alerts| ADMIN
    
    BOOQY_SYSTEM -->|OTP Codes<br/>Notifications<br/>Alerts| EMAIL_SYS
    EMAIL_SYS -->|Delivery Status| BOOQY_SYSTEM
    
    classDef entity fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    classDef system fill:#f3e5f5,stroke:#9c27b0,stroke-width:4px
    
    class STUDENT,ADMIN,EMAIL_SYS entity
    class BOOQY_SYSTEM system
```

---

### Level 1 DFD - Main Processes

```mermaid
flowchart TD
    %% External Entities
    STUDENT[👤 PLV Student]
    ADMIN[👨‍💼 System Admin]
    EMAIL_SYS[📧 Email System]
    
    %% Main Processes
    P1[1.0<br/>🔐 User Authentication<br/>& Registration]
    P2[2.0<br/>📚 Book Management<br/>& Catalog]
    P3[3.0<br/>🤝 Transaction<br/>Processing]
    P4[4.0<br/>💬 Communication<br/>Management]
    P5[5.0<br/>💰 Credit System<br/>& Feedback]
    P6[6.0<br/>🔔 Notification<br/>System]
    P7[7.0<br/>📊 Monitoring<br/>& Analytics]
    
    %% Data Stores
    DS1[(D1: Users)]
    DS2[(D2: Books)]
    DS3[(D3: Transactions)]
    DS4[(D4: Messages)]
    DS5[(D5: Credits)]
    DS6[(D6: Notifications)]
    
    %% Student Data Flows
    STUDENT -->|Registration Info| P1
    STUDENT -->|Book Details| P2
    STUDENT -->|Borrow Requests| P3
    STUDENT -->|Chat Messages| P4
    STUDENT -->|Ratings & Reviews| P5
    
    P1 -->|Login Status| STUDENT
    P2 -->|Available Books| STUDENT
    P3 -->|Transaction Updates| STUDENT
    P4 -->|Messages| STUDENT
    P5 -->|Credit Balance| STUDENT
    P6 -->|Notifications| STUDENT
    P7 -->|Dashboard Data| STUDENT
    
    %% Admin Data Flows
    ADMIN -->|Verification Decisions| P1
    ADMIN -->|Content Moderation| P2
    P7 -->|System Reports| ADMIN
    
    %% Email System Flows
    P1 -->|OTP Requests| EMAIL_SYS
    P6 -->|Email Notifications| EMAIL_SYS
    EMAIL_SYS -->|Delivery Status| P6
    
    %% Process to Data Store Flows
    P1 <-->|User Data| DS1
    P2 <-->|Book Data| DS2
    P3 <-->|Transaction Data| DS3
    P4 <-->|Message Data| DS4
    P5 <-->|Credit Data| DS5
    P6 <-->|Notification Data| DS6
    
    %% Inter-Process Data Flows
    P1 -->|User Authentication| P2
    P1 -->|User Authentication| P3
    P2 -->|Book Availability| P3
    P3 -->|Transaction Events| P4
    P3 -->|Transaction Events| P5
    P3 -->|Transaction Events| P6
    P5 -->|Credit Updates| P6
    P7 -->|Analytics Data| P6
    
    classDef entity fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    classDef process fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef datastore fill:#e8f5e8,stroke:#4caf50,stroke-width:2px
    
    class STUDENT,ADMIN,EMAIL_SYS entity
    class P1,P2,P3,P4,P5,P6,P7 process
    class DS1,DS2,DS3,DS4,DS5,DS6 datastore
```

---

### Level 2 DFD - User Authentication Process (1.0)

```mermaid
flowchart TD
    STUDENT[👤 PLV Student]
    ADMIN[👨‍💼 System Admin]
    EMAIL_SYS[📧 Email System]
    
    %% Sub-processes
    P1_1[1.1<br/>📝 Registration<br/>Processing]
    P1_2[1.2<br/>🔍 Email<br/>Validation]
    P1_3[1.3<br/>📧 OTP<br/>Verification]
    P1_4[1.4<br/>📄 Document<br/>Verification]
    P1_5[1.5<br/>🔐 Login<br/>Processing]
    P1_6[1.6<br/>🎯 Session<br/>Management]
    
    %% Data Stores
    DS1[(D1: Users)]
    DS1_TEMP[(D1-Temp: Pending Users)]
    DS1_SESSION[(D1-Session: User Sessions)]
    
    %% Student Flows
    STUDENT -->|Registration Data| P1_1
    STUDENT -->|Login Credentials| P1_5
    STUDENT -->|OTP Code| P1_3
    
    P1_1 -->|Registration Status| STUDENT
    P1_5 -->|Login Result| STUDENT
    P1_6 -->|Session Token| STUDENT
    
    %% Admin Flows
    ADMIN -->|Verification Decision| P1_4
    P1_4 -->|Verification Status| ADMIN
    
    %% Email System Flows
    P1_3 -->|OTP Request| EMAIL_SYS
    EMAIL_SYS -->|OTP Sent| P1_3
    
    %% Data Store Flows
    P1_1 -->|Temp User Data| DS1_TEMP
    P1_2 <-->|Email Check| DS1
    P1_3 <-->|OTP Validation| DS1_TEMP
    P1_4 <-->|Document Data| DS1_TEMP
    P1_4 -->|Verified User| DS1
    P1_5 <-->|User Credentials| DS1
    P1_6 <-->|Session Data| DS1_SESSION
    
    %% Process Flows
    P1_1 -->|Email Validation| P1_2
    P1_2 -->|Valid Email| P1_3
    P1_2 -->|Valid Email| P1_4
    P1_3 -->|OTP Verified| P1_6
    P1_4 -->|Doc Verified| P1_6
    P1_5 -->|Valid Login| P1_6
    
    classDef entity fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    classDef process fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef datastore fill:#e8f5e8,stroke:#4caf50,stroke-width:2px
    
    class STUDENT,ADMIN,EMAIL_SYS entity
    class P1_1,P1_2,P1_3,P1_4,P1_5,P1_6 process
    class DS1,DS1_TEMP,DS1_SESSION datastore
```

---

### Level 2 DFD - Transaction Processing (3.0)

```mermaid
flowchart TD
    STUDENT_B[👤 Borrower]
    STUDENT_L[👤 Lender]
    
    %% Sub-processes
    P3_1[3.1<br/>📖 Borrow Request<br/>Processing]
    P3_2[3.2<br/>💰 Credit<br/>Validation]
    P3_3[3.3<br/>👤 Lender Review<br/>& Approval]
    P3_4[3.4<br/>📦 Pickup<br/>Coordination]
    P3_5[3.5<br/>🔄 Return<br/>Processing]
    P3_6[3.6<br/>⭐ Transaction<br/>Completion]
    
    %% Data Stores
    DS2[(D2: Books)]
    DS3[(D3: Transactions)]
    DS5[(D5: Credits)]
    DS4[(D4: Messages)]
    
    %% Borrower Flows
    STUDENT_B -->|Borrow Request| P3_1
    P3_1 -->|Request Status| STUDENT_B
    P3_3 -->|Approval/Rejection| STUDENT_B
    P3_4 -->|Pickup Details| STUDENT_B
    P3_5 -->|Return Confirmation| STUDENT_B
    
    %% Lender Flows
    P3_1 -->|New Request| STUDENT_L
    STUDENT_L -->|Approval Decision| P3_3
    STUDENT_L -->|Pickup Confirmation| P3_4
    STUDENT_L -->|Return Processing| P3_5
    P3_6 -->|Completion Notice| STUDENT_L
    
    %% Data Store Flows
    P3_1 <-->|Book Availability| DS2
    P3_1 -->|New Transaction| DS3
    P3_2 <-->|Credit Check| DS5
    P3_3 <-->|Transaction Update| DS3
    P3_4 <-->|Status Update| DS3
    P3_4 -->|Chat Creation| DS4
    P3_5 <-->|Return Data| DS3
    P3_6 <-->|Final Status| DS3
    P3_6 -->|Book Available| DS2
    
    %% Process Flows
    P3_1 -->|Credit Check| P3_2
    P3_2 -->|Valid Credits| P3_3
    P3_3 -->|Approved| P3_4
    P3_4 -->|Picked Up| P3_5
    P3_5 -->|Returned| P3_6
    
    classDef entity fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    classDef process fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    classDef datastore fill:#e8f5e8,stroke:#4caf50,stroke-width:2px
    
    class STUDENT_B,STUDENT_L entity
    class P3_1,P3_2,P3_3,P3_4,P3_5,P3_6 process
    class DS2,DS3,DS4,DS5 datastore
```

---

### Data Dictionary

| Data Flow | Description | Composition |
|-----------|-------------|-------------|
| **Registration Data** | User signup information | email + password + name + student_id |
| **Book Details** | Book listing information | title + author + isbn + condition + photos + credits |
| **Borrow Request** | Request to borrow a book | book_id + message + contact + pickup_method + return_date |
| **Transaction Update** | Status changes in transactions | transaction_id + status + timestamp + notes |
| **Chat Messages** | Real-time communication | sender_id + receiver_id + message + timestamp |
| **Credit Data** | Credit balance and history | user_id + credits + transaction_type + amount + reason |
| **Notifications** | System alerts and updates | user_id + type + message + timestamp + read_status |

### Data Stores

| Store | Description | Key Fields |
|-------|-------------|------------|
| **D1: Users** | User account information | user_id, email, password_hash, name, credits, verification_status |
| **D2: Books** | Book catalog and availability | book_id, owner_id, title, author, isbn, condition, credits_required, status |
| **D3: Transactions** | Borrowing transactions | transaction_id, book_id, borrower_id, lender_id, status, dates |
| **D4: Messages** | Chat communications | message_id, transaction_id, sender_id, content, timestamp |
| **D5: Credits** | Credit balances and history | user_id, current_credits, transaction_log |
| **D6: Notifications** | System notifications | notification_id, user_id, type, message, timestamp, read |

---

### Process Specifications

#### Process 1.0: User Authentication & Registration
- **Input:** Registration data, login credentials, verification documents
- **Output:** User authentication status, session tokens
- **Logic:** Validate PLV email, process verification, manage user sessions
- **Data Stores:** Users, Pending Users, User Sessions

#### Process 2.0: Book Management & Catalog
- **Input:** Book details, search queries, availability updates
- **Output:** Book listings, search results, availability status
- **Logic:** Validate book data, manage catalog, process search filters
- **Data Stores:** Books, Users

#### Process 3.0: Transaction Processing
- **Input:** Borrow requests, approval decisions, status updates
- **Output:** Transaction status, notifications, completion confirmations
- **Logic:** Validate credits, process approvals, track transaction lifecycle
- **Data Stores:** Transactions, Books, Credits, Messages

#### Process 4.0: Communication Management
- **Input:** Chat messages, transaction events
- **Output:** Real-time messages, chat room creation
- **Logic:** Route messages, manage chat rooms, track read status
- **Data Stores:** Messages, Transactions

#### Process 5.0: Credit System & Feedback
- **Input:** Ratings, reviews, transaction outcomes
- **Output:** Credit updates, reputation scores
- **Logic:** Calculate credit changes, process feedback, update balances
- **Data Stores:** Credits, Transactions, Users

#### Process 6.0: Notification System
- **Input:** System events, user actions
- **Output:** Email notifications, in-app alerts, badge updates
- **Logic:** Generate notifications, route to appropriate channels, track delivery
- **Data Stores:** Notifications, Users

#### Process 7.0: Monitoring & Analytics
- **Input:** System activity, user behavior
- **Output:** Dashboard data, reports, analytics
- **Logic:** Aggregate data, generate insights, monitor system health
- **Data Stores:** All data stores for analysis
