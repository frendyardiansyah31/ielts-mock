Berikut rangkuman **M1 — Content Management** dari awal sampai kondisi terakhir. Saya buat sebagai dokumentasi teknis supaya nanti mudah dilanjutkan ke M2 tanpa kehilangan konteks.

# M1 — Content Management

## 1. Tujuan M1

Tujuan M1 adalah membangun **admin content management** untuk mengelola struktur konten IELTS Reading:

```text
Book
└── Test
    └── Passage
        └── Question Group
            └── Question
                └── Option
```

Fokusnya bukan membuat halaman ujian untuk user. M1 hanya memastikan admin bisa menyiapkan seluruh konten yang nantinya dikonsumsi oleh exam engine.

---

# 2. Struktur database yang digunakan

Schema Prisma yang sudah ada mendukung struktur:

```text
Book
 └── Test
      └── Passage
           └── QuestionGroup
                └── Question
                     └── Option
```

Relasinya:

```text
Book 1 ──── * Test
Test 1 ──── * Passage
Passage 1 ──── * QuestionGroup
QuestionGroup 1 ──── * Question
Question 1 ──── * Option
```

Selain itu:

```text
User
 └── Attempt
       └── AttemptAnswer
              └── Question
```

Ini penting karena nantinya jawaban user akan mengacu ke `Question`.

---

# 3. Keputusan arsitektur Question Group

Salah satu keputusan penting M1 adalah **tidak membuat Question Group otomatis untuk setiap Question**.

Awalnya sempat muncul pendekatan:

```text
Passage
├── Question 1
│   └── auto-created Group
├── Question 2
│   └── auto-created Group
└── Question 3
    └── auto-created Group
```

Itu tidak sesuai dengan domain IELTS.

Kemudian diperbaiki menjadi:

```text
Passage
└── Question Group
    ├── Question 1
    ├── Question 2
    └── Question 3
```

Sehingga satu group dapat berisi banyak question.

Bahkan satu passage dapat mempunyai beberapa group:

```text
Passage
├── Question Group 1
│   ├── Q1
│   ├── Q2
│   └── Q3
│
└── Question Group 2
    ├── Q4
    └── Q5
```

Dan **tidak ada unique constraint**:

```text
passageId + type
```

karena sebuah passage secara valid bisa mempunyai beberapa group dengan tipe yang sama.

---

# 4. Question Group menggunakan flexible JSON

Kita mempertahankan:

```prisma
QuestionGroup.questionData Json?
```

dan:

```prisma
Question.questionData Json?
```

Mental modelnya:

```text
QuestionGroup
├── relational data
│   ├── passageId
│   ├── type
│   ├── instructions
│   └── sortOrder
│
└── questionData
```

dan:

```text
Question
├── relational data
│   ├── questionGroupId
│   ├── questionText
│   └── sortOrder
│
└── questionData
```

Untuk Multiple Choice, `questionData` sekarang menyimpan:

```json
{
  "correctAnswer": "B"
}
```

Sedangkan options tetap menggunakan tabel `Option`.

Keputusan ini membuat schema siap diperluas ke:

```text
Multiple Choice
Matching Headings
True / False / Not Given
Summary Completion
Diagram / Flow Chart
```

tanpa membuat tabel baru untuk setiap question type.

---

# 5. CRUD Book

Kita membangun:

```text
src/app/admin/books/
├── page.tsx
├── BookForm.tsx
├── actions.ts
└── [id]/
    └── page.tsx
```

Fungsinya:

```text
Books
├── Create
├── Read
├── Update
└── Delete
```

Form menggunakan:

```tsx
useActionState();
```

dan Server Actions untuk operasi database.

---

# 6. CRUD Test

Kemudian dibuat:

```text
src/app/admin/tests/
├── page.tsx
├── actions.ts
├── TestForm.tsx
├── DeleteTestButton.tsx
└── [id]/
    └── page.tsx
```

