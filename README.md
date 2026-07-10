# Family Birthday Calendar 🎂

A full-stack web application for managing family birthdays, built with **HTML, CSS, JavaScript, Node.js, Express, and SQLite (sql.js)**.

## Prerequisites

Before running the project, make sure you have the following installed:

* **Node.js** (version 18 or later recommended)
* **npm** (included with Node.js)

You can verify the installation by running:

```bash
node -v
npm -v
```

## Installation

1. Clone the repository:

```bash
git clone https://github.com/<your-username>/<repository-name>.git
```

2. Navigate to the project directory:

```bash
cd <repository-name>
```

3. Install the project dependencies:

```bash
npm install
```

## Running the Application

Start the server by running:

```bash
npm start
```

If no custom port is specified, the application will start on:

```
http://localhost:3001
```

Open the URL above in your browser to use the application.

## Database

The application uses **SQLite (sql.js)** for data persistence.

* If the database file does not exist, it will be created automatically.
* On first launch, the database is populated with sample family members.

## Features

* Interactive monthly birthday calendar
* Upcoming birthdays overview
* Add, edit and remove family members
* Optional profile pictures
* Automatic age calculation
* Persistent SQLite database
* Local storage fallback if the backend is unavailable

## Technologies

* HTML5
* CSS3
* Vanilla JavaScript
* Node.js
* Express
* SQLite (sql.js)

## Project Structure

```
.
├── server.js
├── calendario_familia.html
├── package.json
├── package-lock.json
├── calendario_familia.db
└── node_modules/
```
