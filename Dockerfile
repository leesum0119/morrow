FROM node:22-slim

WORKDIR /app

# Match the committed package manager and lockfile policy.
RUN npm install -g pnpm@9.12.0

COPY package.json pnpm-lock.yaml .npmrc ./
RUN CI=1 pnpm install --frozen-lockfile

COPY . .
# Keep a complete app in the image even when publication uses a container-only path.
RUN pnpm build:web && pnpm build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "dist/index.js"]
