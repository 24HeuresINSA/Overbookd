FROM node:26.15.1-alpine

COPY ./aliases /etc/profile.d/aliases.sh

RUN chmod +x /etc/profile.d/aliases.sh

RUN npm install -g pnpm@12.30.1

RUN apk update && apk add --no-cache \
  jq \
  openssl
