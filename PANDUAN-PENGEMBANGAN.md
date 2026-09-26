Sebagai Senior Engineering Manager, saya telah menyusun blueprint ini dengan format "AI-Agent Ready". Struktur ini dirancang menyerupai _Jira Epics & Tickets_ agar kamu bisa langsung memberikan blok instruksi ini ke _AI coding agent_ (seperti Cursor, Copilot, atau Claude) untuk dieksekusi secara terisolasi tanpa kehilangan konteks.

Setiap sub-milestone (ticket) memiliki batasan yang jelas antara Schema, Route, Server Action, dan Acceptance Criteria.

---

## 🏗️ PHASE 1: Admin & Content Management (M1)

**Goal:** Membangun _data entry pipeline_ agar Admin dapat menginput struktur hirarki: Book → Test → Passage → Question Group → Question → Option.

### [M1.1] Admin - Book & Test Management

- **Context:** Melanjutkan halaman `admin/books/[id]`. Memungkinkan Admin membuat Book baru dan membuat Test di dalam Book.
- **Prisma Models:** `Book`, `Test`.
- **Routes (Next.js App Router):**
- `app/admin/books/page.tsx` (Daftar Books)
- `app/admin/books/[id]/page.tsx` (Detail Book & Form Add Test)

- **Server Actions (`actions/book.ts`, `actions/test.ts`):** `createBook`, `updateBook`, `createTest`, `updateTest`.
- **Acceptance Criteria:** Admin dapat melihat daftar Book, masuk ke detail Book, dan menambahkan Test baru di bawah Book tersebut. Data tersimpan di database.

### [M1.2] Admin - Passage Management

- **Context:** Mengelola teks bacaan untuk sebuah Test. Satu Test memiliki banyak Passages (biasanya 3 untuk IELTS).
- **Prisma Models:** `Passage`.
- **Routes:**
- `app/admin/tests/[test_id]/page.tsx` (Daftar Passage dalam Test & tombol Add Passage)
- `app/admin/tests/[test_id]/passages/[passage_id]/page.tsx` (Detail Passage & Rich Text Editor sederhana untuk content).

- **Server Actions (`actions/passage.ts`):** `createPassage`, `updatePassage`.
- **Acceptance Criteria:** Admin dapat membuat Passage, mengisi `title` dan `content` (mendukung paragraf/line break), dan mengatur `sort_order`.

### [M1.3] Admin - Question Builder (Multiple Choice MVP)

- **Context:** Inti dari pembuatan soal. Sesuai ERD MVP, struktur MCQ membutuhkan `Question Group`, `Question`, dan `Option`.
- **Prisma Models:** `QuestionGroup`, `Question`, `Option`.
- **Routes:**
- `app/admin/passages/[passage_id]/questions/page.tsx` (Builder soal).

- **UI Components:**
- `QuestionGroupForm`: Dropdown tipe soal (Default: `multiple_choice`), input `instructions` (misal: "Choose the correct letter A, B, C or D").
- `QuestionForm`: Input `question_text` dan `explanation`.
- `OptionForm`: Dinamis (tambah 4 opsi), radio button untuk set `is_correct = true` di salah satu opsi.

- **Server Actions (`actions/question.ts`):** `createMCQQuestion` (membungkus operasi Prisma Transaction untuk insert Group, Question, dan Options sekaligus).
- **Acceptance Criteria:** Admin dapat menambahkan soal pilihan ganda. Database menyimpan struktur Group → Question → Options dengan satu opsi yang bernilai `is_correct: true`.

---

## 🚀 PHASE 2: Exam Engine (M2)

**Goal:** Membangun antarmuka user untuk mengerjakan test dengan timer yang ketat dan pencatatan state jawaban.

### [M2.1] Guest - Test Discovery & Landing

- **Context:** Halaman publik untuk melihat daftar tes yang tersedia dan bersiap memulainya.
- **Prisma Models:** `Book`, `Test` (Read only).
- **Routes:**
- `app/page.tsx` (Daftar semua Books dan Tests).
- `app/tests/[test_id]/page.tsx` (Landing page test, menampilkan jumlah soal, estimasi waktu, dan tombol "Start Test").

- **Acceptance Criteria:** User bisa melihat daftar tes dan mengklik detail tes.

### [M2.2] Guest - Exam State Initialization (Attempt Creation)

- **Context:** Saat tombol "Start Test" diklik, sistem membuat `Attempt` dan memulai argo waktu 60 menit.
- **Prisma Models:** `Attempt`.
- **Server Actions (`actions/attempt.ts`):** `startAttempt` (membuat row `Attempt` dengan `started_at` = NOW() dan `expires_at` = NOW() + 60 minutes).
- **Acceptance Criteria:** Klik Start menghasilkan record `Attempt` di DB, mengembalikan `attempt_id`, dan meredirect user ke halaman Exam Workspace.

### [M2.3] Guest - Exam Workspace & Timer

- **Context:** Halaman utama pengerjaan tes. Layar dibagi dua (split screen): Kiri untuk Passage, Kanan untuk Soal (IELTS style).
- **Prisma Models:** `Passage`, `QuestionGroup`, `Question`, `Option`.
- **Routes:**
- `app/attempts/[attempt_id]/page.tsx` (Workspace utama).

