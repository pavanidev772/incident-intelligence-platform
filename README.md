# IncidentIQ – AI Incident Intelligence Platform

A full-stack incident management and investigation platform built using React, FastAPI, Python, and PostgreSQL.

## Overview

IncidentIQ is designed to help operations teams report, track, investigate, and manage technical incidents through a centralized dashboard.

The platform provides incident tracking, investigation notes, activity history, analytics, and preliminary investigation suggestions.

## Key Features

- **User Authentication** – Registration and login using JWT-based authentication.
- **Incident Reporting** – Create incidents with descriptions, categories, and priorities.
- **Incident Tracking** – Track incidents through Open, Investigating, Monitoring, and Resolved statuses.
- **Investigation Assistant** – Generate preliminary investigation suggestions using predefined rules.
- **Investigation Notes** – Record and review investigation findings.
- **Activity History** – Track important actions performed on incidents.
- **Analytics Dashboard** – View incident priorities, categories, and resolution progress.
- **Profile Management** – Manage basic profile information in the browser.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Development Tool | Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL (Neon) |
| ORM | SQLAlchemy |
| Authentication | JWT |
| API Documentation | Swagger UI |

## Project Structure

```text
incident-intelligence-platform/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   └── auth.py
├── public/
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── package.json
└── README.md
```

## Local Installation and Setup

### Prerequisites

- Python 3.12+
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/pavanidev772/incident-intelligence-platform.git
cd incident-intelligence-platform
```

### 2. Set up the backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Configure your backend environment variables in `backend/.env`. Never commit passwords, secret keys, or database credentials.

Start the backend:

```powershell
python -m uvicorn main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open a second terminal in the project root:

```bash
npm install
npm run dev
```

Open the local frontend URL displayed in the terminal, usually:

`http://localhost:5173`

Configure the frontend API URL through the root `.env` file.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check backend health |
| GET | `/incidents` | Retrieve incidents |
| POST | `/incidents` | Create an incident |
| GET | `/incidents/{id}` | Retrieve incident details |
| PATCH | `/incidents/{id}/status` | Update incident status |
| POST | `/incidents/{id}/notes` | Add an investigation note |
| GET | `/incidents/{id}/notes` | Retrieve investigation notes |
| GET | `/incidents/{id}/activities` | Retrieve activity history |
| POST | `/incidents/{id}/investigate` | Generate investigation suggestions |

## Investigation Engine

The investigation assistant uses predefined keyword-based rules to suggest possible causes, impact assessments, and investigation steps.

These are preliminary suggestions, not verified root causes or predictions from a trained machine-learning model.

## Project Status

Core features have been implemented and tested locally. Additional testing, security improvements, and deployment verification are ongoing.

## Future Improvements

- Enhanced mobile experience
- Improved profile synchronisation
- Additional security testing
- Production deployment improvements
## Application Screenshots

### Login Page
![IncidentIQ Login Page](Login%20page.png)

### Dashboard
![IncidentIQ Dashboard](Dashboard.png)

### Incidents List
![IncidentIQ Incidents](Incidents_Page.png)

### Incident Details
![IncidentIQ Incident Details](Incident%20details%20page.png)

### Analytics Dashboard
![IncidentIQ Analytics](Analytics%20page.png)



## Author

**Meda Pavani**

GitHub: [@pavanidev772](https://github.com/pavanidev772)
