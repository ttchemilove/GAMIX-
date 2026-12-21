
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const section = document.createElement("section");
section.id = "gamix-account";

section.innerHTML = `
<style>
#gamix-account .account-box {
 background:#14243a;padding:22px;border-radius:14px;
 max-width:500px;margin:20px auto;color:white;
}
#gamix-account input,#gamix-account select {
 width:100%;padding:13px;margin:8px 0;
 border:1px solid #456;border-radius:7px;
 background:white;color:#111;
}
#gamix-account button {
 margin:6px 4px 6px 0;
}
#gamix-account .password-box {
 display:flex;gap:5px;align-items:center;
}
#gamix-account .password-box input {flex:1;min-width:0}
#gamix-account .eye {
 padding:12px;background:#263e5d;
}
#gamix-account .status {
 color:#38bdf8;overflow-wrap:anywhere;
}
</style>

<div class="account-box">
<h2>🎮 GAMIX - Espace membre</h2>

<div id="auth-form">

<h3>Créer un compte</h3>
<input id="fullName" placeholder="Nom complet">
<input id="email" type="email" placeholder="Adresse e-mail">

<div class="password-box">
<input id="password" type="password" placeholder="Créer un mot de passe">
<button class="eye" id="showPassword" type="button">👁️</button>
</div>

<select id="role">
<option value="buyer">Acheteur</option>
<option value="seller">Vendeur</option>
<option value="both">Acheteur et vendeur</option>
</select>

<button id="register" type="button">S'inscrire</button>

<hr>

<h3>Se connecter</h3>
<input id="loginEmail" type="email" placeholder="Adresse e-mail">

<div class="password-box">
<input id="loginPassword" type="password" placeholder="Mot de passe">
<button class="eye" id="showLoginPassword" type="button">👁️</button>
</div>

<button id="login" type="button">Connexion</button>
<button id="reset" type="button">Mot de passe oublié ?</button>
</div>

<div id="user-panel" hidden>
<h3 id="welcome"></h3>
<p>Bienvenue dans votre espace GAMIX.</p>
<div id="admin-area" hidden>
<hr>
<h3>🛡️ GAMIX Administration</h3>
<p>Accès administrateur autorisé.</p>
<p>Gestion des utilisateurs, produits, commandes et tournois.</p>
</div>
<button id="logout" type="button">Déconnexion</button>
</div>

<p class="status" id="accountMessage"></p>
</div>
`;

const footer = document.querySelector("footer");
if (footer) footer.before(section);
else document.body.appendChild(section);

const el = id => document.getElementById(id);
const message = text => {
  el("accountMessage").textContent = text;
};

function togglePassword(inputId, buttonId) {
  const input = el(inputId);
  const button = el(buttonId);

  button.onclick = () => {
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.textContent = visible ? "🙈" : "👁️";
  };
}

togglePassword("password", "showPassword");
togglePassword("loginPassword", "showLoginPassword");

el("register").onclick = async () => {
  const name = el("fullName").value.trim();
  const email = el("email").value.trim();
  const password = el("password").value;
  const role = el("role").value;

  if (!name || !email || !password) {
    message("Veuillez remplir tous les champs.");
    return;
  }

  if (password.length < 6) {
    message("Le mot de passe doit contenir au moins 6 caractères.");
    return;
  }

  try {
    const result = await createUserWithEmailAndPassword(
      auth, email, password
    );

    await updateProfile(result.user, { displayName: name });

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      role,
      createdAt: serverTimestamp()
    });

    message("Compte créé avec succès !");
  } catch (error) {
    message("Erreur : " + error.message);
  }
};

el("login").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      el("loginEmail").value.trim(),
      el("loginPassword").value
    );
    message("Connexion réussie !");
  } catch (error) {
    message("Erreur : " + error.message);
  }
};

el("reset").onclick = async () => {
  const email = el("loginEmail").value.trim();

  if (!email) {
    message("Entrez votre adresse e-mail.");
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    message("Consultez votre boîte e-mail.");
  } catch (error) {
    message("Erreur : " + error.message);
  }
};

el("logout").onclick = async () => {
  await signOut(auth);
  message("Vous êtes déconnecté.");
};

onAuthStateChanged(auth, async user => {
  if (user) {
    el("auth-form").hidden = true;
    el("user-panel").hidden = false;

    el("welcome").textContent =
      "Bienvenue " + (user.displayName || user.email);

    const token = await user.getIdTokenResult(true);
    el("admin-area").hidden = token.claims.admin !== true;
  } else {
    el("auth-form").hidden = false;
    el("user-panel").hidden = true;
    el("admin-area").hidden = true;
  }
});
