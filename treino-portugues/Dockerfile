FROM node:24-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
ENV DB_FILE=/data/questoes.db
VOLUME /data
EXPOSE 3000
CMD ["node","server.js"]
