Listed directory ieltsmockup
Viewed mynote.md:1-39
Listed directory ielts-mock
Viewed PRD.md:1-120
Viewed package.json:1-36
Viewed PANDUAN-PENGEMBANGAN.md:1-100
Viewed OVERVIEW-HASIL-M1.md:1-100
Listed directory src
Listed directory app
Listed directory admin
Listed directory test
Listed directory %5Bid%5D
Listed directory attempt
Listed directory %5BattemptId%5D
Listed directory result
Listed directory lib
Viewed schema.prisma:1-149
Viewed actions.ts:1-60
Viewed actions.ts:1-80
Listed directory schemas
Viewed question.ts:1-37
Viewed ielts.ts:1-27
Listed directory passages
Listed directory %5Bid%5D
Listed directory books
Listed directory tests
Viewed page.tsx:1-60
Viewed page.tsx:1-99
Viewed page.tsx:1-106
Viewed ExamTimer.tsx:1-63
Viewed page.tsx:1-74
Viewed ExamClient.tsx:1-100
Viewed ExamClient.tsx:101-250
Viewed ExamClient.tsx:350-520
Viewed page.tsx:1-100
Searched for "type ==="
Viewed actions.ts:50-130

Berikut adalah penjelasan menyeluruh mengenai **struktur, alur (user/data flow), dan cara kerja** dari project **IELTS Mock Test** ini.

---

### 1. Ringkasan & Tech Stack

Project ini adalah platform web simulasi **IELTS Reading Mock Test** online. Pengguna dapat mengerjakan latihan tes membaca dengan pengalaman split-screen (teks bacaan di kiri, pertanyaan di kanan), navigasi nomor soal, timer ujian, hingga kalkulasi skor IELTS Band otomatis dan review pembahasan.

**Teknologi Utama:**

- **Framework**: Next.js 16 (App Router) + React 19
- **Bahasa**: TypeScript
- **Database & ORM**: PostgreSQL via Prisma ORM
- **Styling**: Tailwind CSS v4
- **Validasi Schema**: Zod

---

### 2. Struktur Data (Hirarki Database)

Sistem ini didesain sesuai standar modul ujian IELTS Reading, memisahkan hirarki konten (_content tree_) dan sesi ujian (_attempt_):

```text
HIRARKI KONTEN:
Book (misal: "Cambridge IELTS 18")
 └── Test (misal: "Reading Test 1")
      └── Passage (3 Bagian Teks: Passage 1, 2, 3)
           └── QuestionGroup (Tipe soal: Multiple Choice / TFNG / Matching Headings)
                └── Question (Pertanyaan / butir soal 1–40)
                     └── Option (Pilihan A, B, C, D jika MCQ)

HIRARKI SESI UJIAN:
User (opsional untuk guest)
 └── Attempt (Sesi pengerjaan: startedAt, expiresAt, submittedAt, score, bandScore)
      └── AttemptAnswer (Jawaban peserta untuk tiap Question beserta status isCorrect)
```

