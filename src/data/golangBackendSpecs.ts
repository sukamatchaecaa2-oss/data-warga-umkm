/**
 * Spesifikasi Kode Backend Golang (Go Fiber/Gin + pgx PostgreSQL Pool)
 * Terintegrasi dengan NeonDB (neondb.com) & Docker Port 5432
 * Mendukung Modul Lengkap Admin Desa: Warga, UMKM & GIS, Persuratan, Pengaduan, APBDes & Audit Trail
 */

export const golangMainGo = `package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"

	"si-warga/handlers"
	"si-warga/middleware"
)

func main() {
	_ = godotenv.Load()

	// 1. Inisialisasi Koneksi PostgreSQL (NeonDB / Local Docker Port 5432)
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		// Default Docker PostgreSQL Local
		dbURL = "postgres://postgres:desa_secure_pwd_2026@localhost:5432/si_warga_db?sslmode=disable"
		// Untuk NeonDB Serverless Cloud:
		// dbURL = "postgres://neondb_owner:npg_xyz@ep-cool-river-123456.us-east-2.aws.neon.tech/neondb?sslmode=require"
	}

	config, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		log.Fatalf("Gagal mem-parsing URL Database: %v", err)
	}

	// Konfigurasi Pool Koneksi untuk Performa Tinggi & Skalabilitas NeonDB
	config.MaxConns = 30
	config.MinConns = 5
	config.MaxConnLifetime = time.Hour
	config.MaxConnIdleTime = 15 * time.Minute

	pool, err := pgxpool.NewWithConfig(context.Background(), config)
	if err != nil {
		log.Fatalf("Koneksi PostgreSQL/NeonDB Gagal: %v", err)
	}
	defer pool.Close()

	fmt.Println("🚀 Berhasil Terhubung ke PostgreSQL / NeonDB pada Port 5432")

	// 2. Inisialisasi Fiber Web Framework
	app := fiber.New(fiber.Config{
		AppName:      "SI-WARGA Backend RESTful API (Golang + NeonDB)",
		ServerHeader: "Go-Fiber",
		BodyLimit:    20 * 1024 * 1024, // 20 MB for document uploads
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: "*",
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
	}))

	// 3. Routing Endpoint API v1
	api := app.Group("/api/v1")

	// --- MODULE 1: AUTHENTICATION & RBAC ---
	authHandler := handlers.NewAuthHandler(pool)
	api.Post("/auth/login", authHandler.Login)
	api.Post("/auth/refresh", authHandler.RefreshToken)
	api.Get("/auth/me", middleware.JWTMiddleware(), authHandler.GetProfile)

	// --- MODULE 2: KEPENDUDUKAN & KARTU KELUARGA (KK) ---
	wargaHandler := handlers.NewWargaHandler(pool)
	warga := api.Group("/warga", middleware.JWTMiddleware())
	warga.Get("/", wargaHandler.GetAll)                                      // Query: ?search=&rt=&rw=&bansos=&page=
	warga.Get("/stats/demografi", wargaHandler.GetDemographyStats)           // Piramida umur, rasio gender, status bansos
	warga.Get("/:nik", wargaHandler.GetByNIK)
	warga.Post("/", middleware.RequireRole("super_admin"), wargaHandler.Create)
	warga.Put("/:nik", middleware.RequireRole("super_admin"), wargaHandler.Update)
	warga.Delete("/:nik", middleware.RequireRole("super_admin"), wargaHandler.Delete)
	warga.Get("/export/excel", middleware.RequireRole("super_admin"), wargaHandler.ExportExcel)
	warga.Post("/import/csv", middleware.RequireRole("super_admin"), wargaHandler.ImportCSV)

	kkGroup := api.Group("/keluarga", middleware.JWTMiddleware())
	kkGroup.Get("/", wargaHandler.GetAllKK)
	kkGroup.Get("/:no_kk", wargaHandler.GetKKDetails)

	// --- MODULE 3: EKONOMI DESA & UMKM (DENGAN GIS) ---
	umkmHandler := handlers.NewUmkmHandler(pool)
	umkm := api.Group("/umkm")
	umkm.Get("/", umkmHandler.GetAll)                                         // Public & Admin filter
	umkm.Get("/katalog", umkmHandler.GetPublicCatalog)                        // Katalog produk
	umkm.Get("/gis/spatial", umkmHandler.GetSpatialMarkers)                   // GeoJSON coordinates
	umkm.Get("/:id", umkmHandler.GetByID)
	umkm.Post("/", middleware.JWTMiddleware(), umkmHandler.Create)            // Multi-step form
	umkm.Put("/:id", middleware.JWTMiddleware(), umkmHandler.Update)
	umkm.Patch("/:id/verifikasi", middleware.RequireRole("super_admin"), umkmHandler.VerifyNIB)
	umkm.Delete("/:id", middleware.RequireRole("super_admin"), umkmHandler.Delete)

	// --- MODULE 4: LAYANAN PERSURATAN OTOMATIS (SKU, DOMISILI, SKTM) ---
	suratHandler := handlers.NewSuratHandler(pool)
	surat := api.Group("/persuratan")
	surat.Get("/verify/:token", suratHandler.VerifyQRCode)                    // Publik verifikasi QR Code
	surat.Get("/", middleware.JWTMiddleware(), suratHandler.GetAll)           // Filter status, jenis
	surat.Get("/:id", middleware.JWTMiddleware(), suratHandler.GetByID)
	surat.Post("/", middleware.JWTMiddleware(), suratHandler.SubmitApplication)
	surat.Patch("/:id/approve", middleware.RequireRole("super_admin"), suratHandler.ApproveAndSign)
	surat.Patch("/:id/reject", middleware.RequireRole("super_admin"), suratHandler.Reject)
	surat.Get("/:id/pdf", middleware.JWTMiddleware(), suratHandler.GenerateOfficialPDF)

	// --- MODULE 5: PENGADUAN & ASPIRASI WARGA ---
	aduanHandler := handlers.NewPengaduanHandler(pool)
	aduan := api.Group("/pengaduan", middleware.JWTMiddleware())
	aduan.Get("/", aduanHandler.GetAll)
	aduan.Post("/", aduanHandler.Create)
	aduan.Patch("/:id/status", middleware.RequireRole("super_admin"), aduanHandler.UpdateStatus)
	aduan.Post("/:id/tanggapan", middleware.RequireRole("super_admin"), aduanHandler.AddResponse)

	// --- MODULE 6: INFORMASI DESA & APBDES TRANSPARANSI ---
	infoHandler := handlers.NewInfoHandler(pool)
	api.Get("/berita", infoHandler.GetBerita)
	api.Get("/berita/:slug", infoHandler.GetBeritaBySlug)
	api.Post("/berita", middleware.RequireRole("super_admin"), infoHandler.CreateBerita)

	apbdes := api.Group("/apbdes")
	apbdes.Get("/", infoHandler.GetAPBDesSummary)                             // Ringkasan realisasi APBDes
	apbdes.Get("/:tahun", infoHandler.GetAPBDesByYear)
	apbdes.Post("/", middleware.RequireRole("super_admin"), infoHandler.SaveAPBDes)

	// --- MODULE 7: AUDIT TRAIL & SYSTEM LOGS ---
	logHandler := handlers.NewAuditHandler(pool)
	api.Get("/system/audit-logs", middleware.RequireRole("super_admin"), logHandler.GetLogs)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Server Golang berjalan pada http://0.0.0.0:%s", port)
	log.Fatal(app.Listen(":" + port))
}
`;

