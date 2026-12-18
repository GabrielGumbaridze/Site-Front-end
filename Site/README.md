# RotorLab front end

React/Vite storefront and admin UI for `FullBack\Myidea_BackEnd`.

## Local development

1. Configure and start the API from `FullBack\Myidea_BackEnd` using its README. The API should listen on `http://localhost:3000`, with `CLIENT_URL=http://localhost:5173`.
2. From this folder, run `npm install` once and then `npm run dev`.

The local front end uses the API at `http://localhost:3000`.

## Deployment

Set `VITE_API_URL` to the deployed FullBack API origin when building the front end. For example, `VITE_API_URL=https://your-api.example.com`. The production default is `https://myidea-back-end.vercel.app`.

The API's `CLIENT_URL` must be set to the deployed front-end origin so CORS and Stripe return links work.
