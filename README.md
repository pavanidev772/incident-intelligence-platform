# Incident Intelligence Platform

A full-stack incident management and investigation platform built with **React, FastAPI, Python, and SQLite**.

## Overview

The Incident Intelligence Platform helps operations teams report, track, investigate, and manage technical incidents through a centralized dashboard.

It provides incident tracking, investigation notes, activity history, analytics, and preliminary investigation suggestions.

## Features

- **Incident Reporting** – Create incidents with descriptions, categories, and priorities.
- **Incident Tracking** – Monitor incidents through Open, Investigating, Monitoring, and Resolved statuses.
- **Investigation Assistant** – Generate preliminary investigation suggestions using predefined rules.
- **Investigation Notes** – Record and review investigation findings.
- **Activity History** – Track important actions performed on incidents.
- **Analytics Dashboard** – View incident priorities, categories, and resolution progress.
- **Profile Management** – Save basic profile details in the browser.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Development Tool | Vite |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| API Documentation | Swagger UI |

## Project Structure

```text
incident-intelligence-platform/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   └── schemas.py
├── public/
├── src/
│   ├── assets/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── package.json
├── package-lock.json
└── README.md
```

## Installation and Setup

### Prerequisites

- Python
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/pavanidev772/incident-intelligence-platform.git
cd incident-intelligence-platform
```

### 2. Set up the backend

Open a terminal in the project directory:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install fastapi "uvicorn[standard]" sqlalchemy pydantic
```

Start the backend:

```powershell
python -m uvicorn main:app --reload
```

Backend URL: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 3. Set up the frontend

Open a second terminal in the project root:

```bash
npm install
npm run dev
```

Open the local frontend URL shown in the terminal, usually:

http://localhost:5173

The SQLite database is created automatically when the backend starts.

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

This project is currently a local prototype.

Authentication, additional security improvements, and online deployment are planned future enhancements.

## Author

**Meda Pavani**

GitHub: [@pavanidev772](https://github.com/pavanidev772)
