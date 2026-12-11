FROM node:26.14.0-alpine

COPY ./aliases /etc/profile.d/aliases.sh

RUN chmod +x /etc/profile.d/aliases.sh

RUN npm install -g pnpm@12.26.0

RUN apk update && apk add --no-cache \
  jq \
  openssl