export const golangJwtMiddleware = `package middleware

import (
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/golang-jwt/jwt/v5"
)

func getJWTSecretKey() []byte {
	return []byte(os.Getenv("JWT_SECRET"))
}

type Claims struct {
	UserID      string   \`json:"sub"\`
	Name        string   \`json:"name"\`
	Email       string   \`json:"email"\`
	Role        string   \`json:"role"\`
	Permissions []string \`json:"permissions"\`
	jwt.RegisteredClaims
}

// JWTMiddleware memvalidasi Authorization Bearer Token
func JWTMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		authHeader := c.Get("Authorization")
		if authHeader == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Akses ditolak: Header Authorization tidak ditemukan",
			})
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Format token tidak valid. Gunakan: Bearer <token_jwt>",
			})
		}

		tokenString := parts[1]
		token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fiber.NewError(fiber.StatusUnauthorized, "Metode enkripsi token tidak valid")
			}
			return getJWTSecretKey(), nil
		})

		if err != nil || !token.Valid {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Token sesi tidak valid atau telah kedaluwarsa",
			})
		}

		claims, ok := token.Claims.(*Claims)
		if !ok {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "Gagal membaca claims token",
			})
		}

		c.Locals("user", claims)
		return c.Next()
	}
}

// RequireRole membatasi endpoint berdasarkan role pengguna (RBAC)
func RequireRole(roles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userClaims, ok := c.Locals("user").(*Claims)
		if !ok {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error": "Akses ditolak: Data otentikasi tidak lengkap",
			})
		}

		for _, role := range roles {
			if userClaims.Role == role {
				return c.Next()
			}
		}

		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
			"error": "Hak akses tidak mencukupi untuk mengeksekusi aksi ini",
		})
	}
}
`;

