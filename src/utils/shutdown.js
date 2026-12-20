export async function closeServer(server, disconnectDatabase) {
  try {
    await new Promise((resolve, reject) => {
      server.close(error => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  } finally {
    await disconnectDatabase();
  }
}
