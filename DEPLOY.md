# Deploy HireGenie for free

Netlify hosts the frontend. Render hosts the backend. MongoDB Atlas holds the data.
(PostgreSQL/Prisma in the README is not used by the server.)

## 0. Put this code on your GitHub
Replace the files in your repo (or your fork) with the ones in this folder and push.

## 1. Database: MongoDB Atlas
1. Create a free (M0) cluster and a database user.
2. Network Access: allow `0.0.0.0/0` (Render free has no fixed IP, so use a strong password).
3. Copy the connection string and add a database name:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/hiregenie`

## 2. AI key
Create an API key at https://console.groq.com/keys

## 3. Backend: Render
New > Blueprint > pick the repo (it reads `render.yaml`). Fill in:

    MONGO_URI=<your Atlas string>
    GROQ_API_KEY=<your Groq key>
    FRONTEND_URL=https://placeholder.netlify.app
    GITHUB_ACCESS_TOKEN=<GitHub token, or leave empty>

When it is live, open `https://YOUR-API.onrender.com/api/health`. You should see `"status":"ok"`.

## 4. Frontend: Netlify
1. Add new project > Import from GitHub > pick the repo (it reads `netlify.toml`).
2. Before deploying, add the environment variable:

       VITE_API_URL=https://YOUR-API.onrender.com

3. Deploy.

## 5. Connect the two
In Render, set `FRONTEND_URL` to your real Netlify address (`https://your-site.netlify.app`) and save.
It redeploys by itself.

## 6. Test
Sign up, upload a resume PDF under 2 MB, run the analysis, open each dashboard tab.

## If something fails
| What you see | Fix |
|---|---|
| Signup fails, console says CORS | `FRONTEND_URL` must match the Netlify address exactly |
| Requests go to `localhost` | Set `VITE_API_URL`, then redeploy Netlify with cleared cache |
| First request takes about a minute | Render free service was asleep |
| Render log: MongoDB connection error | Check password and Network Access |
| Generic-looking AI results | Check `GROQ_API_KEY` and Render logs for 429 (rate limit) |
