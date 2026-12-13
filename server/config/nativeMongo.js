const dns = require("node:dns");
const { MongoClient } = require("mongodb");

/**
 * Native MongoDB Driver connection (used specifically for GET /api/admin/stats).
 *
 * Difference between Mongoose and the Native MongoDB Driver:
 * - Mongoose is an ODM (Object Data Modeling) library that adds schemas, validation,
 *   middleware hooks, and model classes on top of MongoDB.
 * - The native `mongodb` driver (MongoClient) talks directly to MongoDB collections
 *   with zero schema overhead, making it fast and ideal for raw analytics/aggregations.
 */
let client = null;
let nativeDb = null;

async function connectNativeMongo() {
  if (nativeDb) {
    return nativeDb;
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing. Add it to server/.env.");
  }

  client = new MongoClient(process.env.MONGO_URI);
  try {
    await client.connect();
  } catch (firstError) {
    if (String(firstError.message).includes("querySrv")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      client = new MongoClient(process.env.MONGO_URI);
      await client.connect();
    } else {
      client = null;
      throw firstError;
    }
  }

  // client.db() uses the database name from MONGO_URI (e.g., "skillswap").
  nativeDb = client.db();
  console.log("Native MongoDB driver client ready.");
  return nativeDb;
}

function getNativeDb() {
  if (!nativeDb) {
    throw new Error("Native MongoDB client is not connected. Call connectNativeMongo() first.");
  }
  return nativeDb;
}

async function closeNativeMongo() {
  if (client) {
    const activeClient = client;
    client = null;
    nativeDb = null;
    await activeClient.close();
  }
}

module.exports = {
  closeNativeMongo,
  connectNativeMongo,
  getNativeDb
};
