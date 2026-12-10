Campus Clinic Appointment and Service Queue System

A web-based system designed to help students manage clinic appointments and help clinic staff organize appointment requests and service queues.

Project Overview

The Campus Clinic Appointment and Service Queue System aims to improve the clinic appointment process by replacing manual appointment requests with a more organized digital system.

Students can submit appointment requests, while clinic staff can manage appointment information and service queues.

Main Features

- Dashboard overview
- Appointment management
- Queue management
- Student appointment requests
- Appointment status tracking

*Note: Features are planned for implementation and will be updated as development progresses.*

Technology Stack

| Technology | Purpose |
|---|---|
| HTML | Application structure |
| CSS | User interface styling |
| JavaScript | Frontend functionality |
| Vite | Development server and build tool |
| Supabase | Backend services and database |
| PostgreSQL | Relational database |
| GitHub | Version control and collaboration |
| GitHub Actions | Continuous Integration |
| Docker | Application containerization |

Project Structure

```text
campus-clinic/
├── docs/
│   ├── git/
│   └── testing/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   └── main.js
├── tests/
├── index.html
├── package.json
└── README.md
```

Getting Started

Prerequisites

- Node.js
- npm
- Git

Installation

1. Clone the repository:

```bash
git clone https://github.com/darazzhra/campus-clinic-system.git
```

2. Navigate to the project directory:

```bash
cd campus-clinic-system
```

3. Install dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the local URL displayed in the terminal.

Git Branching Strategy

| Branch | Description |
|---|---|
| `main` | Stable application version |
| `develop` | Integration branch |
| `feature/*` | Individual feature development |

 Development Workflow

1. Create a feature branch from `develop`.
2. Develop and test the feature.
3. Push the feature branch to GitHub.
4. Create a Pull Request targeting `develop`.
5. Merge approved features into `develop`.

Repository

GitHub: https://github.com/darazzhra/campus-clinic-system

Project Status

Currently in the initial development stage. The dashboard prototype and Git repository have been initialized. Backend integration, automated testing, and deployment configuration are planned for subsequent development stages.