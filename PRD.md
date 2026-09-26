# IELTS Mock Test — PRD MVP v1

## 1. Objective

Membangun aplikasi web sederhana untuk mengerjakan **IELTS Reading Mock Test** secara online.

MVP berfokus pada:

- User dapat memilih dan mengerjakan Reading Test.
- Setiap test terdiri dari passage dan 40 questions.
- MVP hanya mendukung **Multiple Choice**.
- Sistem menghitung skor dan menampilkan hasil.
- User dapat melihat jawaban yang dipilih, jawaban benar, dan explanation.
- Admin dapat membuat dan mengelola test, passage, dan question.
- Arsitektur menggunakan **Laravel REST API + React/Vite + MySQL**.
- Struktur data harus cukup fleksibel untuk menambahkan question type lain di versi berikutnya.

---

## 2. User Roles

### User

User dapat:

- Melihat daftar Reading Test.
- Memilih Reading Test.
- Memulai test.
- Menjawab questions.
- Menyelesaikan test secara manual.
- Mendapatkan auto-submit ketika waktu habis.
- Melihat hasil test.
- Melihat detail jawaban setelah test selesai.

User **tidak perlu login untuk mengerjakan test**, tetapi login diperlukan untuk menyimpan history/result.

### Admin

Admin dapat:

- Login ke admin area.
- Melihat daftar test.
- Membuat, mengubah, dan menghapus test.
- Membuat, mengubah, dan menghapus passage.
- Membuat, mengubah, dan menghapus question.
- Menentukan correct answer dan explanation.

MVP hanya memiliki satu role administratif: `admin`.

Belum menggunakan permission/RBAC system yang kompleks.

---

## 3. User Flow

### Guest Flow

```text
Home
  ↓
Reading Test List
  ↓
Select Test
  ↓
Test Introduction
  ↓
Start Test
  ↓
Reading Test
  ↓
Answer Questions
  ↓
Submit
  ↓
Result
```

Jika user belum login:

```text
Result
  ↓
Optionally Login
  ↓
Save Result / View History
```

User tidak dapat melakukan resume terhadap test yang ditinggalkan.

### Test Flow

```text
Start Test
    ↓
Create Attempt
    ↓
Start Timer
    ↓
Load Passages + Questions
    ↓
User answers questions
    ↓
Manual Submit
       OR
Timer reaches 00:00
    ↓
Auto Submit
    ↓
Calculate Score
    ↓
Save Result
    ↓
Show Result
```

---

## 4. Admin Flow

```text
Admin Login
    ↓
Admin Dashboard
    ↓
Manage Tests
    │
    ├── Create Test
    │      ↓
    │   Add Passages
    │      ↓
    │   Add Questions
    │
    ├── Edit Test
    │
    └── Delete Test
```

Question management:

```text
Passage
  ↓
Questions
  ↓
Create / Edit Question
  ↓
Set Question Type
  ↓
Set Options
  ↓
Set Correct Answer
  ↓
Set Explanation
```

Admin tidak perlu dashboard analytics pada MVP.

---

## 5. Test Structure

Struktur konten:

```text
Book
 └── Test
      ├── Passage 1
      │    ├── Question 1
      │    ├── Question 2
      │    └── ...
      │
      ├── Passage 2
      │    ├── Question ...
      │    └── ...
      │
      └── Passage 3
           ├── Question ...
           └── ...
```

Contoh:

```text
Cambridge IELTS 18
 ├── Reading Test 1
 ├── Reading Test 2
 ├── Reading Test 3
 └── Reading Test 4
```

Namun aplikasi **tidak meng-hardcode Cambridge**.

Admin bebas menentukan:

- Book name
- Test name
- Passage title
- Passage content

Contoh:

```text
Book:
Cambridge IELTS 18

Test:
Reading Test 1

Passage:
The History of ...

Questions:
1–13
```

Satu test MVP memiliki **40 questions**, tetapi database tidak perlu memaksakan angka 40 agar struktur tetap reusable.

---

## 6. Question Structure

MVP hanya mendukung:

**Multiple Choice**

Question minimal memiliki:

- Passage
- Question text
- Question type
- Options
- Correct answer
- Explanation
- Display/order number

Contoh:

```text
Question 1

What is the main reason ...?

A. ...
B. ...
C. ...
D. ...

Correct Answer:
B

Explanation:
The passage states that ...
```

Model data harus memungkinkan penambahan question type lain nantinya tanpa mengubah struktur fundamental `tests`, `passages`, dan `attempts`.

Question type berikut **belum diimplementasikan**:

- True / False / Not Given
- Yes / No / Not Given
- Matching Headings
- Matching Information
- Sentence Completion
- Summary Completion
- dan tipe lainnya.

---

## 7. Scoring

Setiap question memiliki nilai:

```text
Correct = 1
Incorrect = 0
```

