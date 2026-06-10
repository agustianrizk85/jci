# MySQL API

1. Buat database MySQL.

```sql
CREATE DATABASE jci_dashboard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Jalankan schema.

```bash
mysql -u root -p jci_dashboard < server/schema.sql
```

3. Buat file `.env` dari `env.example`, lalu isi kredensial MySQL.

4. Import data dari snapshot Convex.

```bash
npm run db:import-convex
```

Jika snapshot berada di folder lain, kirim path foldernya:

```bash
npm run db:import-convex -- "C:\Users\agust\OneDrive\Desktop\New folder (5)"
```

5. Jalankan API dan Vite di terminal terpisah.

```bash
npm run api
npm run dev
```

Endpoint health check tersedia di `http://localhost:3001/api/health`.
