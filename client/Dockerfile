# ---------- Build stage ----------
FROM node:18-alpine AS build

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy env file so Vite sees it at build time
COPY .env ./

# Copy source code
COPY . .

# Build React app (Vite → dist/)
RUN npm run build


# ---------- Production stage ----------
FROM nginx:alpine

# Copy built assets from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration (already listens on 8080)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Cloud Run expects 8080
EXPOSE 8080

# Run nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
