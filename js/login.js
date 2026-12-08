import { 
    auth, 
    db, 
    signInWithEmailAndPassword, 
    doc, 
    getDoc, 
    collection, 
    query, 
    where, 
    getDocs 
} from "./firebase-config.js";

document.addEventListener("DOMContentLoaded", () => {
    console.log("Login script loaded successfully!");

    // DOM element selectors
    const roleBoxes = document.querySelectorAll(".role-box");
    const selectedRoleInput = document.getElementById("selectedRoleInput");
    const togglePassword = document.getElementById("togglePassword");
    const passwordInput = document.getElementById("passwordInput");
    const loginForm = document.getElementById("loginForm");
    const btnLogin = document.getElementById("btnLogin");
    const btnText = document.getElementById("btnText");
    const btnSpinner = document.getElementById("btnSpinner");

    // 1. Role selection toggle logic
    if (roleBoxes.length > 0) {
        roleBoxes.forEach((box) => {
            box.addEventListener("click", (e) => {
                e.preventDefault();
                roleBoxes.forEach((b) => b.classList.remove("active"));
                box.classList.add("active");

                const role = box.getAttribute("data-role");
                if (selectedRoleInput) {
                    selectedRoleInput.value = role;
                }
                console.log("Selected Role:", role);
            });
        });
    }

    // 2. Password visibility toggle logic
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();

            const currentType = passwordInput.getAttribute("type");
            const newType = currentType === "password" ? "text" : "password";
            passwordInput.setAttribute("type", newType);

            // Toggle Bootstrap icon classes
            togglePassword.classList.toggle("bi-eye");
            togglePassword.classList.toggle("bi-eye-slash");
        });
    }

    // Helper function to resolve registration number to email in Firestore
    async function resolveEmailFromIdentity(identity) {
        if (identity.includes("@")) {
            return identity.toLowerCase();
        }

        const q = query(collection(db, "users"), where("regNo", "==", identity));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            return (querySnapshot.docs[0].data().email || "").toLowerCase();
        }

        return null;
    }

    // 3. Firebase Authentication and Firestore login logic
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            // Prevent default form submission and page reload
            e.preventDefault();
            e.stopPropagation();

            const selectedRole = (selectedRoleInput ? selectedRoleInput.value : "student").toLowerCase();
            const userIdentityInput = document.getElementById("userIdentity");
            const rawIdentity = userIdentityInput ? userIdentityInput.value.trim() : "";
            const password = passwordInput ? passwordInput.value.trim() : "";

            if (!rawIdentity || !password) {
                alert("Please enter both Email / Registration No. and Password!");
                return false;
            }

            // Set loading state on submit button
            setLoadingState(true);

            try {
                // Resolve registration number to email if needed
                const emailToLogin = await resolveEmailFromIdentity(rawIdentity);
                if (!emailToLogin) {
                    alert("No user account found with this Registration No.");
                    setLoadingState(false);
                    return false;
                }

                // Sign in user with Firebase Authentication
                const userCredential = await signInWithEmailAndPassword(auth, emailToLogin, password);
                const user = userCredential.user;

                // Fetch user document from Firestore by UID
                let userData = null;
                const userDocRef = doc(db, "users", user.uid);
                const userDocSnap = await getDoc(userDocRef);

                if (userDocSnap.exists()) {
                    userData = userDocSnap.data();
                } else {
                    // Fallback lookup by email if document ID differs from Auth UID
                    const q = query(collection(db, "users"), where("email", "==", emailToLogin));
                    const querySnapshot = await getDocs(q);

                    if (!querySnapshot.empty) {
                        userData = querySnapshot.docs[0].data();
                    }
                }

                if (!userData) {
                    throw new Error("User record not found in Firestore database.");
                }

                const actualRole = (userData.role || "").toLowerCase();

                // Verify selected role matches stored role
                if (actualRole && actualRole !== selectedRole) {
                    alert(
                        `Role Mismatch! You selected '${selectedRole.toUpperCase()}', but your account role is '${actualRole.toUpperCase()}'.`
                    );
                    setLoadingState(false);
                    return false;
                }

                // Save active session data in localStorage
                const userSession = {
                    uid: user.uid,
                    email: user.email,
                    name: userData.name || user.email,
                    regNo: userData.regNo || "",
                    department: userData.department || "",
                    role: actualRole || selectedRole
                };
                localStorage.setItem("user", JSON.stringify(userSession));

                // Redirect based on role and first-time login status
                if (actualRole === "student") {
                    if (userData.isFirstLogin === true) {
                        alert("First time login: Please change your password!");
                        setLoadingState(false);
                        window.location.href = "change-password.html";
                        return false;
                    }
                    window.location.href = "dashboard.html";
                } else if (actualRole === "supervisor") {
                    window.location.href = "supervisor-dashboard.html";
                } else if (actualRole === "pmo") {
                    window.location.href = "pmo-dashboard.html";
                } else {
                    window.location.href = "dashboard.html";
                }
            } catch (error) {
                console.error("Login Error Details:", error);
                alert("Login Error: " + error.message);
                setLoadingState(false);
            }

            return false;
        });
    }

    // Helper function to toggle login button loading state
    function setLoadingState(isLoading) {
        if (btnText) btnText.classList.toggle("d-none", isLoading);
        if (btnSpinner) btnSpinner.classList.toggle("d-none", !isLoading);
        if (btnLogin) btnLogin.disabled = isLoading;
    }
});