export const golangSqlInjectionDefense = `package repository

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
)

type WargaRepository struct {
	db *pgxpool.Pool
}

func NewWargaRepository(db *pgxpool.Pool) *WargaRepository {
	return &WargaRepository{db: db}
}

// SearchWargaSafe menggunakan Parameterized Query ($1, $2)
// Kebal 100% terhadap serangan SQL Injection seperti: ' OR '1'='1
func (r *WargaRepository) SearchWargaSafe(ctx context.Context, nik, keyword, rt, rw string, limit, offset int) ([]WargaDTO, error) {
	query := \`
		SELECT 
			w.id, w.nik, w.no_kk, w.nama_lengkap, w.jenis_kelamin, 
			w.tempat_lahir, w.tanggal_lahir, w.pekerjaan, w.rt, w.rw, 
			w.status_kesejahteraan, w.kategori_bansos
		FROM warga w
		WHERE ($1 = '' OR w.nik = $1)
		  AND ($2 = '' OR w.nama_lengkap ILIKE '%' || $2 || '%')
		  AND ($3 = '' OR w.rt = $3)
		  AND ($4 = '' OR w.rw = $4)
		ORDER BY w.nama_lengkap ASC
		LIMIT $5 OFFSET $6
	\`

	rows, err := r.db.Query(ctx, query, nik, keyword, rt, rw, limit, offset)
	if err != nil {
		return nil, fmt.Errorf("query warga gagal: %w", err)
	}
	defer rows.Close()

	var results []WargaDTO
	for rows.Next() {
		var w WargaDTO
		if err := rows.Scan(
			&w.ID, &w.NIK, &w.NoKK, &w.NamaLengkap, &w.JenisKelamin,
			&w.TempatLahir, &w.TanggalLahir, &w.Pekerjaan, &w.RT, &w.RW,
			&w.StatusKesejahteraan, &w.KategoriBansos,
		); err != nil {
			return nil, err
		}
		results = append(results, w)
	}

	return results, nil
}
`;

export const dockerComposePostgres = `version: '3.8'

services:
  postgres_si_warga:
    image: postgis/postgis:16-3.4
    container_name: si_warga_postgres_db
    restart: always
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD in .env}
      POSTGRES_DB: si_warga_db
      PGDATA: /var/lib/postgresql/data/pgdata
    ports:
      - "5432:5432"
    volumes:
      - pgdata_siwarga:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d si_warga_db"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  pgdata_siwarga:
    driver: local
`;

export const neonDbGuideText = `# Panduan Integrasi NeonDB (Serverless PostgreSQL)

NeonDB (https://neon.tech) adalah database PostgreSQL serverless kelas produksi yang mendukung skalabilitas instan dan branching database.

### 1. Dapatkan Connection String NeonDB
Buat project baru di konsol NeonDB, pilih region terdekat (misal: 'ap-southeast-1' Singapura), lalu salin Connection URI:
\`postgres://neondb_owner:YOUR_PASSWORD@ep-cool-river-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require\`

### 2. Environment Variables (.env)
\`\`\`env
DATABASE_URL=postgres://neondb_owner:YOUR_PASSWORD@ep-cool-river-123456.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
JWT_SECRET=<SET_64_HEX_RANDOM_SECRET_VIA_ENV>
PORT=8080
APP_ENV=production
\`\`\`

### 3. Migrasi Schema & PostGIS Extension
Jalankan file DDL yang tersedia di tab DDL Schema SQL ke query editor NeonDB.
PostGIS diaktifkan dengan perintah: \`CREATE EXTENSION IF NOT EXISTS "postgis";\`
`;
