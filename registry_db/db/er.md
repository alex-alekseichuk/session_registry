# ER diagram

All tables live in the `registry` schema. Custom enum types:

- `status`: `new`, `confirmed`

```mermaid
erDiagram
    admins ||--o{ days : ""
    admins ||--o{ sessions : ""
    days ||--o{ sessions : ""
    clients ||--o{ parts : ""
    sessions ||--o{ parts : ""

    admins {
        integer id PK
        text first_name
        text last_name
        text phone uq
        text org_name
        status status
        text sms_code
        timestamptz created_at
    }

    days {
        integer admin_id PK
        date date PK
    }

    sessions {
        integer admin_id PK
        date date PK
        integer start PK
        integer limit
        integer reg_num
    }

    clients {
        integer id PK
        text first_name
        text last_name
        text phone uq
        status status
        text sms_code
        timestamptz created_at
    }

    parts {
        integer client_id PK
        integer admin_id PK
        date date PK
        integer start PK
    }
```
