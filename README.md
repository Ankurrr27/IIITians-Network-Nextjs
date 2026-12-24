![IIITians Network Banner](public/banner.png)

<h1 align="center">IIITIANS NETWORK</h1>

<p align="center">
  <a href="https://www.iiitiansnetwork.in"><img src="https://img.shields.io/badge/Website-iiitiansnetwork.in-06b6d4?style=flat-square&logo=googlechrome&logoColor=white" alt="Website" /></a>
  <a href="https://github.com/IIITiansNetwork-Developers/IIITians-Network-Nextjs/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/IIITiansNetwork-Developers/IIITians-Network-Nextjs/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Maintained_by-IIITians_Network_Team-06b6d4?style=flat-square" alt="Owned and maintained by the IIITians Network Team" />
</p>

<p align="center">
  <a href="https://www.linkedin.com/company/iiitians-network/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="https://www.instagram.com/iiitiansnetwork"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram" /></a>
  <a href="https://x.com/iiitiansnetwork"><img src="https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white" alt="X" /></a>
  <a href="https://youtube.com/@iiitiansnetwork"><img src="https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube" /></a>
  <a href="https://discord.gg/eytqZ7e3BH"><img src="https://img.shields.io/badge/Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord" /></a>
  <a href="https://www.reddit.com/r/t5_fllsp7/s/K2PZSn5MnL"><img src="https://img.shields.io/badge/Reddit-FF4500?style=for-the-badge&logo=reddit&logoColor=white" alt="Reddit" /></a>
  <a href="https://www.facebook.com/share/g/1FMzX87Bom/"><img src="https://img.shields.io/badge/Facebook-1877F2?style=for-the-badge&logo=facebook&logoColor=white" alt="Facebook" /></a>
</p>

<p align="center">
  A portal connecting students, recruiters, and alumni across the Indian Institutes of Information Technology (IIIT) network.
</p>

## Core Features

- **College Directory**: Comprehensive listing of IIIT institutes, managing website details, logos, and campus cover images.
- **Placements**: Yearly and branch-wise placement statistics with campus comparison and trend analytics.
- **Campus Gallery**: Curated photo gallery organized by categories (Infrastructure, Clubs, Events, etc.).
- **Events**: Upcoming and past events across IIIT campuses including hackathons, tech talks, and fests.
- **Alumni Network**: Database of legacy profiles and alumni details with administrative validation workflows.
- **Team**: Current and past team rosters organized by terms, committees, and roles.
- **Opportunities Portal**: Platform for recruiters to submit jobs/internships (subject to admin approval) and students to browse matching posts.
- **Discuss Forum**: A community-oriented discussion board with accounts, voting, and views.
- **Clubs Directory**: Information about tech, cultural, and sports clubs across various campuses.
- **Merchandise**: Official IIITians Network and campus merchandise store.

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Mongoose](https://img.shields.io/badge/Mongoose-880000?style=flat-square&logo=mongoose&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=flat-square&logo=cloudinary&logoColor=white)
![Docusaurus](https://img.shields.io/badge/Docusaurus_3-3ECC5F?style=flat-square&logo=docusaurus&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-22B5BF?style=flat-square)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)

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
   git clone https://github.com/IIITiansNetwork-Developers/IIITians-Network-Nextjs.git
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

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Builds docs (`docs:build`) and starts the Next.js development server |
| `npm run build` | Builds docs (`docs:build`) and creates a production Next.js build |
| `npm run start` | Starts the production Next.js server |
| `npm run lint` | Runs ESLint across the repository |
| `npm run docs:build` | Builds the Docusaurus site into `docs-site-build/` |

## Project Structure

```text
├── src/
│   ├── app/          # Next.js App Router pages, layouts, and API routes
│   ├── components/   # Reusable UI and section components
│   ├── data/         # Static/seed datasets
│   ├── hooks/        # Custom React hooks
│   ├── lib/          # Database, API client, and shared utilities
│   ├── models/       # Mongoose schemas and models
│   ├── theme/        # Theme configuration
│   ├── types/        # TypeScript type definitions
│   └── utils/        # Helper functions
├── docs-site/        # User-facing Docusaurus documentation source
├── docs/             # Project audit and design documents
└── public/           # Static assets, icons, robots.txt, and web manifest
```

## Documentation

The user-facing Docusaurus site is integrated at `/docs/`. It is built automatically before `npm run dev` and `npm run build`; to validate or build the docs on their own, run:

```bash
npm run docs:build
```

Add or update user-facing documentation in `docs-site/docs` and its sidebar in `sidebars.ts`. The existing root `docs/` directory remains for project audit and design documents.

## Contributors

Thanks to all the amazing people who have contributed to **IIITians Network**!

<table align="center">
  <tr>
    <td align="center" width="200">
      <a href="https://github.com/Ankurrr27">
        <img src="https://github.com/Ankurrr27.png?size=160" width="96" height="96" alt="Ankur Singh" /><br />
        <sub><b>Ankur Singh</b></sub>
      </a><br />
      <a href="https://github.com/Ankurrr27"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
    <td align="center" width="200">
      <a href="https://github.com/Parth-Garg2629">
        <img src="https://github.com/Parth-Garg2629.png?size=160" width="96" height="96" alt="Parth Garg" /><br />
        <sub><b>Parth Garg</b></sub>
      </a><br />
      <a href="https://github.com/Parth-Garg2629"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
    <td align="center" width="200">
      <a href="https://github.com/acemaster27">
        <img src="https://github.com/acemaster27.png?size=160" width="96" height="96" alt="Yash Kapoor" /><br />
        <sub><b>Yash Kapoor</b></sub>
      </a><br />
      <a href="https://github.com/acemaster27"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
  </tr>
  <tr>
    <td align="center" width="200">
      <a href="https://github.com/RAJ-VARUN13">
        <img src="https://github.com/RAJ-VARUN13.png?size=160" width="96" height="96" alt="Varun Raj" /><br />
        <sub><b>Varun Raj</b></sub>
      </a><br />
      <a href="https://github.com/RAJ-VARUN13"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
    <td align="center" width="200">
      <a href="https://github.com/KunalK0812">
        <img src="https://github.com/KunalK0812.png?size=160" width="96" height="96" alt="Kunal" /><br />
        <sub><b>Kunal</b></sub>
      </a><br />
      <a href="https://github.com/KunalK0812"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
    <td align="center" width="200">
      <a href="https://github.com/divyanshi555">
        <img src="https://github.com/divyanshi555.png?size=160" width="96" height="96" alt="Divyanshi Purohit" /><br />
        <sub><b>Divyanshi Purohit</b></sub>
      </a><br />
      <a href="https://github.com/divyanshi555"><img src="https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    </td>
  </tr>
</table>

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

## Security

To report a vulnerability, please review [SECURITY.md](SECURITY.md).

## License

This project is licensed under the [MIT License](LICENSE).