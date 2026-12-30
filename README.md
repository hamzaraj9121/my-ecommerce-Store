This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Authentication

- `POST /api/auth/register` creates customer accounts only.
- `POST /api/auth/login` creates a database-backed session.
- `POST /api/auth/logout` revokes the current session.
- `GET /api/auth/me` returns the authenticated user or `401`.

Set `MONGODB_URI` and `APP_ORIGIN` before using the authentication APIs. Customer password reset email also requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`. Production authentication rate limits are stored in MongoDB; development limits are process-local and reset when the server restarts.

Admin product image uploads require `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the server environment (including Vercel). The API secret must never use a `NEXT_PUBLIC_` prefix. Admins upload JPG, PNG, or WebP images directly to the fixed `products` folder; each image is limited to 3 MB and products to six images.

Create the first admin interactively with `npm run provision:admin` (Node.js 22.18 or newer). The script prompts for the admin details and hides password input. It can only bootstrap the first admin; if interrupted after claiming the bootstrap lock, inspect the `_auth_bootstrap` collection before retrying.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
