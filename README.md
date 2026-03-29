# Semestrix 🎓
### Your College Survival Dashboard
> *Because 74% is a tragedy.*

Semestrix is a single-page web app built for college students who are tired of juggling expenses, attendance, and deadlines across sticky notes, WhatsApp messages, and sheer panic. Everything you need to survive a semester — in one place.

---

## ✨ Features

### 💸 Expense Tracker
- Set a monthly budget and track every rupee you spend
- Categorize expenses — Food, Transport, Recharge, Academic, Other
- Visual progress bar shows how close you are to going broke
- Dashboard alert when you've blown past your budget

### 📊 Attendance Tracker
- Add subjects with a custom required attendance % (default: 75% — Anna University standard)
- Mark present or absent per subject, per day
- Auto-calculates your current attendance percentage in real time
- Shows your **safety margin** — how many classes you can still miss before things get dangerous
- Color coded status: 🟢 SAFE / 🟡 WARNING / 🔴 DANGER
- Alerts on the dashboard when any subject drops below the required threshold

### ⏰ Deadline Board
- Add tasks with subject name and due date
- Auto-sorted by urgency — today, this week, later
- Color coded: 🔴 Overdue / 🔴 Today / 🟡 This Week / 🟢 Later
- Mark tasks as done with strikethrough
- Overdue and due-today tasks trigger alerts on the dashboard

### ⚡ Dashboard
- Live overview of all 3 modules at a glance
- Remaining budget, average attendance %, and pending tasks due today
- Smart alerts panel — budget exceeded, attendance critical, deadlines overdue

---

## 🛠 Tech Stack

| Tech | Usage |
|------|-------|
| React | UI components and state management |
| Tailwind CSS | Styling |
| localStorage | Data persistence (no backend needed) |
| Vite | Build tool and dev server |

---

## 🚀 How to Run Locally

Make sure you have **Node.js** installed. If not, grab it from [nodejs.org](https://nodejs.org).

```bash
# Clone the repo
git clone https://github.com/JerryDev06/semestrix.git

# Navigate into the project
cd semestrix

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser and you're good to go.

> No backend. No login. No setup headaches. Just runs.

---

## 🏗 Built With

- **[Kiro IDE](https://kiro.dev)** — spec-driven AI IDE, built as part of the **AWS User Group Madurai — AI-DLC Skill Sprint**
- Inspired by the very real struggle of every Anna University student trying to stay above 75%

---

## 📌 Why Semestrix?

Most student tools are either too complex or too generic. Semestrix is built specifically for the Indian college student experience — ₹ budgets, 75% attendance cutoffs, and assignment deadlines that sneak up on you. No login, no backend, no nonsense. Just open it and use it.

---

## ⭐ Support

If this saved your semester (or at least made you feel like it might), drop a star on the repo.

It takes 2 seconds and it means a lot — plus it helps other students find it when they're desperately googling "how to track attendance anna university" at 11pm. 😄

[![GitHub stars](https://img.shields.io/github/stars/JerryDev06/semestrix?style=social)](https://github.com/JerryDev06/semestrix/stargazers)

---

## 🙌 Author

**Chris Jericson. R** — [@JerryDev06](https://github.com/JerryDev06)

> *Built during a Sem lab exam. Powered by Tea and deadline anxiety.*