Test memiliki relasi ke Book.

Admin dapat:

```text
Book
 ↓
Create Test
 ↓
Edit Test
 ↓
Delete Test
```

Delete Test dibuat lebih hati-hati karena Test dapat mempunyai:

```text
Passage
Attempt
```

Jadi kita tidak membuat cascade sembarangan pada level Test.

---

# 7. CRUD Passage

Kemudian dibuat:

```text
src/app/admin/passages/
├── page.tsx
├── actions.ts
├── PassageForm.tsx
├── DeletePassageButton.tsx
└── [id]/
    └── page.tsx
```

Passage mempunyai:

```text
testId
title
content
sortOrder
```

`sortOrder` digunakan untuk menentukan urutan passage.

Contoh:

```text
Passage 1
Passage 2
Passage 3
```

Pada halaman detail Passage, kita kemudian menampilkan Question Groups.

---

# 8. Admin Passage menjadi pusat pengelolaan Question

Kita memutuskan **tidak membuat standalone Question Group CRUD page**.

Bukan:

```text
/admin/question-groups
```

tetapi:

```text
/admin/passages/[id]
```

menjadi tempat mengelola group.

Alurnya:

```text
/admin/passages
       ↓
click Passage
       ↓
/admin/passages/1
       ↓
Question Groups
       ↓
Add Question Group
```

Ini lebih sesuai dengan hierarchy domain.

---

# 9. Question Group Create

Kita membuat komponen:

```text
src/app/admin/passages/[id]/
├── AddQuestionGroup.tsx
├── QuestionGroupForm.tsx
├── QuestionGroupEditor.tsx
├── QuestionEditor.tsx
└── MultipleChoiceEditor.tsx
```

Create flow:

```text
Add Question Group
       ↓
QuestionGroupForm
       ↓
QuestionGroupEditor
       ↓
QuestionEditor
       ↓
MultipleChoiceEditor
```

Admin dapat menentukan:

```text
Question type
Instructions
Group order
```

Untuk M1, question type yang benar-benar aktif baru:

```text
multiple_choice
```

---

# 10. Multiple Choice editor

`MultipleChoiceEditor` memungkinkan admin:

```text
Question
    ↓
Options
    ├── A
    ├── B
    ├── C
    └── D
    ↓
Correct answer
```

Option dibuat secara dinamis.

Admin dapat:

- tambah option
- hapus option
- mengisi option text
- menentukan correct answer

Contoh state di browser:

```json
{
  "options": [
    {
      "id": "...",
      "label": "A",
      "text": "First answer"
    },
    {
      "id": "...",
      "label": "B",
      "text": "Second answer"
    }
  ],
  "correctAnswer": "B"
}
```

State ini kemudian dikirim ke Server Action sebagai JSON melalui:

```html
<input type="hidden" name="questions" value="{JSON.stringify(questions)}" />
```

---

# 11. Create Question Group menggunakan transaction

Saat Save:

```text
React form
 ↓
Server Action
 ↓
validate input
 ↓
Prisma transaction
```

Di dalam transaction:

```text
create QuestionGroup
       ↓
create Question 1
       ↓
create Options
       ↓
create Question 2
       ↓
create Options
       ↓
...
```

Sehingga kalau salah satu operasi database gagal, transaction dapat rollback.

Ini penting karena kita tidak ingin mendapatkan kondisi seperti:

```text
QuestionGroup berhasil
Question 1 berhasil
Question 2 gagal
Question 3 tidak dibuat
```

tanpa kontrol.

---

# 12. Validation

Kita menambahkan dua level validation.

### Structural validation

Memastikan JSON yang diterima memang mempunyai struktur yang diharapkan:

```text
questions
 ├── id
 ├── questionText
 └── questionData
      ├── options
      └── correctAnswer
```

### Content validation

Memastikan:

