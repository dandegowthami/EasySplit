const Group=require("../models/group");
const User=require("../models/User");
const Expense=require("../models/expense");
const Settlement=require("../models/settlement");

const createGroup=async (req,res,next)=>{
    try{
        const {name}=req.body;
        const group=await Group.create({
            name,
            createdBy:req.user.id,
            members:[req.user.id], 
        });
        res.status(201).json({group});
    }catch(err){
        next(err);
    }
}

const addMember=async (req,res,next)=>{
    try{
        const {groupId}=req.params;
        const email=req.body.email?.trim().toLowerCase();

        const group=await Group.findById(groupId);
        if(!group){
            const err= new Error("Group Not Found");
            err.statusCode=404;
            throw err;
        }
        if (group.createdBy.toString()!==req.user.id){
            const err=new Error("Only the group creator can add member");
            err.statusCode=403;
            throw err
        }
        const userToAdd=await User.findOne({email});
        if(!userToAdd){
            const err=new Error("No User found with that email");
            err.statusCode=409;
            throw err;
        }
        if(group.members.some((memberId) => memberId.toString() === userToAdd._id.toString())){
            const err=new Error ("User is already a member of this group");
            err.statusCode=409;
            throw err;
        }

        group.members.push(userToAdd._id);
        await group.save()
        res.status(200).json({group});
    }catch(err){
        next(err);
    }
};

const getMyGroups=async (req,res,next)=>{
    try{
        const groups=await Group.find({members:req.user.id}).populate(
            "members",
            "name email"
        );
        res.status(200).json({groups});
    }catch(err){
        next(err);
    }
};

const getGroupById=async (req,res,next)=>{
    try{
        const group=await Group.findById(req.params.groupId).populate(
            "members",
            "name email"
        );
        if(!group){
            const err=new Error("group not found");
            err.statusCode=404;
            throw err;
        }
        if(!group.members.map((m)=>m._id.toString()).includes(req.user.id)){
            const err=new Error("You are not a member of this group");
            err.statusCode=403;
            throw err;
        }
        res.status(200).json({group});
    }catch(err){
        next(err);
    }
};
const removeMember = async (req, res, next) => {
  try {
    const { groupId, userId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      const err = new Error("Group not found");
      err.statusCode = 404;
      throw err;
    }

    if (group.createdBy.toString() !== req.user.id) {
      const err = new Error("Only the group creator can remove members");
      err.statusCode = 403;
      throw err;
    }

    if (userId === group.createdBy.toString()) {
      const err = new Error("The group creator cannot be removed");
      err.statusCode = 400;
      throw err;
    }

    if (!group.members.some((memberId) => memberId.toString() === userId)) {
      const err = new Error("User is not a member of this group");
      err.statusCode = 404;
      throw err;
    }

    const [hasExpenses, hasSettlements] = await Promise.all([
      Expense.exists({
        group: groupId,
        $or: [{ paidBy: userId }, { "splitBetween.user": userId }],
      }),
      Settlement.exists({
        group: groupId,
        $or: [{ from: userId }, { to: userId }],
      }),
    ]);

    if (hasExpenses || hasSettlements) {
      const err = new Error("Members with expense or settlement history cannot be removed");
      err.statusCode = 409;
      throw err;
    }

    group.members = group.members.filter((m) => m.toString() !== userId);
    await group.save();

    res.status(200).json({ group });
  } catch (err) {
    next(err);
  }
};

const deleteGroup = async (req, res, next) => {
    try {
        const group = await Group.findById(req.params.groupId);
        if (!group) {
            const err = new Error("Group not found");
            err.statusCode = 404;
            throw err;
        }
        if (group.createdBy.toString() !== req.user.id) {
            const err = new Error("Only the group creator can delete this group");
            err.statusCode = 403;
            throw err;
        }
        await Promise.all([
            Expense.deleteMany({ group: group._id }),
            Settlement.deleteMany({ group: group._id }),
        ]);
        await group.deleteOne();
        res.status(204).send();
    } catch (err) {
        next(err);
    }
};

module.exports = { createGroup, addMember, removeMember, deleteGroup, getMyGroups, getGroupById };