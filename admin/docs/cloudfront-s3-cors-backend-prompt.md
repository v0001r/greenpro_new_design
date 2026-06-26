# CloudFront / S3 CORS for admin browser (optional if using Next proxy)

The admin app now builds ZIP archives by fetching files through **`GET /admin/zip-asset-proxy?url=…`** (Next.js route). That **server-side** fetch does **not** use the browser’s CORS rules, so **Nest `ALLOWED_CORS_ORIGINS` does not fix CloudFront** for the old client-only ZIP flow.

If you still want **direct** browser access to objects (e.g. opening a file in a new tab from a full CloudFront URL without going through Next), configure CORS on **S3** (and ensure **CloudFront** forwards `Origin` and CORS headers).

## Why backend CORS is not enough

- `ALLOWED_CORS_ORIGINS` on **NestJS** only affects responses from **your API host** (e.g. `https://gp-backend-…onrender.com`).
- Document links often point to **`https://xxx.cloudfront.net/uploads/...`**.
- The browser talks to **CloudFront**, not Nest, for those URLs. Only **S3 bucket CORS** (+ CloudFront behaviour) matters for `fetch()` / `xhr` from `https://your-admin.vercel.app` or `http://localhost:3004`.

## S3 bucket CORS example

Apply on the bucket that backs your distribution (adjust origins to your real admin + vendor hosts):

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedOrigins": [
      "http://localhost:3004",
      "http://127.0.0.1:3004",
      "https://cursor-greenpro-admin-mern-cyan.vercel.app",
      "https://greenpro-portals.vercel.app",
      "https://admin-nine-beta-48.vercel.app"
    ],
    "ExposeHeaders": ["Content-Length", "Content-Type", "ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

Do **not** put file URLs (e.g. `https://d1y07fzjw65c2j.cloudfront.net/dummy.png`) in `AllowedOrigins`; only **web app origins** (scheme + host + port).

## CloudFront

- Use a behaviour that passes **GET/HEAD** for `/uploads/*` to the correct S3 origin.
- Either:
  - Forward **CORS** from S3 (response headers policy), or  
  - Add a **response headers policy** that sets `Access-Control-Allow-Origin` to specific origins (mirror the list above).

## Optional: signed URLs

If objects are private and you use signed URLs, CORS still applies to the **browser origin** when reading the response body in JS.

## Frontend note

ZIP download uses **`/admin/zip-asset-proxy`** so **no S3 CORS is required for ZIP** once this route is deployed. Direct links and other features may still benefit from bucket CORS.
