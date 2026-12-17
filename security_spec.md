# Spesifikasi Keamanan Firestore — AI Creator Hub

## 1. Invarian Data
1. Semua dokumen berada di bawah `/users/{uid}/...` dan hanya dapat dibaca, dibuat, diperbarui, atau dihapus oleh pemilik sah yang terautentikasi dengan Google Sign-In (`request.auth.uid == uid && request.auth.token.email_verified == true`).
2. Setiap dokumen wajib menyimpan `ownerId == uid` yang tidak dapat diubah setelah pembuatan (`createdAt` dan `ownerId` bersifat abadi/immutabel).
3. `createdAt` saat pembuatan dan `updatedAt` saat pembuatan/pembaruan wajib menggunakan waktu server (`request.time`).
4. Tidak ada penyimpanan kata sandi, cookie sesi, atau token rahasia di dokumen akun (`keys().hasOnly(...)` memblokir field terlarang atau shadow field).
5. `StoryboardScene` wajib merujuk ke `projectId` yang benar-benar ada di `/users/{uid}/projects/{projectId}` (mencegah orphaned scenes).
6. Semua string dibatasi panjang maksimumnya (`size() <= ...`) dan semua ID path mengikuti pola `^[a-zA-Z0-9_-]+$` dengan panjang maksimal 128 karakter.
7. Semua query daftar (`allow list`) wajib mengevaluasi `resource.data.ownerId == request.auth.uid`.

## 2. "Dirty Dozen" Payloads (Pengujian Penolakan)
1. **Unauthenticated Read**: `GET /users/uidA/accounts/acc1` tanpa `request.auth` -> `PERMISSION_DENIED`.
2. **Cross-User Read**: `GET /users/uidA/accounts/acc1` oleh `uidB` -> `PERMISSION_DENIED`.
3. **Spoofed ownerId on Create**: `POST /users/uidA/accounts/acc1` oleh `uidA` dengan `ownerId: "uidB"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (Password/Token)**: `POST /users/uidA/accounts/acc1` dengan field ekstra `password: "secret"` -> `PERMISSION_DENIED`.
5. **Unverified Email Bypass**: `POST /users/uidA/accounts/acc1` dengan `email_verified: false` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `POST /users/uidA/accounts/acc1` dengan `createdAt` selain `request.time` -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: `UPDATE /users/uidA/accounts/acc1` mencoba mengubah `createdAt` atau `ownerId` -> `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: `POST /users/uidA/accounts/invalid..id/..` atau ID > 128 karakter -> `PERMISSION_DENIED`.
9. **Oversized Array Exhaustion**: `POST /users/uidA/accounts/acc1` dengan `usageHistory.size() > 50` -> `PERMISSION_DENIED`.
10. **Invalid Status Value Poisoning**: `UPDATE /users/uidA/accounts/acc1` dengan `status: "hacked"` -> `PERMISSION_DENIED`.
11. **Orphaned Scene Creation**: `POST /users/uidA/scenes/scene1` dengan `projectId: "non-existent"` -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: `LIST /users/uidA/accounts` oleh `uidB` atau query tanpa filter `ownerId == request.auth.uid` -> `PERMISSION_DENIED`.
