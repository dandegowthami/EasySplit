const mongoose=require("mongoose");

const connectDB=async()=>{
    try{
        const conn= await mongoose.connect(process.env.MONGO_URI,{
            serverSelectionTimeoutMS:process.env.NODE_ENV==="production"?30000:5000,
        });
        console.log(`MONGODB CONNECTED ${conn.connection.host}`)
    }catch(err){
        console.log(`MONGGODB NOT CONNECTED ${err.message}`)
        process.exit(1)
    }
}

module.exports=connectDB;