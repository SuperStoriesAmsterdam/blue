FROM node:18-alpine
WORKDIR /app
COPY package.json ./
COPY server.js ./
COPY widget/ ./widget/
COPY context/ ./context/
EXPOSE 3000
CMD ["node", "server.js"]
