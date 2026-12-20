\# WorkSphere Database ER Diagram



```mermaid

erDiagram

&#x20;   USERS ||--o{ ORGANIZATION\_MEMBERSHIPS : joins

&#x20;   ORGANIZATIONS ||--o{ ORGANIZATION\_MEMBERSHIPS : contains

&#x20;   ORGANIZATIONS ||--o{ PROJECTS : owns

&#x20;   PROJECTS ||--o{ TASKS : contains

&#x20;   USERS ||--o{ TASKS : assigned

&#x20;   TASKS ||--o{ TASK\_COMMENTS : has

&#x20;   USERS ||--o{ TASK\_COMMENTS : writes

&#x20;   TASKS ||--o{ TASK\_ACTIVITY : tracks

&#x20;   ORGANIZATIONS ||--o{ AUDIT\_LOGS : records



&#x20;   USERS {

&#x20;       uuid id PK

&#x20;       varchar email

&#x20;   }

&#x20;   ORGANIZATIONS {

&#x20;       uuid id PK

&#x20;       varchar name

&#x20;   }

&#x20;   ORGANIZATION\_MEMBERSHIPS {

&#x20;       uuid id PK

&#x20;       uuid user\_id FK

&#x20;       uuid organization\_id FK

&#x20;       varchar role

&#x20;   }

&#x20;   PROJECTS {

&#x20;       uuid id PK

&#x20;       uuid organization\_id FK

&#x20;       varchar name

&#x20;   }

&#x20;   TASKS {

&#x20;       uuid id PK

&#x20;       uuid project\_id FK

&#x20;       uuid assigned\_to FK

&#x20;       varchar title

&#x20;       varchar status

&#x20;       integer version

&#x20;   }

&#x20;   TASK\_COMMENTS {

&#x20;       uuid id PK

&#x20;       uuid task\_id FK

&#x20;       uuid user\_id FK

&#x20;       text body

&#x20;   }

&#x20;   TASK\_ACTIVITY {

&#x20;       uuid id PK

&#x20;       uuid task\_id FK

&#x20;       uuid user\_id FK

&#x20;   }

&#x20;   AUDIT\_LOGS {

&#x20;       uuid id PK

&#x20;       uuid organization\_id FK

&#x20;       uuid user\_id FK

&#x20;   }

