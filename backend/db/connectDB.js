import mongoose from "mongoose";

const connectMongoDB = async () =>{
  try {
    const mongoUri = new URL(process.env.MONGODB_URI)
    mongoUri.searchParams.set("retryWrites", "false")
    const conn = await mongoose.connect(mongoUri.toString(), {
      retryWrites: false,
    })
    console.log(`Connected To MongoDB Successfully: ${conn.connection.host}`)
  } catch (error) {
    throw new Error(`Error connecting to MongoDB: ${error.message}`, { cause: error })
  }
}

export default connectMongoDB;