```text
Instructions wajib
Group order >= 1
Minimal 1 question
Question text tidak kosong
Minimal 2 options
Option text tidak kosong
Correct answer harus menunjuk option yang valid
```

Jadi browser bukan satu-satunya penjaga validasi.

Server tetap melakukan validasi.

---

# 13. Edit Question Group

Kita kemudian membuat route edit.

Awalnya sempat menggunakan:

```text
/admin/question-groups/5/edit
```

yang menghasilkan:

```text
404
```

Kemudian kita menyadari route tersebut tidak sesuai dengan struktur domain.

Route akhirnya menjadi nested:

```text
/admin/passages/[passageId]/groups/[groupId]/edit
```

Contoh:

```text
/admin/passages/1/groups/5/edit
```

Dan ini **sudah berhasil bekerja**.

---

# 14. Edit page membaca data database

Halaman:

```text
src/app/admin/passages/[id]/groups/[groupId]/edit/page.tsx
```

sekarang:

```text
URL
 ↓
passageId = 1
groupId = 5
 ↓
Prisma findUnique()
 ↓
QuestionGroup
 ├── instructions
 ├── sortOrder
 └── questions
      └── options
 ↓
convert → QuestionDraft
 ↓
QuestionGroupForm
```

Kita juga memverifikasi:

```tsx
questionGroup.passageId === passageId;
```

Jadi Group harus benar-benar milik Passage yang terdapat di URL.

---

# 15. Reuse form untuk Create dan Edit

Kita tidak membuat:

```text
CreateQuestionGroupForm
EditQuestionGroupForm
```

secara terpisah.

Keduanya menggunakan:

```text
QuestionGroupForm
```

Create:

```text
QuestionGroupForm
       ↓
createQuestionGroup
```

Edit:

```text
QuestionGroupForm
       ↓
updateQuestionGroup
```

Ini menghindari duplikasi UI dan logic.

---

# 16. Update strategy

Untuk update Question Group, kita menggunakan strategi:

```text
old Questions
      ↓
DELETE
      ↓
CREATE new Questions
```

tetapi **hanya jika group belum pernah digunakan dalam attempt**.

Sebelum delete, action mengecek:

```text
Question
 ↓
AttemptAnswer exists?
```

Jika ada:

```text
❌ reject update
```

Jika tidak ada:

```text
✅ update group
✅ delete old questions
✅ create new questions/options
```

Semua dilakukan dalam transaction.

---

# 17. Kenapa ada protection terhadap AttemptAnswer?

Karena Question merupakan referensi historis:

```text
Attempt
  ↓
AttemptAnswer
  ↓
Question
```

Kalau kita menghapus Question yang sudah dijawab user, histori attempt bisa rusak.

Karena itu kita mempertahankan prinsip:

```text
Content belum pernah dipakai
→ boleh direbuild

Content sudah dipakai attempt
→ jangan dihapus/recreate
```

Untuk MVP ini sudah cukup.

Nanti di M3/M4 kita bisa mengevaluasi **question versioning**, tetapi belum perlu sekarang.

---

# 18. Delete Question Group

Kita kemudian menambahkan:

```text
DeleteQuestionGroupButton.tsx
```

Pada UI:

```text
Question Group

[Edit] [Delete]
```

Delete flow:

```text
Delete
 ↓
confirm
 ↓
deleteQuestionGroup()
 ↓
find QuestionGroup
 ↓
check AttemptAnswer
 ↓
if used → reject
 ↓
if unused → delete
```

Dan delete berhasil dites.

---

# 19. Cascade delete

Schema sudah mendukung cascade pada content hierarchy:

```text
QuestionGroup
     ↓ cascade
Question
     ↓ cascade
Option
```

Jadi ketika Question Group dihapus:

```text
Group
 ├── Question 1
 │    ├── Option A
 │    ├── Option B
 │    └── ...
 │
 └── Question 2
      ├── Option A
      └── ...
```

