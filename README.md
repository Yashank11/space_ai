# 🛰️ OrbitMind — Live AI Space Situational Awareness Platform

> **AI-Powered Orbital Intelligence, Trajectory Prediction, Anomaly Detection & Conjunction Risk Assessment Engine**

OrbitMind is a live, full-stack Space Situational Awareness (SSA) mission control platform. It continuously ingests satellite and orbital debris telemetry from public data sources (CelesTrak GP / TLE), propagates trajectories using SGP4 physics, identifies abnormal orbital behavior via machine learning (Isolation Forest), predicts close-approach conjunction risks across a 72-hour horizon, and generates explainable, actionable tactical intelligence briefings using a multi-provider LLM cascade (**Groq**, **Gemini**, **Mistral**, and **OpenRouter**).

---

## 📸 Key Features & Capabilities

- 🛰️ **Continuous Orbital Data Ingestion**: Ingests real-time CelesTrak GP orbital elements with an intelligent local caching layer and offline synthetic fallback constellation snapshot.
- 📐 **Physics-Based SGP4 Propagation**: Propagates satellite positions and velocity vectors in ECI (Earth-Centered Inertial) and Geodetic coordinates (lat, lon, alt) across a 72-hour window.
- 🤖 **ML Orbital Anomaly Detection**: Employs an **Isolation Forest** model to continuously analyze altitude loss rate, atmospheric drag coefficients ($\text{BSTAR}$), eccentricity fluctuations, and inclination drifts to detect maneuvers and orbital decays.
- 🔴 **Conjunction & Close Approach Engine**: Evaluates pairwise distances between all tracked objects, calculating Time of Closest Approach (TCA), relative velocity, and SHAP-style risk contributor breakdowns (Proximity, Velocity, Covariance Uncertainty).
- 🧠 **Multi-LLM Intelligence Layer**: Generates explainable Mission Control briefings explaining *why* an event is risky and recommending tactical avoidance maneuvers. Supports live model switching between:
  - **Groq** (`llama-3.3-70b-versatile`)
  - **Google Gemini** (`gemini-2.5-flash-lite`)
  - **Mistral AI** (`mistral-small-latest`)
  - **OpenRouter** (`meta-llama/llama-3.3-70b-instruct`)
  - **Local Deterministic Fallback Engine**
- 🌎 **Interactive 3D Mission Control UI**: Built with **React 18** and **Three.js**, featuring a photorealistic 3D Earth, glowing orbital paths, hazard rays, telemetry inspector drawers, and a Time Machine replay timeline ($-72\text{h} \to +72\text{h}$).

---

## 🏗️ System Architecture

```
                                [ LIVE ORBITAL TELEMETRY ]
                                (CelesTrak GP / JSON / TLE)
                                             │
                                             ▼
                                 [ Data Ingestion Engine ]
                                  (Cache & Snapshot Layer)
                                             │
                                             ▼
                                 [ Orbital State Database ]
                                             │
                 ┌───────────────────────────┴───────────────────────────┐
                 ▼                                                       ▼
  [ SGP4 Orbit Propagation Engine ]                           [ Feature Extraction Engine ]
   (ECI Coordinates & Velocities)                             (ΔAlt, Drag Spikes, Inclination)
                 │                                                       │
                 ▼                                                       ▼
  [ Pairwise Conjunction Engine ]                             [ ML Anomaly Detector ]
   (Min Distance, TCA, Risk Score)                           (Isolation Forest Classifier)
                 │                                                       │
                 └───────────────────────────┬───────────────────────────┘
                                             ▼
                                 [ Multi-LLM Intelligence ]
                       (Groq / Gemini / Mistral / OpenRouter Cascade)
                                             │
                                             ▼
                            [ OrbitMind 3D Mission Control ]
                             (React 18 + Three.js + Tailwind)
```

---

## ⚡ Tech Stack

### **Backend (Python)**
- **Framework**: FastAPI (Async REST API)
- **Physics Engine**: `sgp4` (Keplerian orbital propagation)
- **Machine Learning**: `scikit-learn` (Isolation Forest anomaly scoring), `numpy`
- **Networking & LLM SDKs**: `httpx`, `requests`, `pydantic`
- **Server**: `uvicorn`

### **Frontend (React)**
- **Framework**: React 18 + Vite
- **3D Visualization**: Three.js (WebGL Earth Globe, orbit curves, particle nodes)
- **Styling**: Tailwind CSS (Cyberpunk dark glassmorphism theme)
- **Icons & Charts**: Lucide React, Recharts

---

## 🚀 Quick Start & Installation

### Prerequisites
- **Node.js**: v18.0+ or higher
- **Python**: v3.10+ or higher
- **PowerShell** (for Windows automatic runner script)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/space_ai.git
cd space_ai
```

### 2. Install Dependencies

#### Backend Setup
```bash
cd backend
python -m pip install -r requirements.txt
```

#### Frontend Setup
```bash
cd ../frontend
npm install
```

---

## ⚙️ Running OrbitMind

### Option A: One-Click PowerShell Startup (Windows)
Run the provided startup script from the project root:
```powershell
./start.ps1
```
This automatically launches the FastAPI backend on port `8000` and the React frontend on port `3000`.

---

### Option B: Manual Terminal Startup

1. **Start the FastAPI Backend**:
   ```bash
   cd backend
   python -m uvicorn app.main:app --reload --port 8000
   ```

2. **Start the React Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

3. Open your browser at:
   - **Frontend UI**: [http://localhost:3000](http://localhost:3000)
   - **FastAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🔑 Environment Variables & LLM API Keys

OrbitMind comes with multi-provider fallbacks pre-configured. To customize your own API keys, set the following environment variables or configure them in `backend/app/llm_engine.py`:

```env
GROQ_API_KEY=gsk_your_groq_api_key
GEMINI_API_KEY=AIzaSy_your_gemini_api_key
MISTRAL_API_KEY=your_mistral_api_key
OPENROUTER_API_KEY=sk-or-v1-your_openrouter_api_key
```

---

## 📡 API Endpoints Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/stats` | `GET` | Returns high-level dashboard KPIs (Objects tracked, active sats, debris count, anomaly count, conjunction count). |
| `/api/satellites` | `GET` | Returns list of tracked orbital objects with propagated ECI positions at `dt_hours`. |
| `/api/satellites/{id}` | `GET` | Returns detailed telemetry, orbital elements, and 64-point 3D orbit trajectory path. |
| `/api/conjunctions` | `GET` | Returns ranked close approach events sorted by risk score. |
| `/api/anomalies` | `GET` | Returns list of objects flagged with abnormal orbital behavior. |
| `/api/explain-risk` | `POST` | Triggers the LLM Intelligence Layer to generate an explainable risk briefing for a conjunction event. |

---

## 🛡️ Operational Disclaimer

OrbitMind is designed as an **experimental Space Situational Awareness (SSA) & AI research platform**. Operational conjunction assessment in real space mission operations requires high-precision laser/radar tracking observations, precise covariance covariance propagation matrices, and specialized Space Force orbital data.

---

## 📜 License
MIT License © 2026 OrbitMind Team.
