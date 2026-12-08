import {
  db,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  createSecondaryUser
} from "./firebase-config.js";

document.addEventListener("DOMContentLoaded", () => {
  // Add user modal selectors
  const userModal = document.getElementById("userModal");
  const openUserModalBtn = document.getElementById("openUserModalBtn");
  const closeUserModalBtn = document.getElementById("closeUserModalBtn");
  const userForm = document.getElementById("userForm");
  const tableBody = document.querySelector(".data-table tbody");

  // Edit user modal selectors
  const editUserModal = document.getElementById("editUserModal");
  const closeEditModalBtn = document.getElementById("closeEditModalBtn");
  const editUserForm = document.getElementById("editUserForm");
  const editUserIdInput = document.getElementById("editUserId");
  const editUserNameInput = document.getElementById("editUserName");
  const editUserRegNoInput = document.getElementById("editUserRegNo");
  const editUserEmailInput = document.getElementById("editUserEmail");
  const editUserRoleSelect = document.getElementById("editUserRole");
  const editUserDeptSelect = document.getElementById("editUserDept");

  // Cache loaded users by Firestore document ID
  let usersById = {};

  // Open and close Add User modal
  if (openUserModalBtn && userModal) {
    openUserModalBtn.addEventListener("click", () => {
      userModal.style.display = "flex";
    });
  }

  if (closeUserModalBtn && userModal) {
    closeUserModalBtn.addEventListener("click", () => {
      userModal.style.display = "none";
    });
  }

  // Close Edit User modal
  if (closeEditModalBtn && editUserModal) {
    closeEditModalBtn.addEventListener("click", () => {
      editUserModal.style.display = "none";
    });
  }

  // Close modals when clicking outside the dialog
  window.addEventListener("click", (e) => {
    if (e.target === userModal) {
      userModal.style.display = "none";
    }
    if (e.target === editUserModal) {
      editUserModal.style.display = "none";
    }
  });

  // Fetch all users from Firestore and populate table rows
  async function fetchUsers() {
    if (!tableBody) return;
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">Loading users...</td></tr>`;
    usersById = {};

    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      tableBody.innerHTML = "";

      if (querySnapshot.empty) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">There is no user data available.</td></tr>`;
        return;
      }

      querySnapshot.forEach((docSnap) => {
        const u = docSnap.data();
        const docId = docSnap.id;
        usersById[docId] = u;

        let badgeClass = "role-student";
        let roleLabel = u.role || "Student";

        if (u.role === "pmo") {
          badgeClass = "role-pmo";
          roleLabel = "PMO Head";
        } else if (u.role === "supervisor") {
          badgeClass = "role-teacher";
          roleLabel = "Faculty";
        }

        const regDisplay = u.regNo ? `<br><small style="color:#64748b;">${u.regNo}</small>` : "";

        tableBody.innerHTML += `
          <tr>
            <td><strong>${u.name || "N/A"}</strong>${regDisplay}</td>
            <td>${u.email || "N/A"}</td>
            <td><span class="role-badge ${badgeClass}">${roleLabel}</span></td>
            <td>${u.department || "N/A"}</td>
            <td>
              <button type="button" class="action-btn-edit" data-id="${docId}">Edit</button>
              <button type="button" class="action-btn-delete" data-id="${docId}">Delete</button>
            </td>
          </tr>
        `;
      });

      bindRowActions();
    } catch (error) {
      console.error("Fetch Error:", error);
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:red;">Error loading users!</td></tr>`;
    }
  }

  // Bind Edit and Delete actions to rendered table rows
  function bindRowActions() {
    document.querySelectorAll(".action-btn-edit").forEach((btn) => {
      btn.addEventListener("click", () => {
        const userId = btn.dataset.id;
        const userRecord = usersById[userId];
        if (!userRecord || !editUserModal) return;

        editUserIdInput.value = userId;
        editUserNameInput.value = userRecord.name || "";
        editUserRegNoInput.value = userRecord.regNo || "";
        editUserEmailInput.value = userRecord.email || "";
        editUserRoleSelect.value = userRecord.role || "student";
        editUserDeptSelect.value = userRecord.department || "Computer Science";

        editUserModal.style.display = "flex";
      });
    });

    document.querySelectorAll(".action-btn-delete").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const userId = btn.dataset.id;
        const userRecord = usersById[userId];
        if (!userId) return;

        const displayTarget = userRecord?.name || userRecord?.email || "this user";
        const confirmed = confirm(`Are you sure you want to delete ${displayTarget}?`);
        if (!confirmed) return;

        btn.disabled = true;
        btn.textContent = "Deleting...";

        try {
          await deleteDoc(doc(db, "users", userId));
          alert("User record deleted successfully.");
          await fetchUsers();
        } catch (error) {
          console.error("Delete User Error:", error);
          alert("Failed to delete user: " + error.message);
          btn.disabled = false;
          btn.textContent = "Delete";
        }
      });
    });
  }

  // Update existing user record in Firestore
  if (editUserForm) {
    editUserForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const userId = editUserIdInput.value;
      const name = editUserNameInput.value.trim();
      const regNo = editUserRegNoInput.value.trim();
      const email = editUserEmailInput.value.trim();
      const role = editUserRoleSelect.value;
      const department = editUserDeptSelect.value;
      const saveBtn = document.getElementById("btnSaveEditUser");

      if (!userId || !name || !email || !role || !department) {
        alert("Please fill all required fields.");
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";

      try {
        await updateDoc(doc(db, "users", userId), {
          name,
          regNo,
          email,
          role,
          department,
          updatedAt: new Date().toISOString()
        });

        alert("User details updated successfully!");
        editUserModal.style.display = "none";
        await fetchUsers();
      } catch (error) {
        console.error("Update User Error:", error);
        alert("Failed to update user: " + error.message);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Changes";
      }
    });
  }

  fetchUsers();

  // Create new user in secondary Auth instance and save profile in Firestore
  if (userForm) {
    userForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.getElementById("userName").value.trim();
      const email = document.getElementById("userEmail").value.trim();
      const regNoInput = document.getElementById("userRegNo");
      const regNo = regNoInput ? regNoInput.value.trim() : "";
      const password = document.getElementById("userPassword").value.trim();
      const role = document.getElementById("userRole").value;
      const department = document.getElementById("userDept").value;
      const submitBtn = document.getElementById("btnSubmitUser");

      if (!name || !email || !password || !role || !department) {
        alert("Please fill all required fields!");
        return;
      }

      if (password.length < 6) {
        alert("Password must be at least 6 characters long.");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerText = "Creating Account...";

      try {
        // Create account using secondary auth instance so PMO stays signed in
        const userCredential = await createSecondaryUser(email, password);
        const uid = userCredential.user.uid;

        // Save user profile document in Firestore
        await setDoc(doc(db, "users", uid), {
          uid: uid,
          name: name,
          email: email,
          regNo: regNo,
          role: role,
          department: department,
          isFirstLogin: role === "student" ? true : false,
          createdAt: new Date().toISOString()
        });

        alert("User Account Created Successfully!");
        userForm.reset();
        userModal.style.display = "none";

        await fetchUsers();
      } catch (error) {
        console.error("Create User Error:", error);
        alert("Failed to create user: " + error.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = "Create User";
      }
    });
  }
});