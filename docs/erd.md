# Database Schema (ERD)

Generated from the Mongoose models in `server/models/` (`User`, `Community`, `Membership`, `Post`), plus planned collections from the Technical Plan (`comments`, `votes`) and **Bonus** real-time chat collections (`conversations`, `messages`).

```mermaid
erDiagram
    USERS {
        String username UK
        String email UK
        String passwordHash
        String avatarUrl
        String bio
        Date createdAt
        ObjectId _id PK
    }

    COMMUNITIES {
        String name UK
        String description
        ObjectId creatorId FK "ref: User"
        Number memberCount
        ObjectId _id PK
        Date createdAt
    }

    MEMBERSHIPS {
        ObjectId userId FK "ref: User"
        ObjectId communityId FK "ref: Community"
        Date joinedAt
        ObjectId _id PK
    }

    POSTS {
        ObjectId communityId FK "ref: Community"
        ObjectId authorId FK "ref: User"
        String title
        String body
        Number score
        Number commentCount
        String summary_text
        Date summary_generatedAt
        String status
        Date editedAt
        ObjectId _id PK
        Date createdAt
        Date updatedAt
    }

    COMMENTS_PLANNED {
        ObjectId _id PK
        ObjectId postId FK "ref: Post"
        ObjectId authorId FK "ref: User"
        ObjectId parentId FK "nullable, self-ref"
        String body
        String status "active | removed | deleted"
        Date createdAt
        Date updatedAt
    }

    VOTES_PLANNED {
        ObjectId _id PK
        ObjectId userId FK "ref: User"
        ObjectId postId FK "ref: Post"
        Number value "+1 | -1"
        Date createdAt
    }

    CONVERSATIONS_BONUS {
        ObjectId _id PK
        Array participants FK "ref: User[]"
        String participantKey UK "sorted userId pair"
        String lastMessageText
        Date lastMessageAt
        Date createdAt
    }

    MESSAGES_BONUS {
        ObjectId _id PK
        ObjectId conversationId FK "ref: Conversation"
        ObjectId senderId FK "ref: User"
        String body
        Array readBy FK "ref: User[]"
        Date createdAt
    }

    USERS ||--o{ COMMUNITIES : "creates (creatorId)"
    USERS ||--o{ MEMBERSHIPS : "joins"
    COMMUNITIES ||--o{ MEMBERSHIPS : "has members"
    USERS ||--o{ POSTS : "authors"
    COMMUNITIES ||--o{ POSTS : "contains"
    POSTS ||--o{ COMMENTS_PLANNED : "has comments"
    USERS ||--o{ COMMENTS_PLANNED : "writes"
    COMMENTS_PLANNED ||--o{ COMMENTS_PLANNED : "replies to (parentId)"
    USERS ||--o{ VOTES_PLANNED : "casts"
    POSTS ||--o{ VOTES_PLANNED : "receives"
    USERS ||--o{ CONVERSATIONS_BONUS : "participates in"
    CONVERSATIONS_BONUS ||--o{ MESSAGES_BONUS : "contains"
    USERS ||--o{ MESSAGES_BONUS : "sends"
```

## Collections and Indexes

| Collection | Status | Indexes |
| --- | --- | --- |
| `users` | Implemented (Member 1) | unique(username); unique(email); unique(username:1); unique(email:1) |
| `communities` | Implemented (Member 2) | unique(name); unique(name:1) |
| `memberships` | Implemented (Member 2) | unique(userId:1, communityId:1); (communityId:1) |
| `posts` | Implemented (Member 3 + Member 6 summary) | (communityId:1, createdAt:-1, _id:-1); (communityId:1, score:-1, _id:-1); (authorId:1); (createdAt:-1, _id:-1); (score:-1, _id:-1) |
| `comments` | Planned (Member 4, unmerged) | `(postId, createdAt)`; `(parentId)` |
| `votes` | Planned (Member 5, unmerged) | `unique(userId, postId)`; `(postId)` |
| `conversations` | Bonus (Member 6) | `unique(participantKey)`; `(participants, lastMessageAt:-1)` |
| `messages` | Bonus (Member 6) | `(conversationId, createdAt:-1, _id:-1)`; `(conversationId, readBy)` |