- **UI Components:**
- `ExamTimer`: Komponen client-side yang menghitung mundur selisih waktu dari `expires_at` database vs waktu saat ini.
- `PassageViewer`: Navigasi antar 3 passage.
- `QuestionList`: Menampilkan daftar soal MCQ untuk passage yang sedang aktif.

- **Acceptance Criteria:** Layout split screen berfungsi. Timer berjalan. User tidak bisa curang mengubah waktu dari browser karena referensi dari DB.

### [M2.4] Guest - Answer Sync & Submission

- **Context:** Menyimpan jawaban user. Karena ini MVP, simpan setiap klik jawaban (auto-save) atau simpan di akhir (batch save). Rekomendasi: auto-save per pertanyaan via Server Action.
- **Prisma Models:** `AttemptAnswer`.
- **Server Actions (`actions/attempt.ts`):**
- `saveAnswer` (Upsert jawaban ke JSON kolom `answer`).
- `submitAttempt` (Set `submitted_at` = NOW()).

- **Acceptance Criteria:** Ketika user klik opsi A, B, C, atau D, UI langsung menandai opsi, dan secara _background_ memanggil `saveAnswer`. Jika timer habis, UI otomatis memanggil `submitAttempt`.

---

## 📊 PHASE 3: Result & Review (M3)

**Goal:** Memproses jawaban, menghitung skor, mengkonversi menjadi IELTS Band, dan menampilkan halaman review.

### [M3.1] Backend Logic - Auto Scoring System

- **Context:** Menghitung jumlah benar/salah setelah submit. Ini tidak boleh dilakukan di Client Component.
- **Prisma Models:** `Attempt`, `AttemptAnswer`, `Question`, `Option`.
- **Server Logic (`lib/scoring.ts`):**
- `calculateRawScore(attempt_id)`: Cocokkan `AttemptAnswer` dengan `Option.is_correct`.
- `calculateBandScore(raw_score)`: Konversi 0-40 menjadi 0-9.0.
- Update table `Attempt` dengan `score` dan `band_score`.

- **Acceptance Criteria:** Skoring berjalan atomik saat `submitAttempt` dipanggil, menghitung maksimal 40 poin.

### [M3.2] Guest - Result Dashboard

- **Context:** Menampilkan hasil akhir kepada user.
- **Routes:**
- `app/attempts/[attempt_id]/result/page.tsx`

- **UI Components:**
- Tampilan besar `Band Score` dan `Raw Score` (misal 32/40).
- Tombol "Review Answers".

- **Acceptance Criteria:** Halaman tidak bisa diakses jika `submitted_at` masih NULL.

### [M3.3] Guest - Detailed Review Page

- **Context:** Memperlihatkan Passage, Soal, Jawaban User, Jawaban Benar, dan Explanation.
- **Routes:**
- `app/attempts/[attempt_id]/review/page.tsx`

- **UI Components:**
- Layout mirip Exam Workspace (split screen).
- Indikator visual: Hijau (Benar), Merah (Salah).
- Kotak `Explanation` yang muncul di bawah opsi jawaban.

- **Acceptance Criteria:** User bisa melihat di mana letak kesalahannya dengan jelas berdampingan dengan teks passage.

---

## 🛡️ PHASE 4: Production Readiness (M4)

**Goal:** Mengunci aplikasi, menambahkan autentikasi dasar, validasi form, dan persiapan deploy.

### [M4.1] Authentication & Authorization

- **Context:** Admin harus login untuk edit konten. User boleh _Guest_, tapi jika login, histori tes tersimpan.
- **Tech:** NextAuth (Auth.js) atau Clerk. (Untuk MVP cepat, Clerk sangat direkomendasikan).
- **Tasks:**
- Setup Middleware untuk proteksi route `/admin/*`.
- Kaitkan `user_id` di tabel `Attempt` jika user dalam keadaan login saat memulai tes.

- **Acceptance Criteria:** Route admin tidak bisa ditembus tanpa kredensial admin. User terdaftar memiliki halaman "My History".

### [M4.2] Validations & Error Handling

- **Context:** Mencegah aplikasi _crash_ karena data kosong atau invalid.
- **Tech:** Zod.
- **Tasks:**
- Pasang Zod schema di setiap Server Action.
- Tampilkan _toast notification_ (error/success) di UI.
- Tambahkan komponen `not-found.tsx` dan `error.tsx` standar Next.js.

- **Acceptance Criteria:** Submit form kosong akan ditolak Server Action, pesan error tampil di UI tanpa me-reload halaman.

---

**Cara menggunakan blueprint ini dengan AI Agent:**
Cukup copy-paste spesifikasi di atas ke dalam prompt AI agent-mu dengan instruksi:

> _"Kita saat ini berada di **[M1.2] Admin - Passage Management**. Tolong buatkan Prisma schema untuk Passage (jika belum ada), Server Actions yang dibutuhkan, dan file page.tsx sesuai instruksi di tiket tersebut."_
