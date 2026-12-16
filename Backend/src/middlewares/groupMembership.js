const Group = require("../models/group");

// Loads the group named by req.params.groupId, confirms the authenticated
// user belongs to it, and attaches it as req.group so controllers don't
// have to fetch it again. Must run after `protect`.
const requireGroupMembership = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      const err = new Error("Group not found");
      err.statusCode = 404;
      throw err;
    }

    const isMember = group.members.map((m) => m.toString()).includes(req.user.id);
    if (!isMember) {
      const err = new Error("You are not a member of this group");
      err.statusCode = 403;
      throw err;
    }

    req.group = group;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireGroupMembership };
