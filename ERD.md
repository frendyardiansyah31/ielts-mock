Berikut **final ERD MVP IELTS Reading** yang menurut saya sudah pas: cukup sederhana untuk dibangun sekarang, tetapi tidak buntu ketika kita masuk ke tipe soal seperti Matching Headings, TFNG, Summary Completion, dan Diagram/Flow Chart.

### Final ERD

```text
┌──────────────────┐
│      users       │
├──────────────────┤
│ id PK            │
│ name             │
│ email            │
│ password         │
│ role             │  admin | user
│ created_at       │
│ updated_at       │
└────────┬─────────┘
         │
         │ 1:N
         ▼
┌────────────────────────┐
│       attempts         │
├────────────────────────┤
│ id PK                  │
│ user_id FK NULL        │
│ test_id FK             │
│ started_at             │
│ expires_at             │
│ submitted_at NULL      │
│ score NULL             │
│ total_questions NULL   │
│ band_score NULL        │
│ created_at             │
│ updated_at             │
└───────────┬────────────┘
            │
            │ 1:N
            ▼
┌────────────────────────┐
│    attempt_answers     │
├────────────────────────┤
│ id PK                  │
│ attempt_id FK          │
│ question_id FK         │
│ answer JSON            │
│ is_correct NULL        │
│ created_at             │
│ updated_at             │
└────────────────────────┘


┌──────────────────┐
│      books       │
├──────────────────┤
│ id PK            │
│ name             │
│ description NULL │
│ created_at       │
│ updated_at       │
└────────┬─────────┘
         │
         │ 1:N
         ▼
┌──────────────────┐
│      tests       │
├──────────────────┤
│ id PK            │
│ book_id FK       │
│ name             │
│ description NULL │
│ created_at       │
│ updated_at       │
└────────┬─────────┘
         │
         │ 1:N
         ▼
┌──────────────────────┐
│       passages       │
├──────────────────────┤
│ id PK                │
│ test_id FK           │
│ title                │
│ content              │
│ sort_order           │
│ created_at           │
│ updated_at           │
└──────────┬───────────┘
           │
           │ 1:N
           ▼
┌──────────────────────────┐
│     question_groups      │
├──────────────────────────┤
│ id PK                    │
│ passage_id FK            │
│ type                     │
│ instructions             │
│ question_data JSON NULL  │
│ sort_order               │
│ created_at               │
│ updated_at               │
└────────────┬─────────────┘
             │
             │ 1:N
             ▼
┌──────────────────────────┐
│        questions         │
├──────────────────────────┤
│ id PK                    │
│ question_group_id FK     │
│ question_text            │
│ explanation NULL         │
│ sort_order               │
│ created_at               │
│ updated_at               │
└────────────┬─────────────┘
             │
             │ 1:N
             ▼
┌──────────────────────────┐
│         options          │
├──────────────────────────┤
│ id PK                    │
│ question_id FK           │
│ label                    │
│ option_text              │
│ is_correct               │
│ sort_order               │
│ created_at               │
│ updated_at               │
└──────────────────────────┘
```

### Relationship map

```text
User
 └── hasMany Attempts

Book
 └── hasMany Tests

Test
 ├── belongsTo Book
 ├── hasMany Passages
 └── hasMany Attempts

Passage
 └── hasMany QuestionGroups

QuestionGroup
 └── hasMany Questions

Question
 ├── belongsTo QuestionGroup
 ├── hasMany Options
 └── hasMany AttemptAnswers

Attempt
 └── hasMany AttemptAnswers

AttemptAnswer
 └── belongsTo Question
```

### Tipe soal

`question_groups.type` cukup menjadi discriminator:

```text
multiple_choice
true_false_not_given
matching_headings
summary_completion
diagram_completion
```

Kemudian `question_data` hanya dipakai ketika tipe soal membutuhkan struktur tambahan.

Contoh:

```json
{
  "headings": [
    {"key": "i", "text": "The origins of..."},
    {"key": "ii", "text": "A surprising discovery..."}
  ]
}
```

Sedangkan **jawaban user tetap di `attempt_answers.answer`**:

```json
{
  "14": "ii",
  "15": "iv",
  "16": "i"
}
```

Dengan demikian kita tidak membuat:

```text
❌ matching_headings_questions
❌ tfng_questions
❌ summary_questions
❌ diagram_questions
```

dan tidak membuat question engine yang terlalu abstrak.

### Constraint penting

Saya akan pasang beberapa constraint/index sejak awal:

```text
books
  id PK

tests
  id PK
  book_id FK → books.id

passages
  id PK
  test_id FK → tests.id

question_groups
  id PK
  passage_id FK → passages.id

questions
  id PK
  question_group_id FK → question_groups.id

options
  id PK
  question_id FK → questions.id

attempts
  id PK
  user_id FK NULL → users.id
  test_id FK → tests.id

attempt_answers
  id PK
  attempt_id FK → attempts.id
  question_id FK → questions.id
  UNIQUE(attempt_id, question_id)
```

`UNIQUE(attempt_id, question_id)` penting supaya satu attempt tidak punya dua jawaban untuk soal yang sama.

### Satu catatan desain

Saya sengaja **tidak menyimpan `correct_answer` di `questions`**.

Untuk MCQ:

```text
questions
   ↓
options
   ├── A
   ├── B ← is_correct = true
   ├── C
   └── D
```

Untuk tipe yang tidak cocok dengan options, jawaban benar berada di `question_data`.

Dengan begitu modelnya tetap:

> **common structure di relational tables, type-specific structure di JSON.**

Ini sudah cukup untuk **MVP IELTS Reading**, dan kalau nanti kita menemukan satu tipe soal yang benar-benar tidak cocok dengan model ini, baru kita evaluasi perubahan ERD. Jangan menambahkan tabel sekarang hanya untuk mengantisipasi kemungkinan tersebut.
