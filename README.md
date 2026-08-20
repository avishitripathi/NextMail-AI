# NextMail AI 📧🤖

NextMail AI is an AI-powered cold email generator built using the **MERN stack** and **Groq AI API**. It helps users create personalized, professional cold emails quickly by generating email content based on the recipient's information, purpose, and user's requirements.

## 🚀 Features

* ✨ **AI-Powered Email Generation** using Groq AI
* 📝 Generate personalized cold emails from user-provided details
* 🎯 Create professional and context-aware email content
* ⚡ Fast AI responses using the Groq API
* 🌐 Full-stack application built with the MERN stack
* 📱 Responsive and user-friendly interface
* 🔐 Environment variables used for sensitive API configuration

## 🛠️ Tech Stack

### Frontend

* React.js
* JavaScript (ES6+)
* HTML5
* CSS3 / Tailwind CSS
* Vite

### Backend

* Node.js
* Express.js

### Database

* MongoDB

### AI

* Groq AI API

### Tools

* Git & GitHub
* VS Code
* npm

## 🏗️ Project Architecture

```text
User
  ↓
React.js Frontend
  ↓
Express.js / Node.js Backend
  ↓
Groq AI API
  ↓
Generated Cold Email
  ↓
React.js UI
```

## 📂 Project Structure

```text
NextMail-AI/
│
├── client/
│   └── nextmail-ai/
│       ├── src/
│       ├── public/
│       ├── package.json
│       └── ...
│
├── server/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   ├── config/
│   ├── package.json
│   └── ...
│
├── .gitignore
├── README.md
└── package.json
```

> The exact folder structure may vary depending on the current implementation.

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/avishitripathi/NextMail-AI.git
cd NextMail-AI
```

### 2. Install Frontend Dependencies

```bash
cd client/nextmail-ai
npm install
```

### 3. Install Backend Dependencies

Navigate to the backend directory and install its dependencies:

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the backend directory and add your configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GROQ_API_KEY=your_groq_api_key
```

Replace the placeholder values with your actual credentials.

**Do not commit your `.env` file to GitHub.**

### 5. Run the Application

Start the backend:

```bash
npm run dev
```

Then start the frontend:

```bash
cd client/nextmail-ai
npm run dev
```

The frontend will normally be available at:

```text
http://localhost:5173
```

## 💡 How It Works

1. The user enters information about the recipient and the purpose of the email.
2. The React frontend sends the request to the Node.js/Express backend.
3. The backend processes the request and communicates with the Groq AI API.
4. Groq generates a personalized cold email.
5. The generated email is returned to the frontend.
6. The user can review and use the generated email.

## 🎯 Use Cases

NextMail AI can be useful for:

* Job seekers reaching out to recruiters
* Students contacting companies for internships
* Professionals making business connections
* Freelancers contacting potential clients
* Networking and outreach campaigns


## 👨‍💻 Author

**Avishi Tripathi**

* GitHub: [@avishitripathi](https://github.com/avishitripathi)

## ⭐ Contributing

Contributions, issues, and feature requests are welcome.

If you find this project useful, consider giving it a ⭐ on GitHub.

## 📄 License

This project is intended for educational and portfolio purposes.
