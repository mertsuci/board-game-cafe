# Use a stable, lightweight version of Node
ARG NODE_VERSION=22-alpine
FROM node:${NODE_VERSION} AS dev

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json first
# This allows Docker to cache your "npm install" so it's faster next time
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of your React code
COPY . .

# Security: Give the 'node' user permission to the folder
# and switch to that user so we aren't running as 'root'
RUN chown -R node:node /app
USER node

# Vite uses 5173 by default (Create React App uses 3000)
EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]