Schema lengkap didefinisikan di [`prisma/schema.prisma`](file:///c:/ieltsmockup/ielts-mock/prisma/schema.prisma).

---

### 3. Struktur Direktori & Komponen Utama

Berikut peta folder penting di dalam [`src/`](file:///c:/ieltsmockup/ielts-mock/src):

#### A. Logic & Skema Data ([`src/lib/`](file:///c:/ieltsmockup/ielts-mock/src/lib))

- [`prisma.ts`](file:///c:/ieltsmockup/ielts-mock/src/lib/prisma.ts): Inisialisasi koneksi Prisma Client ke PostgreSQL.
- [`ielts.ts`](file:///c:/ieltsmockup/ielts-mock/src/lib/ielts.ts): Logika penilaian resmi skor IELTS Reading (mengonversi skor mentah 0–40 menjadi Band Score 1.0 – 9.0).
- [`schemas/question.ts`](file:///c:/ieltsmockup/ielts-mock/src/lib/schemas/question.ts) & [`schemas/passage.ts`](file:///c:/ieltsmockup/ielts-mock/src/lib/schemas/passage.ts): Validasi Zod untuk struktur data soal, paragraf (_passage blocks_), pilihan ganda, TFNG, dan _matching headings_.

#### B. Area Admin — Content Management ([`src/app/admin/`](file:///c:/ieltsmockup/ielts-mock/src/app/admin))

Admin bertanggung jawab menginput dan menyusun bank soal:

- [`/admin/books`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/books/page.tsx): CRUD Buku (contoh: Cambridge IELTS).
- [`/admin/tests`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/tests/page.tsx): Mengelola tes di dalam sebuah buku.
- [`/admin/passages`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/page.tsx): Mengelola teks bacaan, memecah bacaan menjadi blok paragraf A, B, C (untuk tipe soal _Matching Headings_).
- [`/admin/passages/[id]`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/[id]/page.tsx): Question Builder fleksibel yang mendukung:
  - [`MultipleChoiceEditor.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/[id]/MultipleChoiceEditor.tsx): Pilihan ganda A/B/C/D.
  - [`TFNGEditor.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/[id]/TFNGEditor.tsx): True / False / Not Given.
  - [`MatchingHeadingsEditor.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/[id]/MatchingHeadingsEditor.tsx): Menjodohkan judul dengan paragraf bacaan.
- [`actions.ts`](file:///c:/ieltsmockup/ielts-mock/src/app/admin/passages/actions.ts): Server Actions untuk validasi input dan penyimpanan atomik ke database menggunakan `$transaction`.

#### C. Area Ujian — Exam Engine ([`src/app/test/`](file:///c:/ieltsmockup/ielts-mock/src/app/test))

Alur yang dijalani pengguna saat mengikuti tes:

- [`/test`](file:///c:/ieltsmockup/ielts-mock/src/app/test/page.tsx): Katalog daftar tes yang siap dikerjakan.
- [`/test/[id]`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/page.tsx): Halaman landing/pengantar tes (informasi jumlah passage, jumlah soal, estimasi waktu 60 menit) dan tombol "Start Test".
- [`/test/[id]/attempt/[attemptId]`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/page.tsx): **Exam Workspace** interaktif.
  - [`ExamClient.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamClient.tsx): Workspace utama split-pane resizable (bacaan di kiri, soal di kanan), menangani state jawaban dan submit.
  - [`ExamTimer.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamTimer.tsx): Menghitung sisa waktu dari `expiresAt` database.
  - [`ExamQuestionNav.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamQuestionNav.tsx): Bar navigasi bawah untuk melihat status soal (sudah terjawab/belum) dan langsung melompat serta meng-highlight soal terkait.
- [`/result`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/result/page.tsx): Halaman review hasil ujian. Menampilkan skor benar, Band Score, dan rincian jawaban user vs kunci jawaban beserta penjelasannya (_explanation_).

---

### 4. Alur Kerja (Workflow) End-to-End

```mermaid
flowchart TD
    A[Admin Input Konten] -->|Buku, Tes, Passage, Question Group, Soal| B[(Database)]
    C[User Buka /test] --> D[Pilih Test & Buka /test/:id]
    D -->|Klik Start Test| E[Server Action: startAttempt]
    E -->|Buat Record Attempt & expiresAt| F[Redirect ke /test/:id/attempt/:attemptId]
    F --> G[Exam Workspace: Split Screen & Timer Aktif]
    G -->|Pilih Jawaban di Client State| G
    G -->|Klik Submit ATAU Timer Habis| H[Server Action: submitAttempt]
    H -->|Koreksi Jawaban & Hitung Band Score| I[Update Attempt & Simpan AttemptAnswers]
    I --> J[Redirect ke /result: Tampilkan Skor & Review Jawaban]
```

#### Tahap 1: Memulai Tes (`startAttempt`)

Di [`src/app/test/actions.ts`](file:///c:/ieltsmockup/ielts-mock/src/app/test/actions.ts):

1. User mengklik **"Start Test"**.
2. Fungsi `startAttempt(testId)` dipanggil di server.
3. Menghitung `startedAt` dan `expiresAt` (waktu ujian).
4. Menyimpan sesi ke tabel `Attempt` di database.
5. Melakukan redirect ke `/test/{testId}/attempt/{attemptId}`.

#### Tahap 2: Mengerjakan Tes (`ExamClient`)

1. Data passage dan soal di-_prefetch_ dari database oleh Server Component [`page.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/page.tsx).
2. Di Client Component [`ExamClient.tsx`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamClient.tsx):
   - Layar dibagi dua dan lebarnya dapat digeser (_resizable split-pane_).
   - Jawaban disimpan di React state (`selectedAnswers`).
   - Navigasi bawah ([`ExamQuestionNav`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamQuestionNav.tsx)) memetakan soal nomor 1–40. Mengklik nomor soal akan otomatis memindahkan passage dan men-scroll serta menyorot soal terkait.
   - [`ExamTimer`](file:///c:/ieltsmockup/ielts-mock/src/app/test/[id]/attempt/[attemptId]/ExamTimer.tsx) memantau waktu secara akurat mengacu pada `expiresAt`.

#### Tahap 3: Pengumpulan & Penilaian (`submitAttempt`)

1. Peserta mengklik "Submit Test" atau timer habis:
2. Payload kumpulan jawaban dikirim ke fungsi `submitAttempt(attemptId, formData)` di [`src/app/test/actions.ts`](file:///c:/ieltsmockup/ielts-mock/src/app/test/actions.ts).
3. Server memvalidasi:
   - Apakah attempt ada dan belum pernah disubmit sebelumnya.
   - Menelusuri seluruh soal untuk mengecek kebenaran jawaban berdasarkan tipe soal:
     - **Multiple Choice**: membandingkan opsi dengan `isCorrect: true`.
     - **TFNG**: membandingkan jawaban dengan `questionData.correctAnswer` ("TRUE", "FALSE", "NOT GIVEN").
     - **Matching Headings**: membandingkan pilihan heading dengan kunci `questionData.correctAnswer`.
4. Menghitung total jawaban benar dan mengonversinya menjadi **IELTS Band Score** menggunakan [`calculateReadingBandScore()`](file:///c:/ieltsmockup/ielts-mock/src/lib/ielts.ts).
5. Menyimpan rincian ke `AttemptAnswer`, memperbarui `Attempt` (`score`, `bandScore`, `submittedAt`), lalu meredirect ke halaman result.

#### Tahap 4: Halaman Hasil (`ResultPage`)

- Menampilkan ringkasan: Total Soal, Jawaban Benar, dan IELTS Band Score (misal Band 7.5).
- Memberikan tabel/daftar perbandingan antara jawaban yang dipilih peserta dengan kunci jawaban yang benar dan penjelasannya.

---

### 5. Hal Penting untuk Pengembangan Lanjutan

1. **Pemeriksaan Tipe Data**: Sesuai catatan di [`mynote.md`](file:///c:/ieltsmockup/mynote.md), selalu jalankan `npx tsc --noEmit` untuk memastikan konsistensi tipe TypeScript setelah melakukan perubahan.
2. **Fleksibilitas Tipe Soal**: Struktur data menggunakan `QuestionGroup` dengan kolom `questionData` JSON memungkinkan penambahan tipe soal IELTS lain di masa depan (seperti _Summary Completion_, _Sentence Completion_, atau _True/False/Not Given_ variasi _Yes/No/Not Given_) tanpa perlu merombak skema tabel utama.
