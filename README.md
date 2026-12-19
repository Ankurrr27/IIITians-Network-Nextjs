# IIITians Network

A premium portal connecting students, recruiters, and alumni across the Indian Institutes of Information Technology (IIIT) network.
> Owned and maintained by the IIITians Network team.

## Core Features

- **College Directory**: Comprehensive listing of IIIT institutes, managing website details, logos, and campus cover images.
- **Campus Gallery**: Curated photo gallery organized by categories (Infrastructure, Clubs, Events, etc.).
- **Alumni Network**: Database of legacy profiles and alumni details with administrative validation workflows.
- **Opportunities Portal**: Platform for recruiters to submit jobs/internships (subject to admin approval) and students to browse matching posts.
- **Discuss Forum**: A community-oriented discussion board with accounts, voting, and views.
- **Clubs Directory**: Information about tech, cultural, and sports clubs across various campuses.

---

## Security & Administrative Policies

To maintain the safety and quality of the platform, the following access control policies are implemented:

- **College Gallery Uploads**: Adding images to any college gallery is strictly restricted to **Admins** and **Super Admins** to prevent spam and inappropriate uploads.
- **Alumni Verification**: New alumni profiles are verified by administrators before appearing publicly.
- **Job Postings**: Recruiter submissions are placed under a `pending` status until verified and published by admins.
- **Admin Portal**: Fully protected internal console accessible only via designated JWT verification methods.

---

## Getting Started

### Prerequisites

- Node.js 20.9 or later
- npm
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A free [Cloudinary](https://cloudinary.com) account

### Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/Ankurrr27/IIITians-Network-Nextjs.git
   cd IIITians-Network-Nextjs
   npm install
   ```

2. Create your local environment file from the example:

   ```bash
   cp .env.example .env.local
   ```

   On Windows (PowerShell): `Copy-Item .env.example .env.local`

3. Fill in `.env.local` with your own values (see the table below). Use your own MongoDB Atlas cluster and Cloudinary account for local development — never use production credentials.

4. Run the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign JWTs (any long random string) |
| `ADMIN_SETUP_KEY` | Yes | Key required to create the first super admin |
| `CLOUDINARY_CLOUD_NAME` | Yes | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Your Cloudinary API secret |
| `NEXT_PUBLIC_API_BASE_URL` | No | Base URL for API calls; defaults to `/api` |

## Documentation

The user-facing Docusaurus site is integrated at `/docs/`. It is built automatically before `npm run dev` and `npm run build`; to validate or build the docs on their own, run:

```bash
npm run docs:build
```

Add or update user-facing documentation in `docs-site/docs` and its sidebar in `sidebars.ts`. The existing root `docs/` directory remains for project audit and design documents.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

This project is licensed under the [MIT License](LICENSE).