Maximum:

```text
40 / 40
```

Result menyimpan minimal:

```text
raw_score
total_questions
band_score
```

Contoh:

```text
Correct answers: 32 / 40
IELTS Reading Band: 7.0
```

Sistem juga menyimpan detail setiap jawaban:

```text
Question
Your Answer
Correct Answer
Is Correct
```

Sehingga user dapat melakukan review setelah test.

### Band Conversion

Konversi raw score → IELTS band disimpan sebagai logic terpisah dari question scoring.

Dengan demikian:

```text
question scoring
       ↓
raw score
       ↓
band conversion
```

Jika conversion table berubah atau berbeda untuk Academic/General Training, logic tersebut dapat dikembangkan kemudian.

---

## 8. Timer

Reading test memiliki batas waktu:

```text
60 minutes
```

Timer dimulai ketika user memilih:

```text
Start Test
```

Backend membuat `attempt` dan mencatat waktu mulai.

Frontend menampilkan countdown.

Ketika waktu mencapai:

```text
00:00
```

frontend melakukan submit.

Backend tetap melakukan validasi waktu berdasarkan timestamp attempt sehingga user tidak dapat memperoleh tambahan waktu hanya dengan memanipulasi frontend.

### Resume

Tidak didukung.

Jika user meninggalkan test sebelum submit:

```text
Attempt tidak dapat dilanjutkan.
```

Mekanisme cleanup/expiration untuk abandoned attempts dapat ditambahkan kemudian jika diperlukan.

---

## 9. API Boundary

Laravel bertindak sebagai **REST API backend**.

React/Vite hanya menangani:

- UI
- routing frontend
- timer display
- form interaction
- answer state
- API communication

Laravel menangani:

- authentication
- authorization
- test/content management
- attempt creation
- answer validation
- scoring
- result persistence
- timer/deadline validation

High-level API:

```text
/api
│
├── auth
│   ├── POST   /login
│   └── POST   /logout
│
├── tests
│   ├── GET    /tests
│   └── GET    /tests/{test}
│
├── attempts
│   ├── POST   /tests/{test}/attempts
│   ├── GET    /attempts/{attempt}
│   └── POST   /attempts/{attempt}/submit
│
├── results
│   └── GET    /attempts/{attempt}/result
│
└── admin
    ├── tests
    ├── passages
    └── questions
```

Endpoint detail, request/response schema, authentication mechanism, validation rules, dan HTTP status codes akan ditentukan pada **API Specification setelah ERD disepakati**.

React tidak mengakses database secara langsung.

```text
React/Vite
    │
    │ HTTP/JSON
    ▼
Laravel API
    │
    │ Eloquent
    ▼
MySQL
```

---

## 10. Explicitly Out of Scope

Fitur berikut **tidak dibuat dalam MVP v1**:

### Question Types

- True / False / Not Given
- Yes / No / Not Given
- Matching Headings
- Matching Information
- Matching Features
- Sentence Completion
- Summary Completion
- Note Completion
- Table Completion
- Flow-chart Completion
- Diagram Label Completion
- Short Answer

### Exam Modules

- Listening
- Writing
- Speaking

### User Features

- Resume test
- User profile kompleks
- Social login
- Subscription/payment
- User leaderboard
- Public ranking
- Friends/social features
- Recommendation system
- Progress analytics kompleks

### Admin Features

- Multiple permission levels
- Complex RBAC/ACL
- Bulk question editor
- Excel/CSV import
- Question bank advanced filtering
- Question versioning
- Audit log
- Admin analytics kompleks

### Infrastructure / Architecture

- Microservices
- Queue untuk proses normal test
- Redis sebagai requirement aplikasi
- Elasticsearch
- Vector database
- Event-driven architecture
- CQRS
- Repository pattern hanya demi abstraction
- Generic "question engine" yang terlalu abstrak
- Separate backend service untuk scoring

Semua hal tersebut dapat dipertimbangkan **hanya ketika requirement nyata membutuhkannya**.

---

## MVP Success Criteria

MVP dianggap selesai ketika:

1. Admin dapat membuat satu Book.
2. Admin dapat membuat Test di dalam Book.
3. Admin dapat menambahkan Passage.
4. Admin dapat menambahkan 40 Multiple Choice Questions.
5. User dapat melihat daftar Test.
6. User dapat memulai Test.
7. User dapat mengerjakan 40 questions.
8. Timer berjalan selama 60 menit.
9. User dapat submit secara manual.
10. Test otomatis submit ketika waktu habis.
11. Backend menghitung raw score.
12. Backend menghitung band score.
13. User dapat melihat result.
14. User dapat melihat jawaban benar/salah.
15. User dapat melihat explanation.
16. Test tidak dapat di-resume.
17. Admin dapat mengubah/menghapus content.
18. React hanya berkomunikasi melalui Laravel API.
