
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
#gamix-account .account-box{
 background:#14243a;padding:20px;border-radius:14px;
 max-width:500px;margin:20px auto;color:white;
}
#gamix-account input,#gamix-account select{
 width:100%;padding:13px;margin:8px 0;
 border:1px solid #456;border-radius:7px;
 background:#fff;color:#111;
}
#gamix-account button{
 margin:6px 4px 6px 0;
}
#gamix-account .status{color:#38bdf8;overflow-wrap:anywhere}
</style>

<div class="account-box">
<h2>👤 GAMIX - Espace membre</h2>

<div id="auth-form">
<h3>Créer un compte</h3>
<input id="fullName" placeholder="Nom complet">
<input id="email" type="email" placeholder="Adresse e-mail">
<input id="password" type="password" placeholder="Mot de passe">
<select id="role">
<option value="buyer">Acheteur</option>
<option value="seller">Vendeur</option>
<option value="both">Acheteur et vendeur</option>
</select>
<button id="register">S'inscrire</button>

<hr>

<h3>Se connecter</h3>
<input id="loginEmail" type="email" placeholder="Adresse e-mail">
<input id="loginPassword" type="password" placeholder="Mot de passe">
<button id="login">Connexion</button>
<button id="reset">Mot de passe oublié ?</button>
</div>

<div id="user-panel" hidden>
<h3 id="welcome"></h3>
<p>Votre compte GAMIX est connecté.</p>
<button id="logout">Déconnexion</button>
</div>

<p class="status" id="accountMessage"></p>
</div>
`;

const footer = document.querySelector("footer");
if (footer) {
  footer.before(section);
} else {
  document.body.appendChild(section);
}

const el = id => document.getElementById(id);
const message = text => {
  el("accountMessage").textContent = text;
};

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

    await updateProfile(result.user, {
      displayName: name
    });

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
  const email = el("loginEmail").value.trim();
  const password = el("loginPassword").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    message("Connexion réussie !");
  } catch (error) {
    message("Erreur : " + error.message);
  }
};

el("reset").onclick = async () => {
  const email = el("loginEmail").value.trim();

  if (!email) {
    message("Entrez votre adresse e-mail d'abord.");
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
  try {
    await signOut(auth);
    message("Vous êtes déconnecté.");
  } catch (error) {
    message("Erreur : " + error.message);
  }
};

onAuthStateChanged(auth, user => {
  if (user) {
    el("auth-form").hidden = true;
    el("user-panel").hidden = false;
    el("welcome").textContent =
      "Bienvenue " + (user.displayName || user.email);
  } else {
    el("auth-form").hidden = false;
    el("user-panel").hidden = true;
  }
});
