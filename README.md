
  # Build website from PRD

  This is a code bundle for Build website from PRD. The original project is available at https://www.figma.com/design/WvwpwB1kXmzyKnCtx2LTmK/Build-website-from-PRD.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

  ## Backend setup

  1. Create a MongoDB database (local or Atlas).
  2. Copy backend/.env.example to backend/.env and update the values.
  3. Install backend dependencies:

    `cd backend`

    `npm i`

  4. Start the API server:

    `npm run dev`

  The backend seeds demo users and data on first run. Demo login:

  - Email: alex@example.com
  - Password: password

  ## Deployment (Vercel)

  ### Backend (Vercel)

  1. Create a new Vercel project and set the root directory to `backend`.
  2. Add environment variables:

    - `MONGODB_URI`
    - `JWT_SECRET`
    - `CLIENT_ORIGIN` (your frontend Vercel URL)

  3. Deploy. The API base URL will be your Vercel backend URL (e.g. https://your-api.vercel.app).

  ### Frontend (Vercel)

  1. Create a second Vercel project pointing at the repository root.
  2. Set `VITE_API_URL` to your backend URL plus `/api` (e.g. https://your-api.vercel.app/api).
  3. Deploy.
  