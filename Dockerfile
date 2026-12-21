# syntax=docker/dockerfile:1

# 1단계: 빌드 (devDependencies까지 설치해 dist/를 만든다)
FROM node:22-alpine AS build
WORKDIR /app
# package*.json만 먼저 복사해 소스가 바뀌어도 의존성 레이어는 캐시를 재사용한다.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2단계: 실행 (운영 의존성과 dist/, server/만 담는다)
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=5432 \
    TZ=Asia/Seoul
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist dist
COPY server server
# node 이미지에 기본으로 있는 root가 아닌 사용자로 실행한다.
USER node
EXPOSE 5432
# npm start 대신 node를 직접 띄워 docker stop 신호를 바로 받게 한다.
# 설정은 .env 대신 compose 환경변수(PORT, BACKEND_URL)로 받는다.
CMD ["node", "server/index.js"]
