# 📚 Booqy System Architecture & Flow Diagrams

## 🏗️ System Overview

```mermaid
flowchart TD
  %% MAIN SYSTEM ARCHITECTURE
  subgraph BOOQY["🎯 BOOQY SYSTEM"]
    direction TB
    A1["🎨 Frontend<br/>(HTML/CSS/JS)<br/>Modern UI, Animations"]
    A2["⚙️ Backend<br/>(Node.js/Express)<br/>REST API, Auth, Business Logic"]
    A3["🗄️ Database<br/>(MySQL)<br/>Users, Books, Transactions"]
  end

  A1 <-->|"HTTP/REST API"| A2
  A2 <-->|"SQL Queries"| A3

  %% USER AUTHENTICATION
  subgraph AUTH["🔐 User Authentication"]
    direction TB
    B1["🏠 Landing Page"]
    B2["📝 Register Modal"]
    B3{"✅ Form Validation"}
    B4["⚙️ Create User<br/>(Hash Password, Init 100 Credits)"]
    B5{"🔍 Verification Method?"}
    B6["📧 Email OTP"]
    B7["📄 Document Upload<br/>(Admin Review)"]
    B8["🎯 Dashboard Access"]
    
    B1 -->|"Click Register"| B2
    B2 --> B3
    B3 -->|"Valid"| B4
    B4 --> B5
    B5 -->|"Email OTP"| B6
    B5 -->|"Document"| B7
    B6 --> B8
    B7 --> B8
  end

  %% BOOK MANAGEMENT
  subgraph BOOKS["📚 Book Management"]
    direction TB
    C1["➕ Add Book Button"]
    C2["📋 Book Form<br/>(Title, Author, ISBN, Condition, Image)"]
    C3["💡 Auto Credit Suggestion<br/>(Excellent: 120, Good: 100, Fair: 80)"]
    C4["💾 Save Book<br/>(Set Available Status)"]
    C5["🔄 Refresh List + Toast"]
    
    C1 --> C2 --> C3 --> C4 --> C5
  end

  %% BORROWING / LENDING
  subgraph BORROW["🤝 Borrowing & Lending"]
    direction TB
    D1["📖 Borrow Request"]
    D2{"💰 Sufficient Credits?"}
    D3["📝 Request Form<br/>(Reason, Contact, Pickup, Return Date)"]
    D4["⏳ Create Transaction<br/>(Status: Pending)"]
    D5["👤 Lender Reviews"]
    D6{"✅❌ Approve or Reject?"}
    D7["✅ Approve<br/>(Create Chat, Notify)"]
    D8["❌ Reject<br/>(Store Reason, Notify)"]
    D9["📦 Pickup<br/>(Mark as Borrowed)"]
    D10["🔄 Return & Feedback"]
    D11["⚠️ Insufficient Credits"]
    
    D1 --> D2
    D2 -->|"No"| D11
    D2 -->|"Yes"| D3 --> D4 --> D5 --> D6
    D6 -->|"Approve"| D7 --> D9 --> D10
    D6 -->|"Reject"| D8
  end

  %% CHAT SYSTEM
  subgraph CHAT["💬 Integrated Chat"]
    direction TB
    E1["✅ Transaction Approved"]
    E2["🏠 Auto-Create Chat Room<br/>(Linked to Transaction)"]
    E3["💬 Real-Time Messaging<br/>(Read Status, System Messages)"]
    E4["🚨 Report Functionality"]
    
    E1 --> E2 --> E3 --> E4
  end

  %% FEEDBACK & CREDITS
  subgraph FEEDBACK["⭐ Feedback & Credit System"]
    direction TB
    F1["📚 Book Returned"]
    F2["📝 Feedback Form<br/>(Ratings + Notes)"]
    F3["💰 Apply Credit Adjustments<br/>(Log History)"]
    F4["✅ Transaction Completed"]
    
    F1 --> F2 --> F3 --> F4
  end

  %% MONITORING, NOTIFICATIONS, PROFILE, ADMIN
  subgraph MONITOR["📊 Monitoring & Dashboard"]
    direction LR
    G1["🔄 Active Transactions"]
    G2["⏳ Pending Feedback"]
    G3["✅ Completed History"]
    G4["⚠️ Overdue Books"]
  end

  subgraph NOTIF["🔔 Notification System"]
    direction TB
    H1["⚡ Event Triggers<br/>(Request, Approve, Borrow, Return, Chat)"]
    H2["💾 Create Notification Record"]
    H3["🎯 Frontend Updates<br/>(Badge, Toast, List)"]
    H4["👆 User Clicks → Navigate"]
    
    H1 --> H2 --> H3 --> H4
  end

  subgraph PROFILE["👤 Profile & Settings"]
    direction TB
    I1["👤 Profile View<br/>(Avatar, Credits, Stats)"]
    I2["⚙️ Settings<br/>(Edit Info, Password, Notifications)"]
    I3["✅ Verification Management"]
  end

  subgraph ADMIN["🛡️ Admin & Moderation"]
    direction TB
    J1["🚨 User Report Submitted"]
    J2["📋 Admin Dashboard Alert"]
    J3["🔍 Review & Decision"]
    J4{"⚖️ Action Required?"}
    J5["⚠️ Warning"]
    J6["⏸️ Temporary Suspension"]
    J7["🚫 Permanent Ban"]
    J8["✅ No Action (Resolved)"]
    
    J1 --> J2 --> J3 --> J4
    J4 -->|"Warning"| J5
    J4 -->|"Suspend"| J6
    J4 -->|"Ban"| J7
    J4 -->|"No Action"| J8
  end

  %% SYSTEM LINKAGES & FLOW
  A1 -.->|"User Interface"| AUTH
  AUTH -.->|"Authenticated Users"| BOOKS
  BOOKS -.->|"Book Requests"| BORROW
  BORROW -.->|"Approved Requests"| CHAT
  BORROW -.->|"Completed Transactions"| FEEDBACK
  FEEDBACK -.->|"Transaction Updates"| MONITOR
  CHAT -.->|"Messages & Events"| NOTIF
  BORROW -.->|"Status Changes"| NOTIF
  BOOKS -.->|"Book Events"| NOTIF
  PROFILE -.->|"Profile Changes"| NOTIF
  NOTIF -.->|"Real-time Updates"| MONITOR
  ADMIN -.->|"Moderation Actions"| CHAT
  ADMIN -.->|"Admin Alerts"| NOTIF

  %% STYLING
  classDef systemBox fill:#e1f5fe,stroke:#0277bd,stroke-width:2px,color:#000
  classDef processBox fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px,color:#000
  classDef dataBox fill:#e8f5e8,stroke:#388e3c,stroke-width:2px,color:#000
  classDef alertBox fill:#fff3e0,stroke:#f57c00,stroke-width:2px,color:#000

  class BOOQY systemBox
  class AUTH,BOOKS,BORROW,CHAT,FEEDBACK processBox
  class MONITOR,PROFILE dataBox
  class NOTIF,ADMIN alertBox
```

