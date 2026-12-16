const mongoose=require("mongoose");

const expenseSchema=new mongoose.Schema(
    {
        group:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"Group",
            required:true,
        },
        paidBy:{
            type:mongoose.Schema.Types.ObjectId,
            ref:"User",
            required:true,
        },
        amount:{
            type:Number,
            required:[true,"Amount is required"],
            min:[0.01,"Amount must greater that Zero"],
        },
        splitType:{
            type:String,
            enum:["equal","custom"],
            default:"equal",
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
        },
        splitBetween:[
           { 
            user:{
                type:mongoose.Schema.Types.ObjectId,
                ref:"User",
                required:true,
            },
            share:{
            type:Number,
            required:true,
            min:[0,"share cannot be negative"],
            },
            },
        ],
    },
    {timestamps:true}
);


module.exports=mongoose.model("Expense",expenseSchema);