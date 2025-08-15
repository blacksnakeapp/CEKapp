# Cek Warung App (SaaS Version)

This is a SaaS application for inventory management, featuring a user management system with an admin dashboard, and integration with Google Sheets for data synchronization. The application is built with React, TypeScript, and Tailwind CSS, using Firebase Firestore for data persistence.

## Deployment to Vercel

This project is configured for easy deployment to [Vercel](https://vercel.com/) from a GitHub repository.

### Step 1: Set up Firebase Project

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Click **"Add project"** and follow the steps to create a new project.
3.  In your new project, go to the **Project Settings** (click the gear icon ⚙️ next to "Project Overview").
4.  In the "General" tab, scroll down to "Your apps".
5.  Click the web icon (`</>`) to create a new web app.
6.  Give it a nickname (e.g., "Cek Warung Web App") and click **"Register app"**.
7.  Firebase will provide you with a `firebaseConfig` object. You will need these values for your environment variables in the next step.
8.  After registering, navigate to **Build > Firestore Database** in the left-hand menu.
9.  Click **"Create database"**.
10. Start in **production mode**.
11. Choose a Cloud Firestore location closest to your users.
12. Click **"Enable"**.

### Step 2: Push to GitHub

1.  Create a new repository on [GitHub](https://github.com/new).
2.  Initialize a git repository in your project folder, commit the files, and push them to your new GitHub repository.

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

### Step 3: Deploy to Vercel

1.  Go to your [Vercel Dashboard](https://vercel.com/dashboard).
2.  Click **"Add New... > Project"**.
3.  Import the GitHub repository you just created.
4.  Vercel will automatically detect that it's a React project.
5.  Before deploying, go to the **"Environment Variables"** section.
6.  Add all the variables listed below. **This is the most important step.**
7.  Click **"Deploy"**. Vercel will build and deploy your application.

---

### Required Environment Variables

You **must** set these environment variables in your Vercel project settings for the application to work.

**Firebase Configuration (from Step 1.7):**

*   `VITE_FIREBASE_API_KEY`: Your Firebase API Key.
*   `VITE_FIREBASE_AUTH_DOMAIN`: Your Firebase Auth Domain (e.g., `your-project-id.firebaseapp.com`).
*   `VITE_FIREBASE_PROJECT_ID`: Your Firebase Project ID.
*   `VITE_FIREBASE_STORAGE_BUCKET`: Your Firebase Storage Bucket (e.g., `your-project-id.appspot.com`).
*   `VITE_FIREBASE_MESSAGING_SENDER_ID`: Your Firebase Messaging Sender ID.
*   `VITE_FIREBASE_APP_ID`: Your Firebase App ID.

**Google Cloud & APIs Configuration:**

*   `VITE_GOOGLE_CLIENT_ID`: Your Google OAuth 2.0 Client ID. You can get this from the [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
*   `VITE_MASTER_SPREADSHEET_ID`: The ID of the master Google Sheet that will act as the central database.

**Application Configuration:**

*   `VITE_ADMIN_EMAIL`: The Google email address that will have admin access to the dashboard.

**Note**: The `VITE_` prefix is standard for Vite projects (which this project structure resembles) to expose variables to the client-side code securely.