---

## 🔄 Transaction State Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : Borrow Request Submitted
    
    Pending --> Approved : Lender Approves
    Pending --> Rejected : Lender Rejects
    
    Approved --> Borrowed : Physical Pickup (Lender Confirms)
    Borrowed --> Returned : Physical Return (Lender Processes)
    
    Returned --> Completed : Both Parties Submit Feedback
    
    Rejected --> [*] : End (Book Available Again)
    Completed --> [*] : End (Archive Transaction)
    
    note right of Pending
        Credit check passed
        Max 3 active borrows
    end note
    
    note right of Approved
        Chat room created
        Notifications sent
    end note
    
    note right of Borrowed
        Return countdown starts
        Book unavailable
    end note
    
    note right of Returned
        Condition assessed
        Timeliness recorded
    end note
    
    note right of Completed
        Credits updated
        Book available again
    end note
```

---

## 💰 Credit System Flow

```mermaid
flowchart TD
    START([User Action]) --> EVENT{Event Type}
    
    EVENT -->|Feedback Received| FB[Feedback Processing]
    EVENT -->|Book Returned| RT[Return Processing]
    EVENT -->|Initial Registration| REG[Set Initial Credits: 100]
    
    FB --> FB_CALC{Rating Calculation}
    FB_CALC -->|5 Stars| FB_5["+3 Credits"]
    FB_CALC -->|4 Stars| FB_4["+1 Credit"]
    FB_CALC -->|≤2 Stars| FB_2["-2 Credits"]
    
    RT --> RT_CALC{Return Assessment}
    RT_CALC -->|On Time| RT_ON["+2 Credits"]
    RT_CALC -->|Late| RT_LATE["-1 Credit/day (max -10)"]
    RT_CALC -->|Excellent Condition| RT_EX["+1 Credit"]
    RT_CALC -->|Damaged| RT_DMG["-5 Credits"]
    
    FB_5 --> UPDATE[Update User Credits]
    FB_4 --> UPDATE
    FB_2 --> UPDATE
    RT_ON --> UPDATE
    RT_LATE --> UPDATE
    RT_EX --> UPDATE
    RT_DMG --> UPDATE
    REG --> UPDATE
    
    UPDATE --> LOG[Log Credit History]
    LOG --> NOTIFY[Send Notification]
    NOTIFY --> END([Credits Updated])
    
    %% Styling
    classDef positive fill:#c8e6c9,stroke:#4caf50,stroke-width:2px
    classDef negative fill:#ffcdd2,stroke:#f44336,stroke-width:2px
    classDef neutral fill:#e3f2fd,stroke:#2196f3,stroke-width:2px
    
    class FB_5,FB_4,RT_ON,RT_EX,REG positive
    class FB_2,RT_LATE,RT_DMG negative
    class UPDATE,LOG,NOTIFY neutral
