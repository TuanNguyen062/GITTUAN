# Nhóm 21 — Exoplanet

Dự án Exoplanet (kèm các thành phần NEXUS) được chia sẻ từ `NHOM21DETAI_EXOPLANET_FULL.zip`.

## Khởi chạy

Yêu cầu Node.js.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Điền `GEMINI_API_KEY` vào `.env.local` nếu sử dụng chức năng Gemini. Không commit API key hoặc file `.env.local` lên GitHub.

## Nội dung

- `src/`: mã nguồn React, TypeScript và game Exoplanet.
- `public/`: assets, âm thanh, hình ảnh, video.
- `server.ts`: Express server.
- `package.json`: scripts và dependencies.

Dữ liệu trạng thái cá nhân, bản sao dự án cũ trong `NEXUS_PROJECT/` và log AI Studio không nằm trong bản chia sẻ này.
