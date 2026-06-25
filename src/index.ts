import dotenv from 'dotenv';

process.on('uncaughtException', err => {
  console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...')
  console.log(err)

  process.exit(1)
})

dotenv.config()
import app from './app';

const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number(process.env.PORT ?? 3000);
const server = app.listen(PORT, HOST, () => {
  console.log(`App running on ${HOST}:${PORT}.`)
});

process.on('unhandledRejection', async err => {
  console.log('UNHANDLED REJECTION! 💥 Shutting down...')
  console.log(err)

  server.close(() => {
    process.exit(1)
  })
})

process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM RECEIVED. Shutting down gracefully')

  server.close(() => {
    console.log('💥 Process terminated!')
  })
})

process.on('SIGINT', async () => {
  console.log('👋 SIGINT RECEIVED. Shutting down gracefully')

  server.close(() => {
    console.log('💥 Process terminated!')
  })
})
