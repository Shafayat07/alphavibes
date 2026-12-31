// PM2 process config — keeps Alpha Vibes running 24/7 and restarts on crash/reboot.
// Usage on the server:  pm2 start ecosystem.config.js  &&  pm2 save
module.exports = {
  apps: [
    {
      name: "alphavibes",
      script: "npm",
      args: "start", // runs `next start` (serves the production build on PORT)
      cwd: __dirname,
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
      max_restarts: 10,
      autorestart: true,
    },
  ],
};