child content ikut terhapus.

Tetapi kita **tidak** membuat:

```text
Question
 ↓ cascade
AttemptAnswer
```

karena AttemptAnswer merupakan histori.

---

# 20. Explicit ordering

Kita juga memperbaiki query agar Options mempunyai ordering eksplisit:

```tsx
options: {
  orderBy: {
    sortOrder: "asc",
  },
}
```

dan Questions:

```tsx
orderBy: {
  sortOrder: "asc",
}
```

Sehingga UI selalu mendapatkan:

```text
Question 1
  A
  B
  C
  D

Question 2
  A
  B
  C
  D
```

berdasarkan `sortOrder`, bukan bergantung pada urutan default database.

---

# 21. Kondisi M1 sekarang

Secara konseptual:

```text
M1 — Content Management

Book             ✅
 └── Test        ✅
      └── Passage        ✅
           └── Question Group     ✅
                └── Question      ✅
                     └── Option   ✅
```

CRUD:

```text
Book
CREATE ✅
READ   ✅
UPDATE ✅
DELETE ✅

Test
CREATE ✅
READ   ✅
UPDATE ✅
DELETE ✅

Passage
CREATE ✅
READ   ✅
UPDATE ✅
DELETE ✅

Question Group
CREATE ✅
READ   ✅
UPDATE ✅
DELETE ✅

Question
CREATE ✅  ← melalui Question Group
READ   ✅  ← melalui Question Group
UPDATE ✅  ← melalui Question Group
DELETE ✅  ← melalui Question Group

Option
CREATE ✅
READ   ✅
UPDATE ✅
DELETE ✅
```

Question dan Option **sengaja tidak memiliki halaman CRUD sendiri**. Mereka dikelola melalui Question Group karena itu lebih sesuai dengan workflow authoring IELTS.

---

# 22. Arsitektur M1 yang akhirnya terbentuk

Secara sederhana:

```text
                    ADMIN
                      │
             ┌────────┴────────┐
             │                 │
          Books              Tests
             │                 │
             └────────┬────────┘
                      │
                   Passage
                      │
              Question Groups
                      │
                  Questions
                      │
                   Options
```

Database:

```text
PostgreSQL
     │
   Prisma
     │
Server Actions
     │
Next.js Admin UI
```

Tidak ada API layer terpisah.

Tidak ada microservice.

Tidak ada REST API hanya untuk CRUD admin.

Untuk project ini, itu memang lebih sederhana dan sesuai dengan keputusan kita menggunakan **full Next.js**.

---

# 23. Yang sengaja belum dilakukan

M1 **belum** mencakup:

```text
❌ User authentication
❌ User registration
❌ Test-taking UI
❌ Timer
❌ Attempt creation
❌ Answer persistence saat ujian
❌ Submit
❌ Scoring
❌ IELTS band conversion
❌ Result page
❌ Attempt history
❌ Multiple question types selain Multiple Choice
❌ Question versioning
❌ Bulk import
❌ Image upload
❌ Rich text editor
❌ Production authorization
```

Ini memang sengaja ditunda.

---

# 24. Next: M2

Sekarang kita berpindah dari **Content Authoring** ke **Exam Engine**.

Urutannya:

```text
M2.1
Test Selection
      ↓
M2.2
Start Attempt
      ↓
M2.3
Exam Page
      ↓
M2.4
Render Passage + Question Groups
      ↓
M2.5
Answer State
      ↓
M2.6
Timer
      ↓
M2.7
Submit
      ↓
M2.8
Persist AttemptAnswer
```

Dan keputusan pentingnya:

> **M2 pertama-tama hanya membuat user bisa mengerjakan Multiple Choice. Jangan sekaligus membuat scoring/band score.**

Dengan begitu kita bisa membangun dan memahami **exam engine** terlebih dahulu, baru M3 menangani hasil dan scoring.
