const express=require("express");
const { body } = require("express-validator");

const {protect}=require("../middlewares/authmiddleware");
const validate = require("../middlewares/validatemiddleware");

const {
    createGroup,
    addMember,
    removeMember,
    deleteGroup,
    getMyGroups,
    getGroupById,
}=require("../controllers/groupcontroller");

const router=express.Router();

router.use(protect);

router.post(
    "/",
    [body("name").trim().notEmpty().withMessage("Group name is required")],
    validate,
    createGroup
);
router.get("/",getMyGroups);
router.get("/:groupId",getGroupById);
router.post(
    "/:groupId/members",
    [body("email").trim().isEmail().withMessage("A valid email is required")],
    validate,
    addMember
);
router.delete("/:groupId/members/:userId",removeMember);
router.delete("/:groupId", deleteGroup);

module.exports=router;
