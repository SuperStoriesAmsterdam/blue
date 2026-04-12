FROM node:18-alpine
WORKDIR /app
COPY blue/package.json ./
COPY blue/server.js ./
COPY blue/widget/ ./widget/
COPY blue/context/ ./context/
COPY blue/test.html ./test.html
COPY system-prompt.md ./system-prompt.md
EXPOSE 3000
CMD ["node", "server.js"]
