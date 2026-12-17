import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authcontext";
import { getMyGroups, createGroup, addMember, removeMember, deleteGroup } from "../api/group";
import styles from "../styles/pages/GroupPage.module.css";

function GroupsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const [openAddFormFor, setOpenAddFormFor] = useState(null);
  const [memberEmail, setMemberEmail] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [memberError, setMemberError] = useState("");
  const [loadError, setLoadError] = useState("");

  const fetchGroups = async () => {
    try {
      const response = await getMyGroups();
      setGroups(response.data.groups);
      setLoadError("");
    } catch (err) {
      setLoadError(err.response?.data?.message || "Unable to load groups. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(fetchGroups);
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    setCreating(true);
    setError("");
    try {
      await createGroup(newGroupName.trim());
      setNewGroupName("");
      fetchGroups();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create group");
    } finally {
      setCreating(false);
    }
  };

  const handleAddMember = async (e, groupId) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;

    setAddingMember(true);
    setMemberError("");
    try {
      await addMember(groupId, memberEmail.trim());
      setMemberEmail("");
      setOpenAddFormFor(null);
      fetchGroups();
    } catch (err) {
      setMemberError(err.response?.data?.message || "Failed to add member");
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (groupId, memberId) => {
    if (!window.confirm("Remove this member from the group?")) return;
    try {
      await removeMember(groupId, memberId);
      fetchGroups();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove member");
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (!window.confirm("Delete this group and its history?")) return;
    try {
      await deleteGroup(groupId);
      setGroups((currentGroups) => currentGroups.filter((group) => group._id !== groupId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete group");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch {
      setError("Unable to log out. Please check your connection and try again.");
    }
  };

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Link to="/dashboard" className={styles.logo}>EasySplit</Link>
        <Link to="/dashboard" className={styles.navItem}>Dashboard</Link>
        <Link to="/groups" className={`${styles.navItem} ${styles.navItemActive}`} aria-current="page">Groups</Link>
        <div className={styles.sidebarFooter}>
          <span className={styles.userName}>{user?.name}</span>
          <span className={styles.userEmail}>{user?.email}</span>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </aside>
      <main className={styles.main}>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>Your Groups</h2>
        <p className={styles.pageSubtitle}>
          Create a group, add members, and start splitting expenses
        </p>
      </div>

      <div className={styles.createCard}>
        <div className={styles.createIcon}>➕</div>
        <div className={styles.createContent}>
          <form className={styles.createForm} onSubmit={handleCreateGroup}>
            <input
              className={styles.createInput}
              type="text"
              placeholder="Name a new group, e.g. Goa Trip"
              aria-label="New group name"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              required
            />
            <button className={styles.btnPrimary} type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Group"}
            </button>
          </form>
          {error && <p className={styles.errorText} role="alert">{error}</p>}
        </div>
      </div>

      <h3 className={styles.sectionTitle}>All Groups</h3>

      {loading ? (
        <p className={styles.loadingText} role="status">Loading groups...</p>
      ) : loadError ? (
        <p className={styles.errorText} role="alert">{loadError}</p>
      ) : groups.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📂</div>
          <p className={styles.emptyText}>
            No groups yet — create one above to get started.
          </p>
        </div>
      ) : (
        <div className={styles.groupsGrid}>
          {groups.map((group) => {
            const isCreator = String(group.createdBy) === String(user.id);
            const isAddFormOpen = openAddFormFor === group._id;

            return (
              <div key={group._id} className={styles.groupCard}>
                <Link to={`/groups/${group._id}`} className={styles.groupCardTop}>
                  <div className={styles.groupIcon}>
                    {group.name?.[0]?.toUpperCase() || "G"}
                  </div>
                  <div>
                    <p className={styles.groupName}>{group.name}</p>
                    <p className={styles.groupMeta}>
                      {group.members.length} member
                      {group.members.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </Link>

                <div className={styles.memberList}>
                  {group.members.map((member) => (
                    <span key={member._id} className={styles.memberChip}>
                      <span className={styles.memberChipAvatar}>
                        {member.name?.[0]?.toUpperCase() || "?"}
                      </span>
                      {member.name}
                      {isCreator &&
                        String(member._id) !== String(group.createdBy) && (
                          <button
                            type="button"
                            className={styles.memberRemoveBtn}
                            aria-label={`Remove ${member.name} from ${group.name}`}
                            onClick={() => handleRemoveMember(group._id, member._id)}
                          >
                            ×
                          </button>
                        )}
                    </span>
                  ))}
                </div>

                {isCreator && (
                  <div className={styles.addMemberSection}>
                    {isAddFormOpen ? (
                      <form
                        className={styles.addMemberForm}
                        onSubmit={(e) => handleAddMember(e, group._id)}
                      >
                        <input
                          className={styles.addMemberInput}
                          type="email"
                          placeholder="friend@example.com"
                          aria-label={`Email address to add to ${group.name}`}
                          value={memberEmail}
                          onChange={(e) => setMemberEmail(e.target.value)}
                          autoFocus
                          required
                        />
                        <button
                          className={styles.btnSmallPrimary}
                          type="submit"
                          disabled={addingMember}
                        >
                          {addingMember ? "..." : "Add"}
                        </button>
                        <button
                          type="button"
                          className={styles.btnSmallGhost}
                          onClick={() => {
                            setOpenAddFormFor(null);
                            setMemberError("");
                          }}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className={styles.addMemberTrigger}
                        onClick={() => {
                          setOpenAddFormFor(group._id);
                          setMemberEmail("");
                          setMemberError("");
                        }}
                      >
                        + Add member
                      </button>
                    )}
                    {isAddFormOpen && memberError && (
                      <p className={styles.errorText} role="alert">{memberError}</p>
                    )}
                  </div>
                )}

                <Link to={`/groups/${group._id}`} className={styles.viewLink}>
                  View details <span>→</span>
                </Link>
                {isCreator && <button className={styles.deleteGroupButton} type="button" onClick={() => handleDeleteGroup(group._id)}>Delete group</button>}
              </div>
            );
          })}
        </div>
      )}
      </main>
    </div>
  );
}

export default GroupsPage;