```

---

## 🔐 Security & Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as Auth API
    participant DB as Database
    participant M as Middleware
    
    Note over U,DB: Registration Process
    U->>F: Fill Registration Form
    F->>A: POST /auth/register
    A->>DB: Check Email Uniqueness
    A->>DB: Create User (Hash Password)
    A->>A: Generate JWT Token
    A->>F: Return Token + User Data
    F->>F: Store Token (localStorage)
    
    Note over U,DB: Protected Request
    U->>F: Navigate to Protected Page
    F->>A: API Request + Authorization Header
    A->>M: authenticateToken Middleware
    M->>M: Verify JWT Signature
    M->>M: Check Expiration
    
    alt Token Valid
        M->>A: Continue to Route Handler
        A->>DB: Execute Query
        A->>F: Return Data
        F->>U: Display Content
    else Token Invalid/Expired
        M->>F: 401 Unauthorized
        F->>F: Clear Stored Token
        F->>U: Redirect to Login
    end
```

---

## 📱 Real-Time Updates Flow

```mermaid
flowchart LR
    subgraph CLIENT["🎨 Frontend"]
        UI[User Interface]
        TIMER[30s Auto-Refresh Timer]
        MANUAL[Manual Refresh Button]
    end
    
    subgraph SERVER["⚙️ Backend"]
        API["/api/transactions"]
        NOTIF_API["/api/notifications"]
        EVENTS[Event Triggers]
    end
    
    subgraph DATABASE["🗄️ Database"]
        TX_TABLE[(transactions)]
        NOTIF_TABLE[(notifications)]
    end
    
    %% Auto-refresh flow
    TIMER -->|Every 30s| API
    MANUAL -->|On Click| API
    API --> TX_TABLE
    TX_TABLE --> API
    API -->|JSON Response| UI
    
    %% Notification flow
    EVENTS -->|Status Change| NOTIF_API
    NOTIF_API --> NOTIF_TABLE
    NOTIF_API -->|Badge Update| UI
    
    %% Real-time updates
    UI -->|Update All Tabs| UI
    UI -->|Update Badges| UI
    UI -->|Show Toast| UI
    
    %% Styling
    classDef frontend fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    classDef backend fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    classDef database fill:#e8f5e8,stroke:#388e3c,stroke-width:2px
    
    class CLIENT frontend
    class SERVER backend
    class DATABASE database
