FROM node:24-bookworm-slim AS toolchain
WORKDIR /srv/aquarium
RUN npm install --global pnpm@11.11.0
ENV CI=true
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/client/package.json packages/client/package.json

FROM toolchain AS build
RUN pnpm --filter @aquarium/api... install --frozen-lockfile
COPY . .
RUN pnpm build --filter=@aquarium/api...

FROM toolchain AS production-deps
RUN pnpm --filter @aquarium/api... install --prod --frozen-lockfile --config.enable-global-virtual-store=false

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /srv/aquarium
COPY --from=production-deps /srv/aquarium/ ./
COPY --from=build /srv/aquarium/packages/shared/dist ./packages/shared/dist
COPY --from=build /srv/aquarium/apps/api/dist ./apps/api/dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","apps/api/dist/index.js"]
