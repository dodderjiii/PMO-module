import { auth, db, updatePassword, doc, updateDoc } from "./firebase-config.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("changePasswordForm");
  const newPasswordInput = document.getElementById("newPassword");
  const confirmPasswordInput = document.getElementById("confirmPassword");
  const btnUpdate = document.getElementById("btnUpdatePass");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();

    if (newPassword.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    const currentUser = auth.currentUser;
    const savedSession = JSON.parse(localStorage.getItem("user") || "null");
    const uid = currentUser ? currentUser.uid : savedSession?.uid;

    if (!uid) {
      alert("Session expired. Please log in again.");
      window.location.href = "login.html";
      return;
    }

    btnUpdate.disabled = true;
    btnUpdate.textContent = "Updating...";

    try {
      // Update password in Firebase Authentication if active user is present
      if (currentUser) {
        await updatePassword(currentUser, newPassword);
      }

      // Sync latest password and mark first login as completed in Firestore
      await updateDoc(doc(db, "users", uid), {
        currentPassword: newPassword,
        isFirstLogin: false,
        passwordUpdatedAt: new Date().toISOString()
      });

      alert("Password updated successfully!");
      window.location.href = "dashboard.html";
    } catch (error) {
      console.error("Change password error:", error);
      alert("Could not update password: " + error.message);
      btnUpdate.disabled = false;
      btnUpdate.textContent = "Update Password & Continue";
    }
  });
});