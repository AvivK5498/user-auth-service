FROM node:22-slim AS base
WORKDIR /app
ENV NODE_ENV=production

# Install dependencies
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci --include=dev

# Build stage
FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
RUN npx tsc

# Production stage
FROM base AS production
RUN addgroup --system --gid 1001 appgroup && \
    adduser --system --uid 1001 appuser

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "\
    fetch('http://localhost:3000/api/auth/login', {\
      method: 'POST',\
      headers: {'Content-Type': 'application/json'},\
      body: JSON.stringify({email: 'user@example.com', password: 'user123'})\
    }).then(r => r.status === 200 ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

CMD ["node", "dist/index.js"]
